import Link from "next/link";

import { getStudentSession } from "@/infrastructure/auth/get-student-session";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { FennecAcademyPanel } from "@/presentation/components/fennec/fennec-academy-panel";
import { FENNEC_COURSE_SLUG, FENNEC_PRODUCT_PATH } from "@/shared/constants/fennec-academy";
import { publicPageMetadata } from "@/shared/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = publicPageMetadata({
  title: "Fennec Duko Atölyesi",
  description: "4 haftalık hibrit STEM atölyesi, kontrol listeleri ve sertifika yolculuğu.",
  path: `/akademi/${FENNEC_COURSE_SLUG}`,
});

interface PageProps {
  searchParams: Promise<{ studentId?: string; from?: string }>;
}

export default async function FennecAcademyPage({ searchParams }: PageProps) {
  const query = await searchParams;
  const studentSession = await getStudentSession();

  let actorKind: "student" | "parent" | "admin" = "parent";
  let initialStudentId: string | null = query.studentId?.trim() || null;

  if (studentSession) {
    actorKind = "student";
    initialStudentId = studentSession.sub;
  } else {
    const sessionClient = await createSupabaseServerClient();
    const {
      data: { user },
    } = sessionClient ? await sessionClient.auth.getUser() : { data: { user: null } };

    if (!user) {
      return (
        <PublicPageShell>
          <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <h1 className="text-2xl font-black text-navy-950">Giriş gerekli</h1>
            <p className="mt-3 text-sm text-muted">
              Akademiye veli hesabı veya öğrenci kullanıcı adıyla giriş yaparak ulaşabilirsiniz.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href={`/login?redirectTo=${encodeURIComponent(`/akademi/${FENNEC_COURSE_SLUG}`)}`}
                className="inline-flex justify-center rounded-full bg-primary px-5 py-3 text-sm font-bold text-white"
              >
                Veli girişi
              </Link>
              <Link
                href={`/student-login?redirectTo=${encodeURIComponent(`/akademi/${FENNEC_COURSE_SLUG}?from=student`)}`}
                className="inline-flex justify-center rounded-full border border-border-surface bg-white px-5 py-3 text-sm font-semibold text-navy-950"
              >
                Öğrenci girişi
              </Link>
            </div>
          </div>
        </PublicPageShell>
      );
    }

    try {
      const service = createServiceRoleClient();
      const { data: profile } = await service
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profile?.role === "admin") {
        actorKind = "admin";
      } else if (profile?.role === "parent") {
        actorKind = "parent";
      }
    } catch {
      // Panel client fetch will surface auth errors.
    }
  }

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Sayfa yolu" className="mb-6 text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link
                href={FENNEC_PRODUCT_PATH}
                className="font-semibold text-document-primary hover:underline"
              >
                Fennec Duko Kiti
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="font-medium text-navy-950">Atölye</li>
          </ol>
        </nav>
        <FennecAcademyPanel initialStudentId={initialStudentId} actorKind={actorKind} />
      </div>
    </PublicPageShell>
  );
}
