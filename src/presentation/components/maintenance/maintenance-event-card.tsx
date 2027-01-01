import Link from "next/link";

import { EVENT_TYPE_LABELS } from "@/core/domain/event";
import { formatTryCentsDisplay } from "@/core/domain/payment";
import type { MaintenanceEvent } from "@/infrastructure/events/list-maintenance-events";
import { eventPublicPriceTryCents } from "@/infrastructure/events/event-payment-mode";
import { EventEnrollButton } from "@/presentation/components/events/event-enroll-button";
import { Badge } from "@/presentation/components/ui/badge";
import {
  eventLocationLabel,
  formatEventDateTimeRange,
} from "@/shared/utils/event-format";

export function MaintenanceEventCard({ event }: { event: MaintenanceEvent }) {
  const publicPrice = eventPublicPriceTryCents(event);
  const schedule = formatEventDateTimeRange(event.startAt, event.endAt);

  return (
    <article className="rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap gap-2">
        <Badge tone="cyan">{EVENT_TYPE_LABELS[event.eventType]}</Badge>
        {event.category ? (
          <Badge tone="navy" style={{ backgroundColor: event.category.color }}>
            {event.category.name}
          </Badge>
        ) : null}
        {event.isOnline ? <Badge tone="neutral">Online</Badge> : null}
      </div>

      <h3 className="mt-3 text-lg font-bold text-navy-950">
        <Link href={`/etkinlikler/${event.slug}`} className="hover:text-secondary">
          {event.title}
        </Link>
      </h3>

      <dl className="mt-4 grid gap-3 text-sm text-[var(--text-on-surface-soft)] sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-navy-950">Tarih ve saat</dt>
          <dd className="mt-1">{schedule}</dd>
        </div>
        <div>
          <dt className="font-semibold text-navy-950">Konum</dt>
          <dd className="mt-1">{eventLocationLabel(event)}</dd>
        </div>
        {publicPrice != null ? (
          <div>
            <dt className="font-semibold text-navy-950">Ücret</dt>
            <dd className="mt-1">{formatTryCentsDisplay(publicPrice)}</dd>
          </div>
        ) : null}
        {event.maxCapacity != null && event.maxCapacity > 0 ? (
          <div>
            <dt className="font-semibold text-navy-950">Kontenjan</dt>
            <dd className="mt-1">{event.maxCapacity} kişi</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-5">
        <EventEnrollButton
          eventId={event.id}
          paymentMode={event.paymentMode}
          isPaid={event.isPaid}
          compact
          ctaLabel="Etkinliğe Kayıt Ol"
        />
      </div>
    </article>
  );
}
