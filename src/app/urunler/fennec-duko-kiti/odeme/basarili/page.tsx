import Link from "next/link";

import { formatTryCentsDisplay } from "@/core/domain/payment";
import {
  mapFennecKitOrderRow,
  type FennecKitOrderRow,
} from "@/infrastructure/fennec/map-fennec-order";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { FENNEC_PRODUCT_PATH } from "@/shared/constants/fennec-academy";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ orderId?: string }>;
}

export default async function FennecPaymentSuccessPage({ searchParams }: PageProps) {
  const { orderId } = await searchParams;
  let orderNumber = "";
  let amountLabel = "";
  let paymentStatus = "";
  let accessGranted = false;

  if (orderId) {
    try {
      const client = createServiceRoleClient();
      const { data } = await client
        .from("fennec_kit_orders")
        .select("*")
        .eq("id", orderId)
        .maybeSingle();
      if (data) {
        const order = mapFennecKitOrderRow(data as FennecKitOrderRow);
        orderNumber = order.orderNumber;
        amountLabel = formatTryCentsDisplay(order.amountTryCents);
        paymentStatus = order.paymentStatus;
        accessGranted = order.accessGranted;
      }
    } catch {
      // Ignore lookup failures on success page.
    }
  }

  const isAdminReview = paymentStatus === "admin_review";
  const isPaid = paymentStatus === "paid" && accessGranted;

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
          {isAdminReview ? "İnceleme" : "Ödeme"}
        </p>
        <h1 className="mt-2 text-3xl font-black text-navy-950">
          {isAdminReview
            ? "Ödeme incelemede"
            : isPaid
              ? "Siparişiniz alındı"
              : "Ödeme işleniyor"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {isAdminReview
            ? "Tutar doğrulaması admin incelemesi gerektiriyor. Akademi erişimi henüz açılmadı."
            : isPaid
              ? "Fennec Duko kiti ödemeniz kayda geçti. Kargo hazırlığına alındı ve akademi erişimi açıldı."
              : "PayTR bildirimi birkaç saniye sürebilir. Sayfayı yenileyerek durumu kontrol edebilirsiniz."}
        </p>
        {orderNumber ? (
          <p className="mt-4 text-sm font-semibold text-navy-950">
            Sipariş no: {orderNumber}
            {amountLabel ? ` · ${amountLabel}` : ""}
          </p>
        ) : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {isPaid ? (
            <Link
              href="/akademi/fennec-duko-atolyesi"
              className="inline-flex items-center justify-center rounded-full bg-document-primary px-6 py-3 text-sm font-bold text-white"
            >
              Akademiye git
            </Link>
          ) : null}
          <Link
            href={FENNEC_PRODUCT_PATH}
            className="inline-flex items-center justify-center rounded-full border border-border-surface bg-white px-6 py-3 text-sm font-semibold text-navy-950"
          >
            Ürün sayfası
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
