import { isDukoStudioEnrollment } from "@/shared/utils/duko-studio-access";

type EnrollmentRow = {
  status: string;
  events: { title: string | null; slug: string | null } | { title: string | null; slug: string | null }[] | null;
};

function eventOf(row: EnrollmentRow): { title: string | null; slug: string | null } | null {
  if (!row.events) {
    return null;
  }
  return Array.isArray(row.events) ? (row.events[0] ?? null) : row.events;
}

/**
 * DeskBot / Duko eğitimine kayıtlı öğrenci, ya da aktif Fennec Duko kit erişimi olan öğrenci.
 * Edge middleware ve sunucu sayfaları aynı kontrolü kullanır.
 */
export async function studentHasDukoStudioAccess(studentId: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || !studentId) {
    return false;
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: "application/json",
  };

  const enrollmentsUrl = new URL(`${url}/rest/v1/enrollments`);
  enrollmentsUrl.searchParams.set("select", "status,events(title,slug)");
  enrollmentsUrl.searchParams.set("user_id", `eq.${studentId}`);
  enrollmentsUrl.searchParams.set("status", "in.(registered,attended,completed)");

  const enrollmentsResponse = await fetch(enrollmentsUrl, {
    headers,
    cache: "no-store",
  });

  if (enrollmentsResponse.ok) {
    const rows = (await enrollmentsResponse.json()) as EnrollmentRow[];
    const enrolled = rows.some((row) => {
      const event = eventOf(row);
      return isDukoStudioEnrollment({
        status: row.status,
        title: event?.title,
        slug: event?.slug,
      });
    });
    if (enrolled) {
      return true;
    }
  }

  const accessResponse = await fetch(`${url}/rest/v1/rpc/fennec_student_has_active_access`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_student_id: studentId }),
    cache: "no-store",
  });

  if (!accessResponse.ok) {
    return false;
  }

  const access = (await accessResponse.json()) as unknown;
  return access === true;
}
