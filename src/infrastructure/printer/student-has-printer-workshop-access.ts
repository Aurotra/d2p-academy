import { isCompletedPrinterTraining } from "@/shared/utils/printer-workshop-access";

type EventRef = {
  title: string | null;
  slug: string | null;
  program_code: string | null;
};

type EnrollmentRow = {
  status: string;
  events: EventRef | EventRef[] | null;
};

function eventOf(row: EnrollmentRow): EventRef | null {
  if (!row.events) {
    return null;
  }
  return Array.isArray(row.events) ? (row.events[0] ?? null) : row.events;
}

/** Student completed a 3D printer course. Used by the panel button and the static app gate. */
export async function studentHasPrinterWorkshopAccess(studentId: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || !studentId) {
    return false;
  }

  const enrollmentsUrl = new URL(`${url}/rest/v1/enrollments`);
  enrollmentsUrl.searchParams.set("select", "status,events(title,slug,program_code)");
  enrollmentsUrl.searchParams.set("user_id", `eq.${studentId}`);
  enrollmentsUrl.searchParams.set("status", "eq.completed");

  const response = await fetch(enrollmentsUrl, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return false;
  }

  const rows = (await response.json()) as EnrollmentRow[];
  return rows.some((row) => {
    const event = eventOf(row);
    return isCompletedPrinterTraining({
      status: row.status,
      title: event?.title,
      slug: event?.slug,
      programCode: event?.program_code,
    });
  });
}
