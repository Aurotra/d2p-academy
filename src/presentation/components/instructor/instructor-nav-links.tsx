"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const groups = [
  {
    title: "Panel",
    links: [
      { href: "/instructor", label: "Etkinliklerim", match: (path: string) => path === "/instructor" },
      {
        href: "/instructor/presentations",
        label: "Sunumlarım",
        match: (path: string) => path.startsWith("/instructor/presentations"),
      },
    ],
  },
  {
    title: "Ders araçları",
    links: [
      {
        href: "/duko-studyo/index.html?from=instructor",
        label: "Duko Stüdyo",
        match: (path: string) => path.startsWith("/duko-studyo"),
      },
      {
        href: "/3d-yazici-atolyesi/index.html?from=instructor",
        label: "3D Yazıcı Atölyesi",
        match: (path: string) => path.startsWith("/3d-yazici-atolyesi"),
      },
      {
        href: "/tasarim?from=instructor",
        label: "D2P Tasarım",
        match: (path: string) => path.startsWith("/tasarim"),
      },
      {
        href: "/sekil-dedektifi?from=instructor",
        label: "Şekil Dedektifi",
        match: (path: string) => path.startsWith("/sekil-dedektifi"),
      },
    ],
  },
  {
    title: "Sınıf",
    links: [
      {
        href: "/instructor/challenge",
        label: "Challenge",
        match: (path: string) => path.startsWith("/instructor/challenge"),
      },
      {
        href: "/instructor/logo",
        label: "Tam ekran logo",
        match: (path: string) => path.startsWith("/instructor/logo"),
      },
    ],
  },
] as const;

function linkClass(active: boolean): string {
  return active
    ? "inline-flex min-h-10 items-center justify-center rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-white shadow-sm"
    : "inline-flex min-h-10 items-center justify-center rounded-xl border border-secondary/30 bg-white px-4 py-2 text-sm font-semibold text-navy-950 transition hover:border-secondary hover:bg-secondary/10";
}

export function InstructorNavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-4" aria-label="Eğitmen menü">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
            {group.title}
          </p>
          <div className="flex flex-wrap gap-2">
            {group.links.map((link) => {
              const active = link.match(pathname);
              const className = linkClass(active);
              const external =
                link.href.startsWith("/duko-studyo") || link.href.startsWith("/3d-yazici-atolyesi");

              if (external) {
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={className}
                  >
                    {link.label}
                  </a>
                );
              }

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={className}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
