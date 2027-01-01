import "server-only";

import type { AcademyEvent } from "@/core/domain/event";
import { SupabaseEventRepository } from "@/infrastructure/repositories/supabase-event-repository";
import { createSupabasePublicClient } from "@/infrastructure/supabase/create-public-client";

export async function listMaintenanceEvents(limit = 50): Promise<AcademyEvent[]> {
  const client = createSupabasePublicClient();
  if (!client) {
    return [];
  }

  return new SupabaseEventRepository(client).listPublishedUpcoming(limit);
}
