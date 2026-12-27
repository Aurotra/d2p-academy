type Header = { key: string; value: string };

const ALLOWED_CORS_ORIGINS = ["https://www.d2p.com.tr", "https://d2p.com.tr"] as const;

function getSupabaseCspOrigins(): { https: string; wss: string } {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) {
    return { https: "https://*.supabase.co", wss: "wss://*.supabase.co" };
  }

  try {
    const host = new URL(raw).host;
    return { https: `https://${host}`, wss: `wss://${host}` };
  } catch {
    return { https: "https://*.supabase.co", wss: "wss://*.supabase.co" };
  }
}

function shouldSendHsts(): boolean {
  if (process.env.VERCEL_ENV) {
    return process.env.VERCEL_ENV === "production";
  }

  return process.env.NODE_ENV === "production";
}

/** PayTR iframe then navigates to the issuing bank ACS for 3-D Secure. */
export function isCardCheckoutPath(pathname: string): boolean {
  return pathname === "/odeme" || pathname.startsWith("/odeme/");
}

/** Members-only D2P Tasarım static app (ES modules + inline boot script). */
export function isTasarimAppPath(pathname: string): boolean {
  return pathname === "/tasarim" || pathname.startsWith("/tasarim/");
}

/** Members-only Şekil Dedektifi static app (classic Three.js + inline script). */
export function isSekilDedektifiAppPath(pathname: string): boolean {
  return pathname === "/sekil-dedektifi" || pathname.startsWith("/sekil-dedektifi/");
}

/** Members-only Duko Stüdyo static app (inline scripts, Web Serial, srcdoc panels). */
export function isDukoStudioPath(pathname: string): boolean {
  return pathname === "/duko-studyo" || pathname.startsWith("/duko-studyo/");
}

/** Members-only 3D printer workshop for students who completed the course. */
export function isPrinterWorkshopPath(pathname: string): boolean {
  return pathname === "/3d-yazici-atolyesi" || pathname.startsWith("/3d-yazici-atolyesi/");
}

/** Static workshop HTML apps that need relaxed script-src (no React nonces). */
export function isWorkshopAppPath(pathname: string): boolean {
  return (
    isTasarimAppPath(pathname) ||
    isSekilDedektifiAppPath(pathname) ||
    isDukoStudioPath(pathname) ||
    isPrinterWorkshopPath(pathname)
  );
}

/** Fennec hybrid academy — YouTube nocookie embeds for week lessons. */
export function isFennecAcademyPath(pathname: string): boolean {
  return pathname === "/akademi" || pathname.startsWith("/akademi/");
}

/**
 * Instructor app may client-navigate into the PPTX player without a full reload,
 * so Office Online must be allowed on the whole /instructor shell CSP — not only
 * /instructor/presentations/* document responses.
 */
export function isInstructorAppShellPath(pathname: string): boolean {
  return pathname === "/instructor" || pathname.startsWith("/instructor/");
}

/** CSP with per-request nonce — set from middleware, not next.config. */
export function buildContentSecurityPolicy(
  nonce: string,
  options?: { pathname?: string },
): string {
  const supabase = getSupabaseCspOrigins();
  const isProd = process.env.NODE_ENV === "production";
  const pathname = options?.pathname ?? "";
  const allowBankAcsFrames = isCardCheckoutPath(pathname);
  const isWorkshop = isWorkshopAppPath(pathname);
  const allowOfficeFrames = isInstructorAppShellPath(pathname);
  const allowYoutubeFrames = isFennecAcademyPath(pathname);

  // Static workshop HTML uses inline scripts / modules without React nonces.
  const scriptSrc = isWorkshop
    ? ["'self'", "'unsafe-inline'", ...(isProd ? [] : ["'unsafe-eval'"])]
    : [
        "'self'",
        `'nonce-${nonce}'`,
        "'strict-dynamic'",
        ...(isProd ? [] : ["'unsafe-eval'"]),
      ];

  // 3-D Secure ACS hosts are per-bank and cannot be allowlisted. Relax frames
  // only on /odeme so SMS/OTP challenge pages can load inside the PayTR iframe.
  // Instructor PPTX player embeds Microsoft Office Online.
  const baseFrames =
    "frame-src 'self' https://www.paytr.com https://*.paytr.com https://www.google.com https://maps.google.com https://www.google.com.tr";
  const frameSrc = allowBankAcsFrames
    ? "frame-src 'self' https:"
    : allowOfficeFrames
      ? `${baseFrames} https://view.officeapps.live.com https://*.officeapps.live.com https://*.office.com`
      : allowYoutubeFrames
        ? `${baseFrames} https://www.youtube-nocookie.com https://www.youtube.com`
        : isDukoStudioPath(pathname)
          ? `${baseFrames} blob:`
          : baseFrames;
  const formAction = allowBankAcsFrames ? "form-action 'self' https:" : "form-action 'self'";

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}${isWorkshop ? "" : " https://www.paytr.com"}`,
    "style-src 'self'",
    "style-src-elem 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase.https} https://www.paytr.com https://*.paytr.com`,
    "font-src 'self' data:",
    `connect-src 'self' ${supabase.https} ${supabase.wss} https://www.paytr.com`,
    `worker-src 'self' blob:`,
    frameSrc,
    "object-src 'none'",
    "base-uri 'self'",
    formAction,
    "frame-ancestors 'self'",
  ];

  if (isProd) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

/** Static security headers (CSP is injected per request in middleware). */
export function getSecurityHeaders(): Header[] {
  const headers: Header[] = [
    { key: "X-DNS-Prefetch-Control", value: "on" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    },
  ];

  if (shouldSendHsts()) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }

  return headers;
}

/** Restrict cross-origin access to Next static assets. */
export function getStaticAssetCorsHeaders(): Header[] {
  return [
    { key: "Access-Control-Allow-Origin", value: ALLOWED_CORS_ORIGINS[0] },
    { key: "Vary", value: "Origin" },
  ];
}

export function applyContentSecurityPolicy(
  response: Response,
  nonce: string,
  pathname?: string,
): void {
  response.headers.set(
    "Content-Security-Policy",
    buildContentSecurityPolicy(nonce, { pathname }),
  );
}
