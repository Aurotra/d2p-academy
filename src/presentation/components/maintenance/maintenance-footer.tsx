import Link from "next/link";

import { WhatsAppSupportLink } from "@/presentation/components/layout/whatsapp-support-widget";
import { BRAND_SURFACE_FOOTER } from "@/shared/constants/brand-surfaces";
import { COMPANY, LEGAL_PATHS } from "@/shared/constants/company";
import { CONTACT } from "@/shared/constants/contact";

const legalLinks = [
  { href: LEGAL_PATHS.kvkk, label: "KVKK" },
  { href: LEGAL_PATHS.distanceSales, label: "Mesafeli Satış Sözleşmesi" },
  { href: LEGAL_PATHS.deliveryRefund, label: "İptal / İade Koşulları" },
  { href: LEGAL_PATHS.privacy, label: "Gizlilik Sözleşmesi" },
] as const;

export function MaintenanceFooter() {
  return (
    <footer className={`${BRAND_SURFACE_FOOTER} text-navy-900`}>
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            Destek:{" "}
            <a
              href={`tel:${CONTACT.phoneTel}`}
              className="font-semibold text-navy-950 underline-offset-2 hover:underline"
            >
              {CONTACT.phoneDisplay}
            </a>
            {" · "}
            <WhatsAppSupportLink className="font-semibold text-emerald-700 hover:underline" />
          </p>
          <p className="text-subtle">
            {COMPANY.brandName} · {COMPANY.legalName}
          </p>
        </div>
        <nav aria-label="Yasal bağlantılar" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {legalLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="font-semibold text-navy-900 underline-offset-2 hover:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
