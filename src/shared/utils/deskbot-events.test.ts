import { describe, expect, it } from "vitest";

import type { AcademyEvent } from "@/core/domain/event";
import { filterDeskbotEvents } from "@/shared/utils/deskbot-events";

function event(partial: Partial<AcademyEvent> & Pick<AcademyEvent, "title" | "slug">): AcademyEvent {
  return {
    id: partial.id ?? "1",
    title: partial.title,
    slug: partial.slug,
    description: partial.description ?? "",
    eventType: partial.eventType ?? "training",
    category: partial.category ?? null,
    startAt: partial.startAt ?? new Date("2026-12-06T10:00:00+03:00"),
    endAt: partial.endAt ?? new Date("2026-12-27T12:00:00+03:00"),
    locationName: partial.locationName ?? "Honaz",
    isOnline: partial.isOnline ?? false,
    isPaid: partial.isPaid ?? true,
    paymentMode: partial.paymentMode ?? "iyzico",
    priceTryCents: partial.priceTryCents ?? 450000,
    displayPriceTryCents: partial.displayPriceTryCents ?? null,
    coverImageUrl: partial.coverImageUrl ?? null,
  };
}

describe("filterDeskbotEvents", () => {
  it("keeps Duko / DeskBot titled events", () => {
    const input = [
      event({ title: "Duko Birinci Seviye — Honaz", slug: "duko-honaz" }),
      event({ title: "3D Yazıcı Yaz Kursu", slug: "3d-yazici" }),
      event({ title: "DeskBot Atölyesi", slug: "deskbot-atolye" }),
    ];
    const filtered = filterDeskbotEvents(input);
    expect(filtered.map((e) => e.slug)).toEqual(["duko-honaz", "deskbot-atolye"]);
  });
});
