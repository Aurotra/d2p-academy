import type { AcademyEvent } from "@/core/domain/event";

const DESKBOT_EVENT_PATTERN = /duko|desk\s*bot|deskbot/i;

/** Published upcoming events that belong to the DeskBot / Duko program. */
export function filterDeskbotEvents(events: AcademyEvent[]): AcademyEvent[] {
  return events.filter((event) => {
    const haystack = [
      event.title,
      event.slug,
      event.description,
      event.category?.name ?? "",
      event.category?.slug ?? "",
      event.locationName ?? "",
    ].join(" ");
    return DESKBOT_EVENT_PATTERN.test(haystack);
  });
}

export type DeskbotEventSummary = {
  id: string;
  title: string;
  slug: string;
  locationName: string | null;
  startAtIso: string;
  isPaid: boolean;
  paymentMode: AcademyEvent["paymentMode"];
};

export function toDeskbotEventSummary(event: AcademyEvent): DeskbotEventSummary {
  return {
    id: event.id,
    title: event.title,
    slug: event.slug,
    locationName: event.locationName,
    startAtIso: event.startAt.toISOString(),
    isPaid: event.isPaid,
    paymentMode: event.paymentMode,
  };
}
