"use client";

import Link from "next/link";

import { BrandLogo } from "@/presentation/components/layout/brand-logo";
import { useSiteAuth } from "@/presentation/providers/site-auth-provider";
import { BRAND_SURFACE_HEADER } from "@/shared/constants/brand-surfaces";
import { buttonLinkClasses } from "@/presentation/components/ui/button";

export function MaintenanceHeader() {
  const { isAuthResolved, isLoggedIn, panelHref } = useSiteAuth();

  return (
    <header className={`sticky top-0 z-50 ${BRAND_SURFACE_HEADER}`}>
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <BrandLogo href="/" height={40} />
        <div className="flex min-h-11 items-center">
          {!isAuthResolved ? (
            <span className="h-10 w-24 animate-pulse rounded-xl bg-surface-section" aria-hidden />
          ) : isLoggedIn ? (
            <Link href={panelHref} className={buttonLinkClasses("secondary", "min-h-11 px-4 py-2")}>
              Profilim
            </Link>
          ) : (
            <Link href="/login" className={buttonLinkClasses("primary", "min-h-11 px-4 py-2")}>
              Giriş Yap
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
