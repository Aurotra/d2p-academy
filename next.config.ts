import type { NextConfig } from "next";

import { getSecurityHeaders, getStaticAssetCorsHeaders } from "./src/shared/config/security-headers";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  serverExternalPackages: ["@sparticuz/chromium-min", "puppeteer-core", "pdfjs-dist"],
  outputFileTracingIncludes: {
    "/api/v1/admin/certificates": ["./src/lib/certificates/**/*"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/sign/**",
      },
    ],
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  async headers() {
    return [
      {
        source: "/_next/static/:path*",
        headers: getStaticAssetCorsHeaders(),
      },
      {
        source: "/:path*",
        headers: getSecurityHeaders(),
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "d2p.com.tr" }],
        destination: "https://www.d2p.com.tr/:path*",
        permanent: true,
      },
      {
        source: "/duko-studyo",
        destination: "/duko-studyo/index.html",
        permanent: false,
      },
      {
        source: "/3d-yazici-atolyesi",
        destination: "/3d-yazici-atolyesi/index.html",
        permanent: false,
      },
      {
        source: "/kayit",
        destination: "/etkinlikler",
        permanent: true,
      },
      {
        source: "/gizlilik",
        destination: "/gizlilik-sozlesmesi",
        permanent: true,
      },
      {
        source: "/magaza/fennec-planespotter-masaustu-ucak-izleme-cihazi",
        destination: "/magaza/ath-planespotter-masaustu-ucak-izleme-cihazi",
        permanent: true,
      },
      {
        source: "/magaza/fennec-planespotter-masaustu-ucak-izleme-cihazi/satin-al",
        destination: "/magaza/ath-planespotter-masaustu-ucak-izleme-cihazi/satin-al",
        permanent: true,
      },
    ];
  },
};export default nextConfig;
