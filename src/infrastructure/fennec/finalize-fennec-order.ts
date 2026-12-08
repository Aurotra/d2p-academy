import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { evaluatePaytrAmountMatch } from "@/infrastructure/payments/paytr-amount-check";
import {
  mapFennecKitOrderRow,
  type FennecKitOrderRow,
} from "@/infrastructure/fennec/map-fennec-order";

function previousRaw(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function markFennecOrderAdminReview(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  raw: Record<string, unknown>;
  reason: string;
}): Promise<void> {
  const { data } = await params.serviceClient
    .from("fennec_kit_orders")
    .select("id, payment_status, provider_raw, access_granted")
    .eq("id", params.orderId)
    .maybeSingle();

  if (!data) {
    return;
  }

  if (data.payment_status === "paid" && data.access_granted) {
    return;
  }

  await params.serviceClient
    .from("fennec_kit_orders")
    .update({
      payment_status: "admin_review",
      access_granted: false,
      admin_note: `PayTR tutar uyuşmazlığı: ${params.reason}`,
      provider_raw: {
        ...previousRaw(data.provider_raw),
        callback: params.raw,
        amountCheck: { ok: false, reason: params.reason },
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.orderId)
    .in("payment_status", ["pending", "failed", "admin_review"]);
}

export async function finalizeFennecOrderPaid(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  providerPaymentId: string | null;
  raw: Record<string, unknown>;
  paymentAmountRaw?: string | null;
  totalAmountRaw?: string | null;
}): Promise<{ orderId: string; alreadyPaid: boolean; adminReview: boolean }> {
  const { data, error } = await params.serviceClient
    .from("fennec_kit_orders")
    .select("*")
    .eq("id", params.orderId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Sipariş bulunamadı.");
  }

  const order = mapFennecKitOrderRow(data as FennecKitOrderRow);

  if (order.paymentStatus === "paid" && order.accessGranted) {
    return { orderId: order.id, alreadyPaid: true, adminReview: false };
  }

  if (order.paymentStatus === "refunded" || order.paymentStatus === "cancelled") {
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
    await markFennecOrderAdminReview({
      serviceClient: params.serviceClient,
      orderId: order.id,
      raw: params.raw,
      reason: amountCheck.reason,
    });
    return { orderId: order.id, alreadyPaid: false, adminReview: true };
  }

  const now = new Date().toISOString();
  const { data: updated, error: updateError } = await params.serviceClient
    .from("fennec_kit_orders")
    .update({
      payment_status: "paid",
      access_granted: true,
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
    .in("payment_status", ["pending", "failed", "admin_review"])
    .select("id")
    .maybeSingle();

  if (updateError) {
    throw new Error(updateError.message || "Sipariş güncellenemedi.");
  }

  if (!updated) {
    return { orderId: order.id, alreadyPaid: true, adminReview: false };
  }

  const { error: enrollError } = await params.serviceClient.rpc(
    "ensure_fennec_kit_enrollment",
    { p_order_id: order.id },
  );

  if (enrollError) {
    console.error("[finalize fennec order] ensure enrollment", enrollError.message);
    throw new Error(enrollError.message || "Akademi kaydı açılamadı.");
  }

  return { orderId: order.id, alreadyPaid: false, adminReview: false };
}

export async function markFennecOrderFailed(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  raw: Record<string, unknown>;
}): Promise<void> {
  const { data } = await params.serviceClient
    .from("fennec_kit_orders")
    .select("id, payment_status, provider_raw")
    .eq("id", params.orderId)
    .maybeSingle();

  if (!data || (data.payment_status !== "pending" && data.payment_status !== "failed")) {
    return;
  }

  await params.serviceClient
    .from("fennec_kit_orders")
    .update({
      payment_status: "failed",
      access_granted: false,
      provider_raw: {
        ...previousRaw(data.provider_raw),
        callback: params.raw,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.orderId)
    .in("payment_status", ["pending", "failed"]);
}
