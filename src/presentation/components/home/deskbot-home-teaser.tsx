import Image from "next/image";
import Link from "next/link";

import { DESKBOT, DESKBOT_PATH } from "@/shared/constants/deskbot";

/** Home promo — clickable Duko creative linking to /deskbot. */
export function DeskbotHomeTeaser() {
  return (
    <section
      aria-label="DeskBot (Duko) eğitim programı"
      className="border-y border-[rgba(44,24,16,0.08)] bg-[#F7F1E8]"
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Link
          href={DESKBOT_PATH}
          className="group relative mx-auto block max-w-md overflow-hidden rounded-2xl shadow-[0_16px_40px_rgba(44,24,16,0.12)] outline-none ring-[#F27D16]/0 transition hover:shadow-[0_20px_48px_rgba(234,88,12,0.22)] focus-visible:ring-4 md:max-w-lg lg:max-w-xl"
        >
          <Image
            src={DESKBOT.homePromoImage}
            alt="Kendi Robotunu Kendin Yap — Duko DeskBot ile 8 saatte kodlamaya başla. Detaylı bilgi için tıkla."
            width={764}
            height={1024}
            className="h-auto w-full transition duration-300 group-hover:scale-[1.015]"
            sizes="(max-width: 768px) 100vw, 576px"
            priority={false}
          />
          <span className="sr-only">Duko DeskBot sayfasına git</span>
        </Link>
      </div>
    </section>
  );
}
