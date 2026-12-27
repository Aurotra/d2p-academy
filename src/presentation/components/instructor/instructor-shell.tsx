import type { ReactNode } from "react";
import Link from "next/link";

import type { Profile } from "@/core/domain/auth";
import { BRAND_SURFACE_HEADER } from "@/shared/constants/brand-surfaces";
import { LogoutButton } from "@/presentation/components/dashboard/logout-button";
import { InstructorNavLinks } from "@/presentation/components/instructor/instructor-nav-links";
import { BrandLogo } from "@/presentation/components/layout/brand-logo";

interface InstructorShellProps {
  profile: Profile;
  isAdmin: boolean;
  children: ReactNode;
}

export function InstructorShell({ profile, isAdmin, children }: InstructorShellProps) {
  const showParentPanel = profile.role === "parent" || profile.role === "admin";

  return (
    <div className="min-h-screen bg-surface-section">
      <header className={`${BRAND_SURFACE_HEADER} border-b`}>
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <BrandLogo href="/" height={44} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary">
                  Eğitmen paneli
                </p>
                <p className="text-sm font-semibold text-navy-950">{profile.fullName}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="inline-flex min-h-10 items-center rounded-xl border border-border-surface bg-white px-4 text-sm font-semibold text-navy-950 transition hover:border-secondary"
                >
                  Admin paneli
                </Link>
              ) : null}
              {showParentPanel ? (
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-10 items-center rounded-xl border border-border-surface bg-white px-4 text-sm font-semibold text-navy-950 transition hover:border-secondary"
                >
                  Veli paneli
                </Link>
              ) : null}
              <LogoutButton />
            </div>
          </div>
          <InstructorNavLinks />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
