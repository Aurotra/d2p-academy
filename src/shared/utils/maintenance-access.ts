import {
  isDukoStudioPath,
  isFennecAcademyPath,
  isPrinterWorkshopPath,
  isWorkshopAppPath,
} from "@/shared/config/security-headers";
import { LEGAL_PATHS } from "@/shared/constants/company";
import { MAINTENANCE_LANDING_PATH, MAINTENANCE_PREVIEW_PATH } from "@/shared/constants/maintenance";

const AUTH_PATHS = new Set([
  "/login",
  "/register",
  "/student-login",
  "/instructor-login",
  "/sifremi-unuttum",
  "/sifre-yenile",
]);

const LEGAL_OPEN_PATHS = new Set<string>([
  LEGAL_PATHS.privacy,
  LEGAL_PATHS.privacyLegacy,
  LEGAL_PATHS.deliveryRefund,
  LEGAL_PATHS.distanceSales,
  LEGAL_PATHS.kvkk,
]);

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Paths that stay reachable while maintenance mode is on. */
export function isMaintenanceOpenPath(pathname: string): boolean {
  if (pathname === MAINTENANCE_LANDING_PATH || pathname === MAINTENANCE_PREVIEW_PATH) {
    return true;
  }

  if (pathname.startsWith("/api/") || pathname.startsWith("/auth/") || pathname.startsWith("/_next/")) {
    return true;
  }

  if (pathname === "/robots.txt" || pathname === "/sitemap.xml" || pathname === "/favicon.ico") {
    return true;
  }

  if (AUTH_PATHS.has(pathname) || LEGAL_OPEN_PATHS.has(pathname)) {
    return true;
  }

  if (
    matchesPrefix(pathname, "/dashboard") ||
    matchesPrefix(pathname, "/admin") ||
    matchesPrefix(pathname, "/instructor") ||
    matchesPrefix(pathname, "/student-dashboard")
  ) {
    return true;
  }

  if (
    isWorkshopAppPath(pathname) ||
    isDukoStudioPath(pathname) ||
    isPrinterWorkshopPath(pathname) ||
    isFennecAcademyPath(pathname)
  ) {
    return true;
  }

  if (pathname.startsWith("/etkinlikler/")) {
    return true;
  }

  if (pathname === "/odeme" || pathname.startsWith("/odeme/")) {
    return true;
  }

  if (
    pathname.startsWith("/magaza/odeme") ||
    pathname.endsWith("/satin-al") ||
    pathname.startsWith("/urunler/fennec-duko-kiti/odeme") ||
    pathname.startsWith("/urunler/fennec-duko-kiti/satin-al")
  ) {
    return true;
  }

  if (pathname === "/dogrula" || pathname.startsWith("/dogrula/")) {
    return true;
  }

  return false;
}

export function shouldRedirectToMaintenance(pathname: string): boolean {
  return !isMaintenanceOpenPath(pathname);
}

/** Public pages that should use the compact maintenance chrome for visitors. */
export function isMaintenancePublicChromePath(pathname: string): boolean {
  if (
    matchesPrefix(pathname, "/dashboard") ||
    matchesPrefix(pathname, "/admin") ||
    matchesPrefix(pathname, "/instructor") ||
    matchesPrefix(pathname, "/student-dashboard") ||
    isWorkshopAppPath(pathname) ||
    isFennecAcademyPath(pathname) ||
    pathname === "/projeksiyon" ||
    pathname.startsWith("/projeksiyon/")
  ) {
    return false;
  }

  return true;
}
