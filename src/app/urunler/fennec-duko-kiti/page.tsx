import type { Metadata } from "next";
import Link from "next/link";

import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import {
  FENNEC_KIT_VARIANTS,
  FENNEC_PRODUCT,
  FENNEC_PRODUCT_PATH,
} from "@/shared/constants/fennec-academy";
import { absoluteUrl, publicPageMetadata } from "@/shared/seo/metadata";
import { formatTryCentsDisplay } from "@/core/domain/payment";

export const metadata: Metadata = publicPageMetadata({
  title: `${FENNEC_PRODUCT.title} — ${FENNEC_PRODUCT.subtitle} | D2P Academy`,
  socialTitle: `${FENNEC_PRODUCT.title} — ${FENNEC_PRODUCT.subtitle}`,
  description: FENNEC_PRODUCT.description,
  path: FENNEC_PRODUCT_PATH,
  keywords: [
    "Fennec Duko",
    "STEM kiti",
    "hibrit atölye",
    "D2P Academy",
    "FNK sertifika",
  ],
  absoluteTitle: true,
});

export default function FennecProductPage() {
  const standardPrice = formatTryCentsDisplay(FENNEC_KIT_VARIANTS.standard.amountTryCents);
  const proPrice = formatTryCentsDisplay(FENNEC_KIT_VARIANTS.pro_3d_pen.amountTryCents);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${FENNEC_PRODUCT.title} — ${FENNEC_PRODUCT.subtitle}`,
    description: FENNEC_PRODUCT.description,
    brand: { "@type": "Brand", name: "D2P Academy" },
    offers: [
      {
        "@type": "Offer",
        name: FENNEC_KIT_VARIANTS.standard.label,
        url: absoluteUrl(`${FENNEC_PRODUCT_PATH}/satin-al`),
        priceCurrency: "TRY",
        price: (FENNEC_KIT_VARIANTS.standard.amountTryCents / 100).toFixed(2),
        availability: "https://schema.org/InStock",
      },
      {
        "@type": "Offer",
        name: FENNEC_KIT_VARIANTS.pro_3d_pen.label,
        url: absoluteUrl(`${FENNEC_PRODUCT_PATH}/satin-al`),
        priceCurrency: "TRY",
        price: (FENNEC_KIT_VARIANTS.pro_3d_pen.amountTryCents / 100).toFixed(2),
        availability: "https://schema.org/InStock",
      },
    ],
  };

  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(14,116,144,0.14),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(234,88,12,0.12),transparent_40%),linear-gradient(180deg,#f8fafc_0%,#ffffff_55%)]"
        />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-20">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-secondary">
              D2P Academy
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-navy-950 sm:text-5xl">
              {FENNEC_PRODUCT.title}
            </h1>
            <p className="mt-2 text-lg font-semibold text-document-primary">
              {FENNEC_PRODUCT.subtitle}
            </p>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted">
              {FENNEC_PRODUCT.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`${FENNEC_PRODUCT_PATH}/satin-al`}
                className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3.5 text-sm font-bold text-white transition hover:brightness-105"
              >
                Satın al
              </Link>
              <Link
                href="/magaza"
                className="inline-flex items-center justify-center rounded-full border border-border-surface bg-white px-6 py-3.5 text-sm font-semibold text-navy-950"
              >
                Mağazaya dön
              </Link>
            </div>
          </div>

          <aside className="rounded-[1.75rem] border border-border-surface bg-white/90 p-6 shadow-sm backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
              Kit seçenekleri
            </p>
            <ul className="mt-4 space-y-3">
              <li className="flex items-baseline justify-between gap-3 border-b border-border-surface pb-3">
                <span className="font-semibold text-navy-950">
                  {FENNEC_KIT_VARIANTS.standard.label}
                </span>
                <span className="text-lg font-black text-navy-950">{standardPrice}</span>
              </li>
              <li className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-navy-950">
                  {FENNEC_KIT_VARIANTS.pro_3d_pen.label}
                </span>
                <span className="text-lg font-black text-navy-950">{proPrice}</span>
              </li>
            </ul>
            <ul className="mt-6 space-y-2">
              {FENNEC_PRODUCT.highlights.map((item) => (
                <li key={item} className="text-sm leading-6 text-muted">
                  • {item}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </PublicPageShell>
  );
}
