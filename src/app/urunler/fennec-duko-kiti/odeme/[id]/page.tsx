import Link from "next/link";
import { notFound } from "next/navigation";

import { formatTryCentsDisplay } from "@/core/domain/payment";
import {
  mapFennecKitOrderRow,
  type FennecKitOrderRow,
} from "@/infrastructure/fennec/map-fennec-order";
import { rotateFennecPaytrCheckout } from "@/infrastructure/fennec/start-fennec-checkout";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { PaytrCheckoutFrame } from "@/presentation/components/payments/paytr-checkout-frame";
import {
  FENNEC_KIT_VARIANTS,
  FENNEC_PRODUCT_PATH,
} from "@/shared/constants/fennec-academy";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fresh?: string }>;
}

export default async function FennecPaymentPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;

  let serviceClient;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    notFound();
  }

  const { data } = await serviceClient
    .from("fennec_kit_orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const order = mapFennecKitOrderRow(data as FennecKitOrderRow);
  const variantLabel = FENNEC_KIT_VARIANTS[order.kitVariant].label;
  const checkoutHref = `${FENNEC_PRODUCT_PATH}/satin-al`;

  if (order.paymentStatus === "paid" && order.accessGranted) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="text-2xl font-black text-navy-950">Ödeme alındı</h1>
          <p className="mt-2 text-sm text-muted">
            Siparişiniz ({order.orderNumber}) ödendi. Akademi erişimi açıldı.
          </p>
          <Link
            href="/akademi/fennec-duko-atolyesi"
            className="mt-6 inline-flex font-semibold text-document-primary hover:underline"
          >
            Akademiye git
          </Link>
        </div>
      </PublicPageShell>
    );
  }

  if (order.paymentStatus === "admin_review") {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="text-2xl font-black text-navy-950">Ödeme incelemede</h1>
          <p className="mt-2 text-sm text-muted">
            Ödeme kaydı admin incelemesine alındı. Erişim henüz açılmadı; destek ekibi sizinle
            iletişime geçecek.
          </p>
          <Link
            href={FENNEC_PRODUCT_PATH}
            className="mt-6 inline-flex font-semibold text-document-primary hover:underline"
          >
            Ürün sayfasına dön
          </Link>
        </div>
      </PublicPageShell>
    );
  }

  if (order.paymentStatus !== "pending" && order.paymentStatus !== "failed") {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="text-2xl font-black text-navy-950">Ödeme kullanılamıyor</h1>
          <p className="mt-2 text-sm text-muted">Bu sipariş için kart ödemesi açılamaz.</p>
          <Link
            href={checkoutHref}
            className="mt-6 inline-flex font-semibold text-document-primary hover:underline"
          >
            Yeni sipariş başlat
          </Link>
        </div>
      </PublicPageShell>
    );
  }

  let iframeUrl =
    order.providerRaw && typeof order.providerRaw.iframeUrl === "string"
      ? order.providerRaw.iframeUrl
      : null;

  const createdAt = new Date(order.updatedAt || order.createdAt).getTime();
  const shouldRotate = query.fresh === "1" || Date.now() - createdAt > 2 * 60 * 1000 || !iframeUrl;

  if (shouldRotate) {
    try {
      const rotated = await rotateFennecPaytrCheckout({
        serviceClient,
        orderId: order.id,
        buyerIp: "85.34.78.112",
      });
      iframeUrl = rotated.iframeUrl;
    } catch (error) {
      console.error("[fennec odeme rotate]", error);
    }
  }

  if (!iframeUrl) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="text-2xl font-black text-navy-950">Ödeme formu açılamadı</h1>
          <p className="mt-2 text-sm text-muted">Lütfen siparişi yeniden başlatın.</p>
          <Link
            href={checkoutHref}
            className="mt-6 inline-flex font-semibold text-document-primary hover:underline"
          >
            Tekrar dene
          </Link>
        </div>
      </PublicPageShell>
    );
  }

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-black text-navy-950">Güvenli ödeme</h1>
        <p className="mt-2 text-sm text-muted">
          Fennec Duko Kiti — {variantLabel} · {formatTryCentsDisplay(order.amountTryCents)} ·
          Sipariş {order.orderNumber}
        </p>
        <PaytrCheckoutFrame iframeUrl={iframeUrl} enrollHref={checkoutHref} />
      </div>
    </PublicPageShell>
  );
}
