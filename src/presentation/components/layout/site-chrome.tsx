"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AuthHashHandler } from "@/presentation/components/auth/auth-hash-handler";
import { WhatsAppSupportWidget } from "@/presentation/components/layout/whatsapp-support-widget";
import { SiteFooter } from "@/presentation/components/layout/site-footer";
import { SiteHeader } from "@/presentation/components/layout/site-header";
import { MaintenanceFooter } from "@/presentation/components/maintenance/maintenance-footer";
import { MaintenanceHeader } from "@/presentation/components/maintenance/maintenance-header";
import { SiteAuthProvider } from "@/presentation/providers/site-auth-provider";
import { isInstructorAppPath } from "@/shared/utils/auth-redirect";
import { isMaintenancePublicChromePath } from "@/shared/utils/maintenance-access";
import { scrollToHash } from "@/shared/utils/scroll-to-hash";

interface SiteChromeProps {
  children: ReactNode;
  compactPublicChrome?: boolean;
  adminMaintenanceBanner?: boolean;
}

function scrollToCurrentHash() {
  scrollToHash(window.location.hash);
}

export function SiteChrome({
  children,
  compactPublicChrome = false,
  adminMaintenanceBanner = false,
}: SiteChromeProps) {
  const pathname = usePathname() ?? "";
  const isStandalonePanelRoute =
    pathname.startsWith("/admin") ||
    isInstructorAppPath(pathname) ||
    pathname === "/projeksiyon" ||
    pathname.startsWith("/projeksiyon/");
  const useMaintenanceChrome =
    compactPublicChrome && isMaintenancePublicChromePath(pathname);

  useEffect(() => {
    if (isStandalonePanelRoute) {
      return;
    }

    scrollToCurrentHash();
    const timeoutIds = [100, 300].map((delay) => window.setTimeout(scrollToCurrentHash, delay));
    const onHashChange = () => scrollToCurrentHash();
    window.addEventListener("hashchange", onHashChange);

    return () => {
      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [pathname, isStandalonePanelRoute]);

  return (
    <>
      <AuthHashHandler />
      <SiteAuthProvider>
        {isStandalonePanelRoute ? (
          children
        ) : (
          <>
            {adminMaintenanceBanner ? (
              <div className="bg-navy-950 px-4 py-2 text-center text-xs font-semibold text-white sm:text-sm">
                Bakım çalışması modu açık. Tanıtım sayfaları kapalı; giriş, etkinlik kaydı ve ödeme
                devam eder.{" "}
                <a href="/admin/ayarlar" className="underline underline-offset-2">
                  Site ayarları
                </a>
              </div>
            ) : null}
            {useMaintenanceChrome ? <MaintenanceHeader /> : <SiteHeader />}
            <main className="pb-24 sm:pb-0">{children}</main>
            {useMaintenanceChrome ? <MaintenanceFooter /> : <SiteFooter />}
            <WhatsAppSupportWidget />
          </>
        )}
      </SiteAuthProvider>
    </>
  );
}
