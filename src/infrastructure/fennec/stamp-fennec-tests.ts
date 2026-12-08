import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { FENNEC_COURSE_ID, FENNEC_PROGRAM_CODE } from "@/shared/constants/fennec-academy";

export async function isFnkEnrollment(
  client: SupabaseClient,
  enrollmentId: string,
): Promise<boolean> {
  const { data } = await client
    .from("enrollments")
    .select("events ( program_code )")
    .eq("id", enrollmentId)
    .maybeSingle();

  if (!data) {
    return false;
  }

  const event = Array.isArray(data.events) ? data.events[0] : data.events;
  return (event?.program_code ?? "").toUpperCase() === FENNEC_PROGRAM_CODE;
}

export async function stampFennecPreTestIfNeeded(params: {
  serviceClient: SupabaseClient;
  enrollmentId: string;
  studentId: string;
}): Promise<void> {
  if (!(await isFnkEnrollment(params.serviceClient, params.enrollmentId))) {
    return;
  }

  const { error } = await params.serviceClient.rpc("mark_fennec_pre_test_complete", {
    p_student_id: params.studentId,
    p_course_id: FENNEC_COURSE_ID,
  });

  if (error) {
    console.error("[stamp fennec pre-test]", error.message);
    throw new Error(error.message || "FNK ön test ilerleme kaydı güncellenemedi.");
  }
}

export async function stampFennecPostTestIfNeeded(params: {
  serviceClient: SupabaseClient;
  enrollmentId: string;
  studentId: string;
}): Promise<void> {
  if (!(await isFnkEnrollment(params.serviceClient, params.enrollmentId))) {
    return;
  }

  const { error } = await params.serviceClient.rpc("mark_fennec_post_test_complete", {
    p_student_id: params.studentId,
    p_course_id: FENNEC_COURSE_ID,
  });

  if (error) {
    console.error("[stamp fennec post-test]", error.message);
    throw new Error(error.message || "FNK son test ilerleme kaydı güncellenemedi.");
  }

  try {
    const { data: certificate, error: issueError } = await params.serviceClient.rpc(
      "try_auto_issue_fnk_certificate",
      { p_student_id: params.studentId },
    );

    if (issueError) {
      console.error("[stamp fennec certificate]", issueError.message);
      return;
    }

    const certificateId =
      certificate && typeof certificate === "object" && "id" in certificate
        ? String((certificate as { id?: string }).id ?? "")
        : "";

    if (certificateId) {
      const { issueCertificatePdf } = await import(
        "@/infrastructure/certificates/issue-certificate-pdf"
      );
      await issueCertificatePdf(params.serviceClient, certificateId);
    }
  } catch (issueError) {
    console.error("[stamp fennec certificate]", issueError);
  }
}

/** Unlock enrollment post-test when all FNK weeks are complete. */
export async function maybeUnlockFnkPostTest(params: {
  serviceClient: SupabaseClient;
  studentId: string;
}): Promise<void> {
  const flags = await Promise.all(
    [1, 2, 3, 4].map(async (week) => {
      const { data } = await params.serviceClient.rpc("is_fennec_week_complete", {
        p_student_id: params.studentId,
        p_course_id: FENNEC_COURSE_ID,
        p_week_number: week,
      });
      return Boolean(data);
    }),
  );

  if (!flags.every(Boolean)) {
    return;
  }

  const { data: progress } = await params.serviceClient
    .from("fennec_course_progress")
    .select("enrollment_id")
    .eq("student_id", params.studentId)
    .eq("course_id", FENNEC_COURSE_ID)
    .maybeSingle();

  if (!progress?.enrollment_id) {
    return;
  }

  await params.serviceClient
    .from("enrollments")
    .update({
      post_test_unlocked_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", progress.enrollment_id)
    .is("post_test_unlocked_at", null);
}
