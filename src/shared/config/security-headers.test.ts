import { describe, expect, it } from "vitest";

import {
  buildContentSecurityPolicy,
  isCardCheckoutPath,
  isFennecAcademyPath,
  isDukoStudioPath,
  isPrinterWorkshopPath,
  isSekilDedektifiAppPath,
  isTasarimAppPath,
  isWorkshopAppPath,
} from "@/shared/config/security-headers";

describe("isCardCheckoutPath", () => {
  it("matches PayTR embed and result pages", () => {
    expect(isCardCheckoutPath("/odeme")).toBe(true);
    expect(isCardCheckoutPath("/odeme/9ae5f644-504c-4a6c-8a89-763155dcc462")).toBe(true);
    expect(isCardCheckoutPath("/odeme/basarili")).toBe(true);
    expect(isCardCheckoutPath("/dashboard")).toBe(false);
  });
});

describe("isTasarimAppPath", () => {
  it("matches the design tool paths", () => {
    expect(isTasarimAppPath("/tasarim")).toBe(true);
    expect(isTasarimAppPath("/tasarim/")).toBe(true);
    expect(isTasarimAppPath("/tasarim/vendor/three/three.module.js")).toBe(true);
    expect(isTasarimAppPath("/dashboard")).toBe(false);
  });
});

describe("isSekilDedektifiAppPath", () => {
  it("matches the shape detective paths", () => {
    expect(isSekilDedektifiAppPath("/sekil-dedektifi")).toBe(true);
    expect(isSekilDedektifiAppPath("/sekil-dedektifi/")).toBe(true);
    expect(isSekilDedektifiAppPath("/sekil-dedektifi/vendor/three.min.js")).toBe(true);
    expect(isSekilDedektifiAppPath("/tasarim")).toBe(false);
  });
});

describe("isDukoStudioPath", () => {
  it("matches the Duko Studio paths", () => {
    expect(isDukoStudioPath("/duko-studyo")).toBe(true);
    expect(isDukoStudioPath("/duko-studyo/index.html")).toBe(true);
    expect(isDukoStudioPath("/dashboard")).toBe(false);
  });
});

describe("isPrinterWorkshopPath", () => {
  it("matches the 3D printer workshop paths", () => {
    expect(isPrinterWorkshopPath("/3d-yazici-atolyesi")).toBe(true);
    expect(isPrinterWorkshopPath("/3d-yazici-atolyesi/index.html")).toBe(true);
    expect(isPrinterWorkshopPath("/dashboard")).toBe(false);
  });
});

describe("isWorkshopAppPath", () => {
  it("covers both static workshop apps", () => {
    expect(isWorkshopAppPath("/tasarim")).toBe(true);
    expect(isWorkshopAppPath("/sekil-dedektifi/")).toBe(true);
    expect(isWorkshopAppPath("/duko-studyo/index.html")).toBe(true);
    expect(isWorkshopAppPath("/3d-yazici-atolyesi/index.html")).toBe(true);
    expect(isWorkshopAppPath("/dashboard")).toBe(false);
  });
});

describe("isFennecAcademyPath", () => {
  it("matches akademi routes", () => {
    expect(isFennecAcademyPath("/akademi")).toBe(true);
    expect(isFennecAcademyPath("/akademi/fennec-duko-atolyesi")).toBe(true);
    expect(isFennecAcademyPath("/urunler/fennec-duko-kiti")).toBe(false);
  });
});

describe("buildContentSecurityPolicy", () => {
  it("allows any HTTPS frame on checkout so bank 3-D Secure can load", () => {
    const csp = buildContentSecurityPolicy("testnonce", {
      pathname: "/odeme/9ae5f644-504c-4a6c-8a89-763155dcc462",
    });

    expect(csp).toMatch(/frame-src 'self' https:(?:;|$)/);
    expect(csp).toMatch(/form-action 'self' https:(?:;|$)/);
  });

  it("keeps a tight frame-src off checkout", () => {
    const csp = buildContentSecurityPolicy("testnonce", { pathname: "/etkinlikler" });

    expect(csp).toContain(
      "frame-src 'self' https://www.paytr.com https://*.paytr.com https://www.google.com",
    );
    expect(csp).toContain("https://www.paytr.com https://*.paytr.com");
    expect(csp).toMatch(/form-action 'self'(?:;|$)/);
    expect(csp).not.toMatch(/frame-src 'self' https:(?:;|$)/);
    expect(csp).not.toMatch(/form-action 'self' https:(?:;|$)/);
  });

  it("relaxes script-src for D2P Tasarım static modules", () => {
    const csp = buildContentSecurityPolicy("testnonce", { pathname: "/tasarim/" });

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'strict-dynamic'");
    expect(csp).not.toContain("nonce-testnonce");
  });

  it("relaxes script-src for the 3D printer workshop", () => {
    const csp = buildContentSecurityPolicy("testnonce", {
      pathname: "/3d-yazici-atolyesi/index.html",
    });

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'strict-dynamic'");
  });

  it("relaxes script-src for Duko Studio and allows blob frames", () => {
    const csp = buildContentSecurityPolicy("testnonce", {
      pathname: "/duko-studyo/index.html",
    });

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("blob:");
    expect(csp).not.toContain("'strict-dynamic'");
  });

  it("relaxes script-src for Şekil Dedektifi static app", () => {
    const csp = buildContentSecurityPolicy("testnonce", {
      pathname: "/sekil-dedektifi/",
    });

    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'strict-dynamic'");
    expect(csp).not.toContain("nonce-testnonce");
  });

  it("allows YouTube nocookie embeds on Fennec academy paths", () => {
    const csp = buildContentSecurityPolicy("testnonce", {
      pathname: "/akademi/fennec-duko-atolyesi",
    });

    expect(csp).toContain("https://www.youtube-nocookie.com");
    expect(csp).toContain("https://www.youtube.com");
  });
});
