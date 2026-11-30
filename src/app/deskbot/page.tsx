import { SupabaseEventRepository } from "@/infrastructure/repositories/supabase-event-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { DeskbotLanding } from "@/presentation/components/deskbot/deskbot-landing";
import { deskbotPageMetadata } from "@/shared/seo/public-pages";
import {
  filterDeskbotEvents,
  toDeskbotEventSummary,
} from "@/shared/utils/deskbot-events";

export const dynamic = "force-dynamic";

export const metadata = deskbotPageMetadata;

export default async function DeskbotPage() {
  let activeEvents: ReturnType<typeof toDeskbotEventSummary>[] = [];

  try {
    const client = await createSupabaseServerClient();
    if (client) {
      const repository = new SupabaseEventRepository(client);
      const upcoming = await repository.listPublishedUpcoming(50);
      activeEvents = filterDeskbotEvents(upcoming).map(toDeskbotEventSummary);
    }
  } catch {
    activeEvents = [];
  }

  return <DeskbotLanding activeEvents={activeEvents} />;
}
