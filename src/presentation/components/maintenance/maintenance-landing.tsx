import { listMaintenanceEvents } from "@/infrastructure/events/list-maintenance-events";
import { MaintenanceEventCard } from "@/presentation/components/maintenance/maintenance-event-card";
import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { BRAND_SURFACE_CARD } from "@/shared/constants/brand-surfaces";

export async function MaintenanceLanding({ message }: { message: string }) {
  let events: Awaited<ReturnType<typeof listMaintenanceEvents>> = [];

  try {
    events = await listMaintenanceEvents(50);
  } catch {
    events = [];
  }

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <section className={`${BRAND_SURFACE_CARD} p-5 sm:p-8`}>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-document-primary">
            Bakım çalışması
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-navy-950 sm:text-3xl">
            Kısa süreli güncelleme
          </h1>
          <p className="mt-4 text-base leading-7 text-muted">{message}</p>
        </section>

        <section className="mt-8">
          <div className="max-w-2xl">
            <h2 className="text-xl font-black text-navy-950 sm:text-2xl">Aktif etkinlikler</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Kayıt ve ödeme işlemleri bakım süresince açık kalır.
            </p>
          </div>

          {events.length === 0 ? (
            <div className={`mt-6 ${BRAND_SURFACE_CARD} px-5 py-12 text-center text-subtle`}>
              Şu an yayınlanmış yaklaşan etkinlik yok. Yeni programlar eklendiğinde burada
              listelenecek.
            </div>
          ) : (
            <div className="mt-6 grid gap-4">
              {events.map((event) => (
                <MaintenanceEventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </section>
      </div>
    </PublicPageShell>
  );
}
