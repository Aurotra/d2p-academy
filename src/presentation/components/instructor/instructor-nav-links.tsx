"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/instructor", label: "Etkinliklerim", match: (path: string) => path === "/instructor" },
  {
    href: "/instructor/presentations",
    label: "Sunumlarım",
    match: (path: string) => path.startsWith("/instructor/presentations"),
  },
  {
    href: "/tasarim?from=instructor",
    label: "D2P Tasarım",
    match: (path: string) => path.startsWith("/tasarim"),
  },
  {
    href: "/instructor/challenge",
    label: "Challenge",
    match: (path: string) => path.startsWith("/instructor/challenge"),
  },
  {
    href: "/instructor/logo",
    label: "Logo",
    match: (path: string) => path.startsWith("/instructor/logo"),
  },
  {
    href: "/sekil-dedektifi?from=instructor",
    label: "Şekil Dedektifi",
    match: (path: string) => path.startsWith("/sekil-dedektifi"),
  },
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
] as const;

export function InstructorNavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap items-center gap-2" aria-label="Eğitmen menü">
      {links.map((link) => {
        const active = link.match(pathname);
        const className = active
          ? "inline-flex min-h-10 items-center justify-center rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-white shadow-sm ring-2 ring-secondary/30"
          : "inline-flex min-h-10 items-center justify-center rounded-xl border-2 border-secondary/40 bg-white px-4 py-2 text-sm font-bold text-secondary transition hover:border-secondary hover:bg-secondary/10";
        const external = link.href.startsWith("/duko-studyo") || link.href.startsWith("/3d-yazici-atolyesi");

        if (external) {
          return (
            <a key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={className}>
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
    </nav>
  );
}
