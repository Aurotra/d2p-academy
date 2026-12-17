import { NextResponse } from "next/server";

import { listUpcomingEvents } from "@/core/use-cases/list-upcoming-events";
import { SupabaseEventRepository } from "@/infrastructure/repositories/supabase-event-repository";
import { createSupabasePublicClient } from "@/infrastructure/supabase/create-public-client";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limitParam = Number(new URL(request.url).searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) ? Math.min(6, Math.max(1, limitParam)) : 3;
  const client = createSupabasePublicClient();

  if (!client) {
    return NextResponse.json({ data: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const events = await listUpcomingEvents(new SupabaseEventRepository(client), limit);
    return NextResponse.json(
      {
        data: events.map((event) => ({
          id: event.id,
          title: event.title,
          slug: event.slug,
          eventType: event.eventType,
          startAt: event.startAt.toISOString(),
          endAt: event.endAt.toISOString(),
          locationName: event.locationName,
          isOnline: event.isOnline,
          isPaid: event.isPaid,
          paymentMode: event.paymentMode,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ data: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
