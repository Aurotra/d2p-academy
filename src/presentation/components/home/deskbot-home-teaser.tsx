import Link from "next/link";

import { DESKBOT, DESKBOT_PATH } from "@/shared/constants/deskbot";

/** Compact home strip — DeskBot program discovery without touching the hero. */
export function DeskbotHomeTeaser() {
  return (
    <section
      aria-label="DeskBot (Duko) eğitim programı"
      className="border-y border-[rgba(44,24,16,0.08)] bg-gradient-to-r from-[#F7F1E8] via-[#F9E4C8] to-[#F7F1E8]"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#EA580C]">
            Yeni program · DeskBot ({DESKBOT.nickname})
          </p>
          <p className="mt-1 text-base font-bold text-[#2C1810] sm:text-lg">
            8 saatte kendi botunu yap — {DESKBOT.startDateLabel}
          </p>
          <p className="mt-0.5 text-sm text-[#5C4033]">
            {DESKBOT.venue} · {DESKBOT.scheduleLabel}
          </p>
        </div>
        <Link
          href={DESKBOT_PATH}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F27D16] to-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(234,88,12,0.28)] transition hover:brightness-105"
        >
          DeskBot&apos;u keşfet
        </Link>
      </div>
    </section>
  );
}
