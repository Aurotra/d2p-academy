import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  hashStudentPassword,
  InvalidUsernameError,
  WeakPasswordError,
} from "@/infrastructure/auth/password";
import { logMemberActivity } from "@/infrastructure/audit/log-member-activity";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { GRADE_LEVEL_OPTIONS } from "@/shared/constants/profile-options";
import { allocateUniqueStudentUsername } from "@/shared/utils/student-username";

const gradeValues = GRADE_LEVEL_OPTIONS.map((option) => option.value) as [string, ...string[]];

const createSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80).optional(),
    firstName: z.string().trim().min(1).max(40).optional(),
    lastName: z.string().trim().min(1).max(40).optional(),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli doğum tarihi girin.")
      .optional(),
    birthYear: z.number().int().min(1995).max(new Date().getFullYear()).optional(),
    gradeLevel: z.enum(gradeValues).optional(),
    password: z.string().min(6).max(72),
  })
  .superRefine((value, ctx) => {
    const hasFullName = Boolean(value.fullName?.trim());
    const hasSplitName = Boolean(value.firstName?.trim() && value.lastName?.trim());
    if (!hasFullName && !hasSplitName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ad ve soyad zorunludur.",
        path: ["fullName"],
      });
    }
    if (!value.birthDate && value.birthYear == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Doğum yılı zorunludur.",
        path: ["birthYear"],
      });
    }
  });

function mapChildInsertError(error: { code?: string; message: string }): string {
  const message = error.message.toLowerCase();

  if (error.code === "23505" || message.includes("duplicate")) {
    if (message.includes("username")) {
      return "Bu kullanıcı adı zaten kullanılıyor. Tekrar deneyin; sistem otomatik farklı bir ad üretir.";
    }
    return "Bu çocuk hesabı zaten kayıtlı görünüyor.";
  }

  if (error.code === "23503") {
    return "Veli hesabınız sistemde bulunamadı. Çıkış yapıp tekrar giriş yapın.";
  }

  if (message.includes("birth_date")) {
    return "Doğum tarihi alanı henüz sistemde aktif değil. Lütfen site yöneticisine bildirin.";
  }

  if (message.includes("student_password_hash") || message.includes("profiles_student_fields_check")) {
    return "Çocuk hesabı alanları eksik. Lütfen site yöneticisine bildirin.";
  }

  return "Çocuk eklenirken hata oluştu.";
}

function resolveFullName(data: z.infer<typeof createSchema>): string {
  if (data.firstName?.trim() && data.lastName?.trim()) {
    return `${data.firstName.trim()} ${data.lastName.trim()}`.replace(/\s+/g, " ");
  }
  return (data.fullName ?? "").trim();
}

function resolveBirthDate(data: z.infer<typeof createSchema>): string {
  if (data.birthDate) {
    return data.birthDate;
  }
  return `${data.birthYear}-01-01`;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, username, grade_level, birth_date, created_at")
    .eq("role", "student")
    .eq("parent_id", auth.user.id)
    .not("username", "is", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[parent/students GET]", error.message);
    return NextResponse.json({ error: "Çocuklar listelenirken hata oluştu." }, { status: 500 });
  }

  return NextResponse.json({ data: { students: data ?? [] } });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  await supabase.rpc("ensure_user_profile");

  const json = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return NextResponse.json({ error: firstIssue || "Geçersiz form verisi." }, { status: 400 });
  }

  const fullName = resolveFullName(parsed.data);
  const birthDate = resolveBirthDate(parsed.data);
  if (fullName.split(/\s+/).filter(Boolean).length < 2) {
    return NextResponse.json({ error: "Ad ve soyad birlikte girilmelidir." }, { status: 400 });
  }

  let passwordHash: string;
  try {
    passwordHash = await hashStudentPassword(parsed.data.password);
  } catch (e) {
    if (e instanceof WeakPasswordError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    throw e;
  }

  let serviceClient;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik (service role)." },
      { status: 500 },
    );
  }

  const childPayload = {
    full_name: fullName,
    birth_date: birthDate,
    grade_level: parsed.data.gradeLevel ?? null,
    email: null,
    student_password_hash: passwordHash,
    parent_id: auth.user.id,
    role: "student" as const,
    student_session_version: 1,
  };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    let username: string;
    try {
      username = await allocateUniqueStudentUsername(serviceClient, fullName, birthDate);
    } catch (e) {
      if (e instanceof InvalidUsernameError) {
        return NextResponse.json({ error: e.message }, { status: 400 });
      }
      throw e;
    }

    const { data: created, error } = await serviceClient
      .from("profiles")
      .insert({ ...childPayload, username })
      .select("id, full_name, username, grade_level, birth_date, created_at")
      .single();

    if (!error) {
      const { data: linkResult, error: linkError } = await supabase.rpc(
        "link_course_demands_to_student_profile",
        { p_student_profile_id: created.id },
      );

      if (linkError) {
        console.error("[parent/students POST] course demand link", linkError.message);
      }

      const linkedDemands =
        linkResult && typeof linkResult === "object" && "linked" in linkResult
          ? Number((linkResult as { linked?: number }).linked ?? 0)
          : 0;
      const enrolledFromDemands =
        linkResult && typeof linkResult === "object" && "enrolled" in linkResult
          ? Number((linkResult as { enrolled?: number }).enrolled ?? 0)
          : 0;

      const { data: parentProfile } = await serviceClient
        .from("profiles")
        .select("full_name, email")
        .eq("id", auth.user.id)
        .maybeSingle();

      void logMemberActivity({
        action: "child_profile_created",
        actorId: auth.user.id,
        actorEmail: parentProfile?.email ?? auth.user.email ?? null,
        actorName: parentProfile?.full_name ?? null,
        studentId: created.id,
        studentName: created.full_name,
        metadata: {
          username: created.username,
          grade_level: created.grade_level,
          course_demands_linked: linkedDemands,
          course_demands_enrolled: enrolledFromDemands,
        },
      });

      return NextResponse.json(
        {
          data: {
            student: created,
            courseDemand: {
              linked: linkedDemands,
              enrolled: enrolledFromDemands,
            },
          },
        },
        { status: 201 },
      );
    }

    const duplicateUsername =
      error.code === "23505" && error.message.toLowerCase().includes("username");

    console.error("[parent/students POST]", error.code, error.message);

    if (duplicateUsername && attempt < 2) {
      continue;
    }

    return NextResponse.json({ error: mapChildInsertError(error) }, { status: 500 });
  }

  return NextResponse.json(
    { error: "Çocuk eklenirken hata oluştu. Lütfen tekrar deneyin." },
    { status: 500 },
  );
}
