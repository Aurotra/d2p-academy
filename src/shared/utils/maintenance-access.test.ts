import { describe, expect, it } from "vitest";

import {
  isMaintenanceOpenPath,
  isMaintenancePublicChromePath,
  shouldRedirectToMaintenance,
} from "@/shared/utils/maintenance-access";

describe("isMaintenanceOpenPath", () => {
  it("keeps the maintenance landing and preview pages open", () => {
    expect(isMaintenanceOpenPath("/")).toBe(true);
    expect(isMaintenanceOpenPath("/bakim")).toBe(true);
  });

  it("keeps event registration, payment, auth and profile flows open", () => {
    expect(isMaintenanceOpenPath("/etkinlikler/3d-atolye")).toBe(true);
    expect(isMaintenanceOpenPath("/odeme/pay-1")).toBe(true);
    expect(isMaintenanceOpenPath("/odeme/basarili")).toBe(true);
    expect(isMaintenanceOpenPath("/odeme/basarisiz")).toBe(true);
    expect(isMaintenanceOpenPath("/magaza/ornek-urun/satin-al")).toBe(true);
    expect(isMaintenanceOpenPath("/magaza/odeme/order-1")).toBe(true);
    expect(isMaintenanceOpenPath("/urunler/fennec-duko-kiti/odeme/basarili")).toBe(true);
    expect(isMaintenanceOpenPath("/login")).toBe(true);
    expect(isMaintenanceOpenPath("/register")).toBe(true);
    expect(isMaintenanceOpenPath("/sifremi-unuttum")).toBe(true);
    expect(isMaintenanceOpenPath("/auth/callback")).toBe(true);
    expect(isMaintenanceOpenPath("/dashboard/children")).toBe(true);
    expect(isMaintenanceOpenPath("/dashboard/profile")).toBe(true);
    expect(isMaintenanceOpenPath("/student-dashboard")).toBe(true);
    expect(isMaintenanceOpenPath("/admin/ayarlar")).toBe(true);
  });

  it("never blocks payment webhooks, cron or other API endpoints", () => {
    expect(isMaintenanceOpenPath("/api/v1/payments/paytr/callback")).toBe(true);
    expect(isMaintenanceOpenPath("/api/v1/payments/iyzico/callback")).toBe(true);
    expect(isMaintenanceOpenPath("/api/v1/cron/stuck-card-payments")).toBe(true);
    expect(isMaintenanceOpenPath("/api/v1/enrollments")).toBe(true);
    expect(isMaintenanceOpenPath("/api/v1/coupons/validate")).toBe(true);
  });

  it("keeps legal pages open for payment compliance", () => {
    expect(isMaintenanceOpenPath("/kvkk")).toBe(true);
    expect(isMaintenanceOpenPath("/gizlilik-sozlesmesi")).toBe(true);
    expect(isMaintenanceOpenPath("/mesafeli-satis-sozlesmesi")).toBe(true);
    expect(isMaintenanceOpenPath("/teslimat-ve-iade-sartlari")).toBe(true);
  });

  it("redirects marketing and catalog pages", () => {
    expect(shouldRedirectToMaintenance("/hakkimizda")).toBe(true);
    expect(shouldRedirectToMaintenance("/etkinlikler")).toBe(true);
    expect(shouldRedirectToMaintenance("/galeri")).toBe(true);
    expect(shouldRedirectToMaintenance("/programlar")).toBe(true);
    expect(shouldRedirectToMaintenance("/magaza")).toBe(true);
    expect(shouldRedirectToMaintenance("/blog")).toBe(true);
    expect(shouldRedirectToMaintenance("/iletisim")).toBe(true);
    expect(shouldRedirectToMaintenance("/rehber")).toBe(true);
  });
});

describe("isMaintenancePublicChromePath", () => {
  it("uses compact chrome on public pages and keeps panel chrome", () => {
    expect(isMaintenancePublicChromePath("/")).toBe(true);
    expect(isMaintenancePublicChromePath("/login")).toBe(true);
    expect(isMaintenancePublicChromePath("/etkinlikler/ornek")).toBe(true);
    expect(isMaintenancePublicChromePath("/dashboard")).toBe(false);
    expect(isMaintenancePublicChromePath("/admin")).toBe(false);
    expect(isMaintenancePublicChromePath("/student-dashboard")).toBe(false);
  });
});
