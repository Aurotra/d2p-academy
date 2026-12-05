import { redirect } from "next/navigation";

import { getAdminAccess } from "@/infrastructure/auth/get-admin-access";
import { getAdminDataClient } from "@/infrastructure/auth/get-admin-data-client";
import {
  fetchEventParticipantRoster,
  listRosterEventOptions,
} from "@/infrastructure/enrollments/fetch-event-participant-roster";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { AdminParticipantRoster } from "@/presentation/components/admin/admin-participant-roster";

export const dynamic = "force-dynamic";

export default async function AdminParticipantRosterPage({
  searchParams,
}: {
  searchParams: Promise<{ event_id?: string }>;
}) {
  const query = await searchParams;
  const eventId = query.event_id?.trim() || null;

  const sessionClient = await createSupabaseServerClient();
  if (!sessionClient) {
    redirect("/login");
  }

  const access = await getAdminAccess(sessionClient);
  if (!access.authorized) {
    redirect("/login");
  }

  const client = await getAdminDataClient();
  const events = await listRosterEventOptions(client);
  const roster = eventId ? await fetchEventParticipantRoster(client, eventId) : null;

  return (
    <AdminParticipantRoster
      events={events}
      selectedEventId={eventId}
      roster={roster}
    />
  );
}
