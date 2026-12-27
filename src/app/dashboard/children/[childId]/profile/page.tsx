import Link from "next/link";
import { redirect } from "next/navigation";

import { fetchChildProgress } from "@/infrastructure/repositories/fetch-child-progress";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { ProfileCertificates } from "@/presentation/components/student-dashboard/profile-certificates";
import { UsernameStudentProfileForm } from "@/presentation/components/student-dashboard/username-student-profile-form";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ childId: string }>;
  searchParams: Promise<{ eventId?: string; enroll?: string }>;
}

function resolveProfileRedirectHref(searchParams: {
  eventId?: string;
  enroll?: string;
}): string {
  const eventId = searchParams.eventId?.trim();
  if (eventId) {
    return `/dashboard/children?enroll=1&eventId=${encodeURIComponent(eventId)}`;
  }
  if (searchParams.enroll === "1") {
    return "/dashboard/children?enroll=1";
  }
  return "/etkinlikler";
}

export default async function ParentChildProfilePage({ params, searchParams }: PageProps) {
  const { childId } = await params;
  const query = await searchParams;
  const redirectOnCompleteHref = resolveProfileRedirectHref(query);

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/login");
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    redirect(`/login?redirectTo=/dashboard/children/${childId}/profile`);
  }

  const { data: child } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", childId)
    .eq("parent_id", auth.user.id)
    .eq("role", "student")
    .not("username", "is", null)
    .maybeSingle();

  if (!child) {
    redirect("/dashboard/children");
  }

  const progress = await fetchChildProgress(childId);
  const certificates = (progress?.certificates ?? []).map((item) => ({
    certificateCode: item.certificateCode,
    issuedAt: item.issuedAt,
    pdfUrl: item.pdfUrl ?? null,
    verifyUrl: `/dogrula/${item.certificateCode}`,
  }));

  return (
    <section className="bg-surface-section px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/dashboard/children"
          className="inline-flex text-sm font-semibold text-document-primary hover:underline"
        >
          ← Çocuk hesaplarına dön
        </Link>

        <UsernameStudentProfileForm
          apiPath={`/api/v1/parent/students/${childId}/profile`}
          title="Çocuk profili"
          backHref="/dashboard/children"
          backLabel="Çocuk hesaplarına dön"
          redirectOnCompleteHref={redirectOnCompleteHref}
          requireCompleteToSave
        />
        <ProfileCertificates
          certificates={certificates}
          emptyLabel="Bu çocuk için henüz sertifika yok."
        />
      </div>
    </section>
  );
}
