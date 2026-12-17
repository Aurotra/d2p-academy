import type { SupabaseClient } from "@supabase/supabase-js";

import type { AcademyEvent, EventCategory, EventType } from "@/core/domain/event";
import type { EventRepository } from "@/core/use-cases/list-upcoming-events";
import { resolveEventPaymentMode } from "@/infrastructure/events/event-payment-mode";

interface EventCategoryRow {
  id: string;
  name: string;
  slug: string;
  color: string;
}

const EVENT_SELECT = `
        id,
        title,
        slug,
        description,
        status,
        event_type,
        start_at,
        end_at,
        location_name,
        is_online,
        is_paid,
        payment_mode,
        price_try_cents,
        display_price_try_cents,
        cover_image_url,
        event_categories (
          id,
          name,
          slug,
          color
        )
      `;

interface EventRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: string;
  event_type: EventType;
  start_at: string;
  end_at: string;
  location_name: string | null;
  is_online: boolean;
  is_paid: boolean;
  payment_mode: string | null;
  price_try_cents: number | null;
  display_price_try_cents: number | null;
  cover_image_url: string | null;
  event_categories: EventCategoryRow | EventCategoryRow[] | null;
}

function mapCategory(row: EventCategoryRow | null): EventCategory | null {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    color: row.color,
  };
}

function publishedRows(data: EventRow[] | null): EventRow[] {
  return (data ?? []).filter((row) => row.status === "published");
}

function mapEvent(row: EventRow): AcademyEvent {
  const categoryRow = Array.isArray(row.event_categories)
    ? (row.event_categories[0] ?? null)
    : row.event_categories;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    eventType: row.event_type,
    category: mapCategory(categoryRow),
    startAt: new Date(row.start_at),
    endAt: new Date(row.end_at),
    locationName: row.location_name,
    isOnline: row.is_online,
    isPaid: Boolean(row.is_paid),
    paymentMode: resolveEventPaymentMode({
      paymentMode: row.payment_mode,
      isPaid: row.is_paid,
    }),
    priceTryCents: row.price_try_cents,
    displayPriceTryCents: row.display_price_try_cents,
    coverImageUrl: row.cover_image_url,
  };
}

export class SupabaseEventRepository implements EventRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listUpcoming(limit: number): Promise<AcademyEvent[]> {
    const { data, error } = await this.client
      .from("events")
      .select(EVENT_SELECT)
      .eq("status", "published")
      .eq("is_hybrid_kit_shadow", false)
      .gte("end_at", new Date().toISOString())
      .order("start_at", { ascending: true })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch upcoming events: ${error.message}`);
    }

    return publishedRows(data as EventRow[]).map(mapEvent);
  }

  async listPublishedUpcoming(limit = 50): Promise<AcademyEvent[]> {
    return this.listUpcoming(limit);
  }

  async getPublishedBySlug(slug: string): Promise<AcademyEvent | null> {
    const { data, error } = await this.client
      .from("events")
      .select(EVENT_SELECT)
      .eq("status", "published")
      .eq("is_hybrid_kit_shadow", false)
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      throw new Error(`Etkinlik alınamadı: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    const row = data as EventRow;
    if (row.status !== "published") {
      return null;
    }

    return mapEvent(row);
  }

  async listPublishedSlugs(): Promise<Array<{ slug: string; updatedAt: Date }>> {
    const { data, error } = await this.client
      .from("events")
      .select("slug, updated_at, status")
      .eq("status", "published")
      .eq("is_hybrid_kit_shadow", false)
      .order("start_at", { ascending: false });

    if (error) {
      throw new Error(`Etkinlik listesi alınamadı: ${error.message}`);
    }

    return (data ?? [])
      .filter((row) => row.status === "published")
      .map((row) => ({
        slug: row.slug as string,
        updatedAt: new Date(row.updated_at as string),
      }));
  }
}
