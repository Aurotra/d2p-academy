import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { notifyAdminOfStoreOrder } from "@/infrastructure/email/notify-admin-store-order";
import { notifyCustomerOfStoreOrder } from "@/infrastructure/email/notify-customer-store-order";
import { evaluatePaytrAmountMatch } from "@/infrastructure/payments/paytr-amount-check";
import { grantKitActivationEntitlement } from "@/infrastructure/store/grant-kit-activation-entitlement";
import { mapStoreOrderRow, type StoreOrderRow } from "@/infrastructure/store/map-store-order";

function previousRaw(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function markStoreOrderAdminReview(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  raw: Record<string, unknown>;
  reason: string;
}): Promise<void> {
  const { data } = await params.serviceClient
    .from("store_orders")
    .select("id, status, provider_raw")
    .eq("id", params.orderId)
    .maybeSingle();

  if (!data) {
    return;
  }

  if (
    data.status === "paid" ||
    data.status === "processing" ||
    data.status === "shipped" ||
    data.status === "completed"
  ) {
    return;
  }

  await params.serviceClient
    .from("store_orders")
    .update({
      status: "admin_review",
      admin_note: `PayTR tutar uyuşmazlığı: ${params.reason}`,
      provider_raw: {
        ...previousRaw(data.provider_raw),
        callback: params.raw,
        amountCheck: { ok: false, reason: params.reason },
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.orderId)
    .in("status", ["pending_payment", "failed", "admin_review"]);
}

export async function finalizeStoreOrderPaid(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  providerPaymentId: string | null;
  raw: Record<string, unknown>;
  paymentAmountRaw?: string | null;
  totalAmountRaw?: string | null;
}): Promise<{ orderId: string; alreadyPaid: boolean; adminReview: boolean }> {
  const { data, error } = await params.serviceClient
    .from("store_orders")
    .select("*")
    .eq("id", params.orderId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Sipariş bulunamadı.");
  }

  const order = mapStoreOrderRow(data as StoreOrderRow);

  if (order.status === "paid" || order.status === "processing" || order.status === "shipped" || order.status === "completed") {
    return { orderId: order.id, alreadyPaid: true, adminReview: false };
  }

  if (order.status === "cancelled" || order.status === "refunded") {
    throw new Error("İptal/iade edilmiş sipariş ödenemez.");
  }

  const amountCheck = evaluatePaytrAmountMatch({
    paymentAmountRaw:
      params.paymentAmountRaw ??
      (typeof params.raw.payment_amount === "string" ? params.raw.payment_amount : null),
    totalAmountRaw:
      params.totalAmountRaw ??
      (typeof params.raw.total_amount === "string" ? params.raw.total_amount : null),
    orderAmountTryCents: order.amountTryCents,
  });

  if (!amountCheck.ok) {
    await markStoreOrderAdminReview({
      serviceClient: params.serviceClient,
      orderId: order.id,
      raw: params.raw,
      reason: amountCheck.reason,
    });
    return { orderId: order.id, alreadyPaid: false, adminReview: true };
  }

  const now = new Date().toISOString();
  const { data: updated, error: updateError } = await params.serviceClient
    .from("store_orders")
    .update({
      status: "paid",
      paid_at: now,
      provider_payment_id: params.providerPaymentId,
      provider_raw: {
        ...previousRaw(order.providerRaw),
        callback: params.raw,
        amountCheck: { ok: true },
      },
      updated_at: now,
    })
    .eq("id", order.id)
    .in("status", ["pending_payment", "failed", "admin_review"])
    .select("id")
    .maybeSingle();

  if (updateError) {
    throw new Error(updateError.message || "Sipariş güncellenemedi.");
  }

  if (!updated) {
    // Race: another callback already marked paid.
    return { orderId: order.id, alreadyPaid: true, adminReview: false };
  }

  try {
    await grantKitActivationEntitlement({
      serviceClient: params.serviceClient,
      profileId: order.customerUserId,
      productSlug: order.productSlug,
      storeOrderId: order.id,
      quantity: order.quantity,
    });
  } catch (grantError) {
    console.error("[finalize store order] kit entitlement", grantError);
  }

  await notifyAdminOfStoreOrder(params.serviceClient, order.id);
  await notifyCustomerOfStoreOrder(params.serviceClient, order.id);
  return { orderId: order.id, alreadyPaid: false, adminReview: false };
}

export async function markStoreOrderFailed(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  raw: Record<string, unknown>;
}): Promise<void> {
  const { data } = await params.serviceClient
    .from("store_orders")
    .select("id, status, provider_raw")
    .eq("id", params.orderId)
    .maybeSingle();

  if (!data || (data.status !== "pending_payment" && data.status !== "failed")) {
    return;
  }

  await params.serviceClient
    .from("store_orders")
    .update({
      status: "failed",
      provider_raw: {
        ...previousRaw(data.provider_raw),
        callback: params.raw,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.orderId)
    .in("status", ["pending_payment", "failed"]);
}
