import Link from "next/link";

import type { AcademyEvent } from "@/core/domain/event";
import { formatTryCentsDisplay } from "@/core/domain/payment";
import { eventPublicPriceTryCents } from "@/infrastructure/events/event-payment-mode";
import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { ProgramJsonLd } from "@/presentation/components/seo/program-json-ld";
import { buttonLinkClasses } from "@/presentation/components/ui/button";
import { BRAND_SURFACE_CARD } from "@/shared/constants/brand-surfaces";
import type { AcademyProgram } from "@/shared/content/programs";
import { PROGRAMS_PATH } from "@/shared/content/programs";
import {
  eventLocationLabel,
  formatEventDateTimeRange,
} from "@/shared/utils/event-format";

export function ProgramDetail({
  program,
  events,
}: {
  program: AcademyProgram;
  events: AcademyEvent[];
}) {
  return (
    <>
      <ProgramJsonLd program={program} />
      <PublicPageShell>
        <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <Link
            href={PROGRAMS_PATH}
            className="text-sm font-semibold text-document-primary hover:underline"
          >
            ← Tüm programlar
          </Link>
          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-document-primary">
            {program.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-bold text-navy-950 sm:text-4xl">{program.title}</h1>
          <p className="mt-4 text-base leading-7 text-muted">{program.summary}</p>

          <dl className={`mt-8 grid gap-4 p-5 text-sm sm:grid-cols-2 ${BRAND_SURFACE_CARD}`}>
            <div>
              <dt className="font-semibold text-navy-950">Kimler için</dt>
              <dd className="mt-1 leading-6 text-muted">{program.audience}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy-950">Süre ve kayıt</dt>
              <dd className="mt-1 leading-6 text-muted">{program.durationNote}</dd>
            </div>
          </dl>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Çocuk ne kazanır?</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-muted">
              {program.outcomes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Programa dahil olanlar</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-muted">
              {program.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Açık gruplar</h2>
            {events.length === 0 ? (
              <p className={`mt-4 p-5 text-sm leading-6 text-muted ${BRAND_SURFACE_CARD}`}>
                Bu program için şu an yayında grup yok. Yeni tarih açıldığında{" "}
                <Link href="/etkinlikler" className="font-semibold text-document-primary hover:underline">
                  Etkinlikler
                </Link>{" "}
                sayfasında görünür. Uygun tarih yoksa veli panelinden kurs talebi bırakılabilir.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {events.map((event) => {
                  const price = eventPublicPriceTryCents(event);
                  return (
                    <li key={event.id} className={`p-5 ${BRAND_SURFACE_CARD}`}>
                      <h3 className="text-lg font-bold text-navy-950">{event.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted">
                        {formatEventDateTimeRange(event.startAt, event.endAt)}
                        {" · "}
                        {eventLocationLabel(event)}
                        {price != null ? ` · ${formatTryCentsDisplay(price)}` : ""}
                      </p>
                      <Link
                        href={`/etkinlikler/${event.slug}`}
                        className="mt-3 inline-flex text-sm font-semibold text-document-primary hover:underline"
                      >
                        Grup detayı ve kayıt →
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mt-10">
            <h2 className="text-2xl font-bold text-navy-950">Sık sorulanlar</h2>
            <div className="mt-4 space-y-4">
              {program.faq.map((item) => (
                <section key={item.question} className={`p-5 ${BRAND_SURFACE_CARD}`}>
                  <h3 className="text-base font-bold text-navy-950">{item.question}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{item.answer}</p>
                </section>
              ))}
            </div>
          </section>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/etkinlikler" className={buttonLinkClasses("primary")}>
              Güncel grupları gör
            </Link>
            <Link href="/veli-rehberi" className={buttonLinkClasses("outline")}>
              Veli kayıt rehberi
            </Link>
          </div>
        </article>
      </PublicPageShell>
    </>
  );
}
