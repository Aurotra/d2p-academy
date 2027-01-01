import "server-only";

import type { AcademyEvent } from "@/core/domain/event";
import { SupabaseEventRepository } from "@/infrastructure/repositories/supabase-event-repository";
import { createSupabasePublicClient } from "@/infrastructure/supabase/create-public-client";

export interface MaintenanceEvent extends AcademyEvent {
  maxCapacity: number | null;
}

export async function listMaintenanceEvents(limit = 50): Promise<MaintenanceEvent[]> {
  const client = createSupabasePublicClient();
  if (!client) {
    return [];
  }

  const events = await new SupabaseEventRepository(client).listPublishedUpcoming(limit);
  if (events.length === 0) {
    return [];
  }

  const { data, error } = await client
    .from("events")
    .select("id, max_capacity")
    .in(
      "id",
      events.map((event) => event.id),
    );

  if (error) {
    return events.map((event) => ({ ...event, maxCapacity: null }));
  }

  const capacityById = new Map(
    (data ?? []).map((row) => [row.id as string, (row.max_capacity as number | null) ?? null]),
  );

  return events.map((event) => ({
    ...event,
    maxCapacity: capacityById.get(event.id) ?? null,
  }));
}
