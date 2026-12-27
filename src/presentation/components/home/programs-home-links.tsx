import Link from "next/link";

import { BRAND_SURFACE_CARD } from "@/shared/constants/brand-surfaces";
import { ACADEMY_PROGRAMS, PROGRAMS_PATH, programPath } from "@/shared/content/programs";

export function ProgramsHomeLinks() {
  return (
    <section className="px-4 py-12 sm:px-6 lg:px-8" aria-labelledby="home-programs-heading">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-document-primary">
              Programlar
            </p>
            <h2 id="home-programs-heading" className="mt-2 text-2xl font-bold text-navy-950 sm:text-3xl">
              Denizli 3D tasarım ve 3D yazıcı eğitimleri
            </h2>
          </div>
          <Link href={PROGRAMS_PATH} className="text-sm font-semibold text-document-primary hover:underline">
            Tüm programlar →
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {ACADEMY_PROGRAMS.map((program) => (
            <li key={program.slug}>
              <Link
                href={programPath(program.slug)}
                className={`block h-full p-6 transition hover:border-secondary/40 ${BRAND_SURFACE_CARD}`}
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-subtle">
                  {program.eyebrow}
                </p>
                <h3 className="mt-2 text-lg font-bold text-navy-950">{program.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{program.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
