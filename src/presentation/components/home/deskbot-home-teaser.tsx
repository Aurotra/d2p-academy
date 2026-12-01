import Image from "next/image";
import Link from "next/link";

import { DESKBOT, DESKBOT_PATH } from "@/shared/constants/deskbot";

/** Horizontal home band — product visual + copy, whole card links to /deskbot. */
export function DeskbotHomeTeaser() {
  return (
    <section
      aria-label="DeskBot (Duko) eğitim programı"
      className="bg-surface-section px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <Link
          href={DESKBOT_PATH}
          className="group grid overflow-hidden rounded-3xl border border-border-surface bg-white shadow-lg shadow-secondary/10 outline-none transition hover:border-[#F27D16]/35 hover:shadow-[0_18px_40px_rgba(234,88,12,0.16)] focus-visible:ring-4 focus-visible:ring-[#F27D16]/40 md:grid-cols-2"
        >
          <div className="relative aspect-[5/4] w-full overflow-hidden bg-[#F7F1E8] md:aspect-auto md:h-full md:min-h-[320px]">
            <Image
              src={DESKBOT.homePromoProductImage}
              alt="Duko DeskBot — masaüstü kodlama botu"
              fill
              className="object-cover object-center transition duration-500 group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 100vw, 576px"
            />
          </div>

          <div className="flex flex-col justify-center gap-4 px-6 py-7 sm:px-8 sm:py-9">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#EA580C]">
              Yeni program · {DESKBOT.nickname}
            </p>
            <div>
              <h2 className="text-2xl font-black leading-tight text-navy-950 sm:text-3xl">
                Kendi robotunu kendin yap
              </h2>
              <p className="mt-2 text-base leading-7 text-[var(--text-on-surface-soft)] sm:text-lg">
                {DESKBOT.tagline}. {DESKBOT.ageRange} · {DESKBOT.scheduleLabel}.
              </p>
            </div>
            <ul className="space-y-1.5 text-sm text-navy-900">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EA580C]" aria-hidden />
                Eğlenerek öğrenen çocuklar
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EA580C]" aria-hidden />
                İlk mühendislik deneyimi
              </li>
            </ul>
            <span className="mt-1 inline-flex w-fit items-center rounded-full bg-gradient-to-br from-[#F27D16] to-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(234,88,12,0.28)] transition group-hover:brightness-105">
              Detaylı bilgi
              <span aria-hidden className="ml-1.5">
                →
              </span>
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
