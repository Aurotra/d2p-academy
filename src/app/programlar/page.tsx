import Link from "next/link";

import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { BRAND_SURFACE_CARD } from "@/shared/constants/brand-surfaces";
import { ACADEMY_PROGRAMS, programPath } from "@/shared/content/programs";
import { DESKBOT_PATH } from "@/shared/constants/deskbot";
import { publicPageMetadata } from "@/shared/seo/metadata";

export const metadata = publicPageMetadata({
  title: "Denizli 3D Tasarım ve Atölye Programları",
  description:
    "D2P Academy programları: Denizli'de çocuklar için 3D tasarım ve 3D yazıcı eğitimi, mekanik sistemler atölyesi ve Duko DeskBot.",
  path: "/programlar",
  keywords: [
    "Denizli 3D yazıcı kursu",
    "Denizli 3D tasarım eğitimi",
    "çocuk 3D baskı atölyesi",
    "D2P Academy programları",
  ],
});

export default function ProgramsIndexPage() {
  return (
    <PublicPageShell>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-document-primary">
          Programlar
        </p>
        <h1 className="mt-2 text-3xl font-bold text-navy-950 sm:text-4xl">
          Denizli 3D tasarım ve üretim programları
        </h1>
        <p className="mt-4 text-base leading-7 text-muted">
          Her programın kendi sayfası var. Güncel tarih, ücret ve kontenjan açık gruplarda
          yayınlanır.
        </p>

        <ul className="mt-10 space-y-4">
          {ACADEMY_PROGRAMS.map((program) => (
            <li key={program.slug}>
              <Link
                href={programPath(program.slug)}
                className={`block p-6 transition hover:border-secondary/40 ${BRAND_SURFACE_CARD}`}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                  {program.eyebrow}
                </p>
                <h2 className="mt-2 text-xl font-bold text-navy-950">{program.title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{program.summary}</p>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={DESKBOT_PATH}
              className={`block p-6 transition hover:border-secondary/40 ${BRAND_SURFACE_CARD}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                Kodlama botu
              </p>
              <h2 className="mt-2 text-xl font-bold text-navy-950">Duko DeskBot · Birinci Seviye</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                10–14 yaş için 8 saatlik atölye. Çocuk kendi kodlama botunu tasarlar, üretir ve
                canlandırır.
              </p>
            </Link>
          </li>
        </ul>
      </div>
    </PublicPageShell>
  );
}
