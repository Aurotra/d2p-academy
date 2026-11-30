"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { AuthPortalLink } from "@/presentation/components/auth/auth-portal-link";
import { BrandLogo } from "@/presentation/components/layout/brand-logo";
import { useSiteAuth } from "@/presentation/providers/site-auth-provider";
import { BRAND_SURFACE_HEADER } from "@/shared/constants/brand-surfaces";
import { PARENT_GUIDE_PATH } from "@/shared/constants/parent-guide";
import { scrollToHash } from "@/shared/utils/scroll-to-hash";

const navItems = [
  { href: "/#hero", label: "Ana Sayfa" },
  { href: "/etkinlikler", label: "Etkinlikler" },
  { href: "/deskbot", label: "DeskBot" },
  { href: "/magaza", label: "Mağaza" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: PARENT_GUIDE_PATH, label: "Veli Rehberi" },
  { href: "/#certificate", label: "Sertifika Doğrula" },
  { href: "/galeri", label: "Galeri" },
  { href: "/kurumsal-talep", label: "Kurumsal Talep" },
  { href: "/iletisim", label: "İletişim" },
] as const;

function handleSamePageHashNav(
  event: React.MouseEvent<HTMLAnchorElement>,
  href: string,
  pathname: string,
) {
  const hashIndex = href.indexOf("#");
  if (hashIndex === -1) {
    return;
  }

  const targetPath = href.slice(0, hashIndex) || "/";
  const hash = href.slice(hashIndex);

  if (targetPath !== pathname) {
    return;
  }

  event.preventDefault();
  scrollToHash(hash);
  window.history.pushState(null, "", `${targetPath}${hash}`);
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <span className="relative block h-5 w-6" aria-hidden>
      <span
        className={`absolute left-0 top-0 block h-0.5 w-6 rounded-full bg-current transition-all duration-300 ease-out motion-reduce:transition-none ${
          open ? "top-2 rotate-45" : ""
        }`}
      />
      <span
        className={`absolute left-0 top-2 block h-0.5 w-6 rounded-full bg-current transition-all duration-300 ease-out motion-reduce:transition-none ${
          open ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100"
        }`}
      />
      <span
        className={`absolute left-0 top-4 block h-0.5 w-6 rounded-full bg-current transition-all duration-300 ease-out motion-reduce:transition-none ${
          open ? "top-2 -rotate-45" : ""
        }`}
      />
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const {
    isAuthResolved,
    isLoggedIn,
    sessionKind,
    userDisplayName,
    panelHref,
    signOut,
  } = useSiteAuth();

  const closeMobileMenu = useCallback(() => {
    setIsMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    closeMobileMenu();
  }, [pathname, closeMobileMenu]);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeMobileMenu();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isMobileMenuOpen, closeMobileMenu]);

  async function handleLogout() {
    const redirectKind = sessionKind;
    setIsLoggingOut(true);
    closeMobileMenu();

    try {
      await signOut();
      const destination = redirectKind === "student" ? "/student-login" : "/";
      router.push(destination);
      router.refresh();
    } catch {
      // Keep current session UI if logout fails.
    } finally {
      setIsLoggingOut(false);
    }
  }

  const showGuestAuthActions = isAuthResolved && !isLoggedIn;
  const showLoggedInActions = isAuthResolved && isLoggedIn;

  return (
    <header className="sticky top-0 z-50">
      <div className={`relative z-50 ${BRAND_SURFACE_HEADER}`}>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 lg:gap-6 lg:px-8">
          <div className="flex shrink-0 items-center">
            <BrandLogo height={48} />
          </div>

          <nav
            className="site-header-nav hidden min-w-0 flex-1 justify-center xl:flex"
            aria-label="Ana menü"
          >
            <ul className="mx-auto flex w-max flex-nowrap items-center gap-x-2 2xl:gap-x-5">
              {navItems.map((item) => (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    className="whitespace-nowrap text-xs font-medium text-navy-900 transition hover:text-primary 2xl:text-sm"
                    onClick={(event) => handleSamePageHashNav(event, item.href, pathname)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden min-h-[40px] shrink-0 items-center gap-1.5 xl:flex 2xl:gap-3">
            {showLoggedInActions ? (
              <>
                {userDisplayName ? (
                  <span className="max-w-[8rem] truncate text-xs font-medium text-muted 2xl:max-w-[14rem] 2xl:text-sm">
                    {userDisplayName}
                  </span>
                ) : null}
                <Link
                  href={panelHref}
                  className="rounded-xl bg-secondary px-3 py-2 text-xs font-semibold text-white transition hover:bg-secondary-hover hover:shadow-glow-secondary 2xl:px-4 2xl:text-sm"
                >
                  Panelim
                </Link>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={() => void handleLogout()}
                  className="rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover hover:shadow-glow-primary disabled:opacity-60 2xl:px-4 2xl:text-sm"
                >
                  {isLoggingOut ? "Çıkış..." : "Çıkış Yap"}
                </button>
              </>
            ) : null}
            {showGuestAuthActions ? (
              <>
                <AuthPortalLink href="/student-login" kind="student" className="px-3 py-2 text-xs 2xl:px-4 2xl:text-sm">
                  Öğrenci Girişi
                </AuthPortalLink>
                <AuthPortalLink href="/login" kind="parent" className="px-3 py-2 text-xs 2xl:px-4 2xl:text-sm">
                  Veli Girişi
                </AuthPortalLink>
                <Link
                  href="/register"
                  className="rounded-xl bg-secondary px-3 py-2 text-xs font-semibold text-white transition hover:bg-secondary-hover hover:shadow-glow-secondary 2xl:px-4 2xl:text-sm"
                >
                  Hesap Oluştur
                </Link>
              </>
            ) : null}
          </div>

          <button
            type="button"
            className={`relative z-[60] ml-auto inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border-surface bg-white/80 p-2.5 text-navy-900 shadow-sm transition hover:border-primary/30 hover:text-primary xl:hidden ${
              isMobileMenuOpen ? "border-primary/30 text-primary" : ""
            }`}
            aria-label={isMobileMenuOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-main-menu"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
          >
            <MenuIcon open={isMobileMenuOpen} />
          </button>
        </div>
      </div>

      <button
        type="button"
        className={`mobile-menu-backdrop fixed inset-0 z-40 bg-navy-950/20 backdrop-blur-[2px] transition-opacity duration-300 ease-out motion-reduce:transition-none xl:hidden ${
          isMobileMenuOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        aria-label="Menüyü kapat"
        aria-hidden={!isMobileMenuOpen}
        tabIndex={isMobileMenuOpen ? 0 : -1}
        onClick={closeMobileMenu}
      />
      <nav
        id="mobile-main-menu"
        inert={!isMobileMenuOpen}
        className={`mobile-menu-panel fixed inset-x-0 bottom-0 top-20 z-50 overflow-y-auto overscroll-contain border-t border-border-surface bg-gradient-to-b from-surface-base to-surface-section px-4 py-5 shadow-lg shadow-secondary/10 transition-all duration-300 ease-out motion-reduce:transition-none xl:hidden sm:px-6 ${
          isMobileMenuOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-3 opacity-0"
        }`}
        aria-label="Mobil menü"
        aria-hidden={!isMobileMenuOpen}
      >
        <ul className="space-y-1">
          {navItems.map((item, index) => (
            <li
              key={item.href}
              className={`transition-all duration-300 ease-out motion-reduce:transition-none ${
                isMobileMenuOpen ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
              }`}
              style={{
                transitionDelay: isMobileMenuOpen ? `${index * 35}ms` : "0ms",
              }}
            >
              <Link
                href={item.href}
                className="flex items-center rounded-xl px-4 py-3 text-base font-semibold text-navy-900 transition hover:bg-white/70 hover:text-primary"
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={(event) => {
                  handleSamePageHashNav(event, item.href, pathname);
                  closeMobileMenu();
                }}
              >
                <span className="mr-3 h-2 w-2 shrink-0 rounded-full bg-accent" />
                {item.label}
              </Link>
            </li>
          ))}
          <li
            className={`pt-2 transition-all duration-300 ease-out motion-reduce:transition-none ${
              isMobileMenuOpen ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
            style={{
              transitionDelay: isMobileMenuOpen ? `${navItems.length * 35}ms` : "0ms",
            }}
          >
            <Link
              href="/projeksiyon"
              aria-label="Projeksiyon arka planı"
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-full opacity-[0.14] transition hover:opacity-45 focus-visible:opacity-60"
              tabIndex={isMobileMenuOpen ? 0 : -1}
              onClick={closeMobileMenu}
              title="Projeksiyon"
            >
              <span className="h-2 w-2 rounded-full bg-navy-950" aria-hidden />
            </Link>
          </li>
        </ul>

        <div
          className={`mt-5 flex min-h-[52px] flex-col gap-3 border-t border-border-surface pt-5 transition-all duration-300 ease-out motion-reduce:transition-none ${
            isMobileMenuOpen ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
          }`}
          style={{ transitionDelay: isMobileMenuOpen ? "280ms" : "0ms" }}
        >
          {showLoggedInActions ? (
            <>
              {userDisplayName ? (
                <p className="px-1 text-center text-sm font-medium text-muted">
                  {userDisplayName}
                </p>
              ) : null}
              <Link
                href={panelHref}
                className="inline-flex items-center justify-center rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-white transition hover:bg-secondary-hover hover:shadow-glow-secondary"
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={closeMobileMenu}
              >
                Panelim
              </Link>
              <button
                type="button"
                disabled={isLoggingOut}
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={() => void handleLogout()}
                className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover hover:shadow-glow-primary disabled:opacity-60"
              >
                {isLoggingOut ? "Çıkış..." : "Çıkış Yap"}
              </button>
            </>
          ) : null}
          {showGuestAuthActions ? (
            <>
              <AuthPortalLink
                href="/student-login"
                kind="student"
                block
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={closeMobileMenu}
              >
                Öğrenci Girişi
              </AuthPortalLink>
              <AuthPortalLink
                href="/login"
                kind="parent"
                block
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={closeMobileMenu}
              >
                Veli Girişi
              </AuthPortalLink>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-white transition hover:bg-secondary-hover hover:shadow-glow-secondary"
                tabIndex={isMobileMenuOpen ? 0 : -1}
                onClick={closeMobileMenu}
              >
                Hesap Oluştur
              </Link>
            </>
          ) : null}
        </div>
      </nav>
    </header>
  );
}
