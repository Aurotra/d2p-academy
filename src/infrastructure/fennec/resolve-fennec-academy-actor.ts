import "server-only";

import { NextResponse } from "next/server";

import { getStudentSession } from "@/infrastructure/auth/get-student-session";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { FENNEC_COURSE_ID } from "@/shared/constants/fennec-academy";

export type FennecAcademyActor =
  | {
      ok: true;
      kind: "student" | "parent" | "admin";
      actorUserId: string;
      studentId: string;
      serviceClient: ReturnType<typeof createServiceRoleClient>;
    }
  | { ok: false; response: NextResponse };

/**
 * Resolves who may access Fennec academy for a given student.
 * - Username-student JWT → that student only
 * - Parent/admin session → own child (or explicit studentId query)
 */
export async function resolveFennecAcademyActor(
  requestedStudentId?: string | null,
): Promise<FennecAcademyActor> {
  let serviceClient;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 }),
    };
  }

  const studentSession = await getStudentSession();
  if (studentSession) {
    if (requestedStudentId && requestedStudentId !== studentSession.sub) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Bu öğrenci için yetkiniz yok." }, { status: 403 }),
      };
    }
    return {
      ok: true,
      kind: "student",
      actorUserId: studentSession.sub,
      studentId: studentSession.sub,
      serviceClient,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 }),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Giriş yapmalısınız.", code: "AUTH_REQUIRED" },
        { status: 401 },
      ),
    };
  }

  const { data: profile } = await serviceClient
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Profil bulunamadı." }, { status: 403 }),
    };
  }

  if (profile.role === "admin") {
    if (!requestedStudentId) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Öğrenci seçilmedi." }, { status: 400 }),
      };
    }
    return {
      ok: true,
      kind: "admin",
      actorUserId: user.id,
      studentId: requestedStudentId,
      serviceClient,
    };
  }

  if (profile.role !== "parent") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Akademiye yalnızca veli veya öğrenci hesabıyla girilebilir." },
        { status: 403 },
      ),
    };
  }

  let studentId = requestedStudentId?.trim() || "";
  if (!studentId) {
    const { data: orders } = await serviceClient
      .from("fennec_kit_orders")
      .select("student_id")
      .eq("buyer_id", user.id)
      .eq("payment_status", "paid")
      .eq("access_granted", true)
      .eq("course_id", FENNEC_COURSE_ID)
      .order("paid_at", { ascending: false })
      .limit(1);
    studentId = orders?.[0]?.student_id ?? "";
  }

  if (!studentId) {
    const { data: children } = await serviceClient
      .from("profiles")
      .select("id")
      .eq("parent_id", user.id)
      .eq("role", "student")
      .order("created_at", { ascending: false })
      .limit(1);
    studentId = children?.[0]?.id ?? "";
  }

  if (!studentId) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Görüntülenecek öğrenci bulunamadı.", code: "NO_STUDENT" },
        { status: 404 },
      ),
    };
  }

  const { data: child } = await serviceClient
    .from("profiles")
    .select("id, parent_id")
    .eq("id", studentId)
    .eq("role", "student")
    .maybeSingle();

  if (!child || child.parent_id !== user.id) {
    // Also allow paid buyer who is not parent_id (edge: admin-created) — check order
    const { data: buyerOrder } = await serviceClient
      .from("fennec_kit_orders")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("student_id", studentId)
      .eq("payment_status", "paid")
      .eq("access_granted", true)
      .maybeSingle();

    if (!buyerOrder) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Bu öğrenci için yetkiniz yok." }, { status: 403 }),
      };
    }
  }

  return {
    ok: true,
    kind: "parent",
    actorUserId: user.id,
    studentId,
    serviceClient,
  };
}
