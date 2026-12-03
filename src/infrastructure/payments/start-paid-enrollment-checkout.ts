import type { SupabaseClient } from "@supabase/supabase-js";

import { notifyAdminOfParentEnrollment } from "@/infrastructure/email/notify-admin-parent-enrollment";
import { resolvePaidCheckoutReserveAction } from "@/infrastructure/enrollments/paid-reenrollment";
import {
  CapacityFullError,
  tryReserveCapacityAndEnroll,
  type ReserveEnrollmentResult,
} from "@/infrastructure/enrollments/try-reserve-capacity-and-enroll";
import {
  cancelStalePendingPaymentLocked,
  finalizeIyzicoPaymentLocked,
} from "@/infrastructure/payments/finalize-iyzico-payment-locked";
import { isCardCheckoutConfigured, resolveCardCheckoutProvider } from "@/infrastructure/payments/card-checkout-provider";
import {
  buildPaymentCallbackUrl,
  initializeIyzicoCheckout,
} from "@/infrastructure/payments/iyzico-client";
import { initializePaytrCheckout } from "@/infrastructure/payments/paytr-client";
import { merchantOidFromPaymentId } from "@/infrastructure/payments/paytr-hash";
import { paytrEmbedUrl } from "@/infrastructure/payments/paytr-session";
import { recordCouponRedemptionForPayment } from "@/infrastructure/coupons/record-coupon-redemption";
import { getClientIp } from "@/lib/utils/request-ip";

const PENDING_PAYMENT_TTL_MS = 45 * 60 * 1000;

export interface PaidEnrollmentCheckoutResult {
  enrollmentId: string;
  paymentId: string;
  paymentPageUrl: string;
  requiresPayment: true;
  eventTitle: string;
  amountTryCents: number;
  originalAmountTryCents?: number;
  discountTryCents?: number;
  couponCode?: string | null;
}

export interface CheckoutCouponSnapshot {
  couponId: string;
  code: string;
  originalAmountTryCents: number;
  discountTryCents: number;
}

interface StartPaidEnrollmentInput {
  serviceClient: SupabaseClient;
  request: Request;
  studentId: string;
  studentName: string;
  eventId: string;
  eventTitle: string;
  /** Charged amount (after coupon). Must be > 0 for card gateway. */
  priceTryCents: number;
  coupon?: CheckoutCouponSnapshot | null;
  payerUserId: string;
  payerFullName: string;
  payerEmail: string;
  payerPhone?: string | null;
  payerCity?: string | null;
  /** 11-digit T.C. kimlik, already validated. Stored for invoicing. */
  payerNationalId: string;
}

async function enrollmentHasPaidPayment(
  serviceClient: SupabaseClient,
  enrollmentId: string,
): Promise<boolean> {
  const { data } = await serviceClient
    .from("payments")
    .select("id")
    .eq("enrollment_id", enrollmentId)
    .eq("status", "paid")
    .limit(1)
    .maybeSingle();

  return Boolean(data?.id);
}

/**
 * Hard-deleted seats insert as pending_payment. Soft-cancelled seats revive.
 * Leftover unpaid registered rows (former free enrollments) are converted so
 * checkout is not skipped with ALREADY_ENROLLED.
 */
async function ensurePendingPaymentSeat(
  serviceClient: SupabaseClient,
  reserved: ReserveEnrollmentResult,
): Promise<ReserveEnrollmentResult> {
  const preliminary = resolvePaidCheckoutReserveAction({
    alreadyEnrolled: reserved.alreadyEnrolled,
    status: reserved.status,
    hasPaidPayment: false,
  });

  if (preliminary === "proceed") {
    return reserved;
  }

  const hasPaidPayment = await enrollmentHasPaidPayment(
    serviceClient,
    reserved.enrollmentId,
  );
  const action = resolvePaidCheckoutReserveAction({
    alreadyEnrolled: reserved.alreadyEnrolled,
    status: reserved.status,
    hasPaidPayment,
  });

  if (action === "already_enrolled") {
    throw new Error("ALREADY_ENROLLED");
  }

  if (action === "convert_unpaid_to_pending") {
    const { error } = await serviceClient
      .from("enrollments")
      .update({
        status: "pending_payment",
        completed_at: null,
      })
      .eq("id", reserved.enrollmentId);

    if (error) {
      throw new Error(error.message);
    }

    return {
      ...reserved,
      alreadyEnrolled: false,
      revived: true,
      status: "pending_payment",
    };
  }

  return reserved;
}

function splitName(fullName: string): { name: string; surname: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { name: "Veli", surname: "Kullanici" };
  if (parts.length === 1) return { name: parts[0]!, surname: parts[0]! };
  return { name: parts.slice(0, -1).join(" "), surname: parts[parts.length - 1]! };
}

/**
 * Creates/reuses pending_payment enrollment + payments row, then starts card checkout.
 * Capacity reserve is atomic (RPC). Stale pending cancel uses row locks.
 */
export async function startPaidEnrollmentCheckout(
  input: StartPaidEnrollmentInput,
): Promise<PaidEnrollmentCheckoutResult> {
  if (!isCardCheckoutConfigured()) {
    throw new Error(
      "Bu etkinlik ücretli ancak ödeme sistemi henüz yapılandırılmadı. Lütfen daha sonra tekrar deneyin.",
    );
  }

  const provider = resolveCardCheckoutProvider();

  if (input.priceTryCents <= 0) {
    throw new Error("Etkinlik ücreti geçersiz.");
  }

  const { serviceClient } = input;

  const cutoff = new Date(Date.now() - PENDING_PAYMENT_TTL_MS).toISOString();
  const { data: stalePayments } = await serviceClient
    .from("payments")
    .select("id")
    .eq("student_user_id", input.studentId)
    .eq("event_id", input.eventId)
    .eq("status", "pending")
    .lt("created_at", cutoff);

  for (const stale of stalePayments ?? []) {
    await cancelStalePendingPaymentLocked(serviceClient, stale.id);
  }

  let reserved;
  try {
    reserved = await tryReserveCapacityAndEnroll(serviceClient, {
      eventId: input.eventId,
      userId: input.studentId,
      targetStatus: "pending_payment",
      enrollmentSource: "parent",
    });
  } catch (error) {
    if (error instanceof CapacityFullError) {
      throw error;
    }
    throw error;
  }

  reserved = await ensurePendingPaymentSeat(serviceClient, reserved);

  const enrollmentId = reserved.enrollmentId;

  const { data: openPendings } = await serviceClient
    .from("payments")
    .select("id")
    .eq("enrollment_id", enrollmentId)
    .eq("status", "pending");

  for (const open of openPendings ?? []) {
    // Keep enrollment seat; only retire prior pending payment rows under row lock.
    await cancelStalePendingPaymentLocked(serviceClient, open.id, {
      alsoCancelEnrollment: false,
    });
  }

  const coupon = input.coupon ?? null;

  const { data: payment, error: paymentError } = await serviceClient
    .from("payments")
    .insert({
      enrollment_id: enrollmentId,
      event_id: input.eventId,
      payer_user_id: input.payerUserId,
      student_user_id: input.studentId,
      amount_try_cents: input.priceTryCents,
      currency: "TRY",
      provider,
      status: "pending",
      provider_conversation_id: undefined,
      coupon_id: coupon?.couponId ?? null,
      coupon_code: coupon?.code ?? null,
      original_amount_try_cents: coupon?.originalAmountTryCents ?? null,
      discount_try_cents: coupon?.discountTryCents ?? null,
      payer_national_id: input.payerNationalId,
    })
    .select("id")
    .single();

  if (paymentError || !payment) {
    throw new Error(paymentError?.message ?? "Ödeme kaydı oluşturulamadı.");
  }

  const conversationId =
    provider === "paytr" ? merchantOidFromPaymentId(payment.id) : payment.id;

  await serviceClient
    .from("payments")
    .update({ provider_conversation_id: conversationId })
    .eq("id", payment.id);

  const { name, surname } = splitName(input.payerFullName);
  const buyerIp = getClientIp(input.request) ?? "85.34.78.112";

  if (provider === "paytr") {
    const init = await initializePaytrCheckout({
      paymentId: payment.id,
      priceTryCents: input.priceTryCents,
      eventTitle: input.eventTitle,
      buyer: {
        name: input.payerFullName,
        email: input.payerEmail,
        phone: input.payerPhone,
        ip: buyerIp,
      },
    });

    await serviceClient
      .from("payments")
      .update({
        provider_token: init.token,
        provider_raw: { iframeUrl: init.iframeUrl, merchantOid: init.merchantOid },
      })
      .eq("id", payment.id);

    return {
      enrollmentId,
      paymentId: payment.id,
      paymentPageUrl: paytrEmbedUrl(payment.id),
      requiresPayment: true,
      eventTitle: input.eventTitle,
      amountTryCents: input.priceTryCents,
      originalAmountTryCents: coupon?.originalAmountTryCents,
      discountTryCents: coupon?.discountTryCents,
      couponCode: coupon?.code ?? null,
    };
  }

  const init = await initializeIyzicoCheckout({
    conversationId: payment.id,
    priceTryCents: input.priceTryCents,
    basketId: `EVT-${input.eventId.slice(0, 8)}`,
    basketItemId: input.eventId,
    basketItemName: input.eventTitle,
    callbackUrl: buildPaymentCallbackUrl(),
    buyer: {
      id: input.payerUserId,
      name,
      surname,
      email: input.payerEmail,
      gsmNumber: input.payerPhone,
      identityNumber: input.payerNationalId,
      ip: buyerIp,
      city: input.payerCity,
    },
  });

  await serviceClient
    .from("payments")
    .update({
      provider_token: init.token,
      provider_raw: init.checkoutFormContent
        ? { checkoutFormContent: init.checkoutFormContent }
        : null,
    })
    .eq("id", payment.id);

  if (!init.paymentPageUrl && !init.checkoutFormContent) {
    throw new Error("Ödeme sayfası alınamadı.");
  }

  return {
    enrollmentId,
    paymentId: payment.id,
    paymentPageUrl: init.paymentPageUrl
      ? init.paymentPageUrl
      : `/odeme/${payment.id}?embed=1`,
    requiresPayment: true,
    eventTitle: input.eventTitle,
    amountTryCents: input.priceTryCents,
    originalAmountTryCents: coupon?.originalAmountTryCents,
    discountTryCents: coupon?.discountTryCents,
    couponCode: coupon?.code ?? null,
  };
}

export async function rotatePendingPaytrCheckout(input: {
  serviceClient: SupabaseClient;
  request: Request;
  payment: {
    id: string;
    enrollmentId: string;
    eventId: string;
    studentUserId: string;
    payerUserId: string;
    amountTryCents: number;
    couponId?: string | null;
    couponCode?: string | null;
    originalAmountTryCents?: number | null;
    discountTryCents?: number | null;
  };
}): Promise<{ paymentId: string; paymentPageUrl: string }> {
  const { serviceClient, payment } = input;

  await cancelStalePendingPaymentLocked(serviceClient, payment.id, {
    alsoCancelEnrollment: false,
  });

  const { data: event } = await serviceClient
    .from("events")
    .select("title")
    .eq("id", payment.eventId)
    .maybeSingle();

  const { data: payer } = await serviceClient
    .from("profiles")
    .select("full_name, email, parent_phone, city_district")
    .eq("id", payment.payerUserId)
    .maybeSingle();

  const { data: previousPayment } = await serviceClient
    .from("payments")
    .select("payer_national_id")
    .eq("id", payment.id)
    .maybeSingle();

  const { data: nextPayment, error: paymentError } = await serviceClient
    .from("payments")
    .insert({
      enrollment_id: payment.enrollmentId,
      event_id: payment.eventId,
      payer_user_id: payment.payerUserId,
      student_user_id: payment.studentUserId,
      amount_try_cents: payment.amountTryCents,
      currency: "TRY",
      provider: "paytr",
      status: "pending",
      coupon_id: payment.couponId ?? null,
      coupon_code: payment.couponCode ?? null,
      original_amount_try_cents: payment.originalAmountTryCents ?? null,
      discount_try_cents: payment.discountTryCents ?? null,
      payer_national_id:
        typeof previousPayment?.payer_national_id === "string"
          ? previousPayment.payer_national_id
          : null,
    })
    .select("id")
    .single();

  if (paymentError || !nextPayment) {
    throw new Error(paymentError?.message ?? "Yeni ödeme kaydı oluşturulamadı.");
  }

  const merchantOid = merchantOidFromPaymentId(nextPayment.id);
  await serviceClient
    .from("payments")
    .update({ provider_conversation_id: merchantOid })
    .eq("id", nextPayment.id);

  const init = await initializePaytrCheckout({
    paymentId: nextPayment.id,
    priceTryCents: payment.amountTryCents,
    eventTitle: event?.title?.trim() || "Etkinlik",
    buyer: {
      name: payer?.full_name?.trim() || "Veli",
      email: payer?.email?.trim() || "veli@d2p.com.tr",
      phone: payer?.parent_phone,
      ip: getClientIp(input.request) ?? "85.34.78.112",
    },
  });

  await serviceClient
    .from("payments")
    .update({
      provider_token: init.token,
      provider_raw: { iframeUrl: init.iframeUrl, merchantOid: init.merchantOid },
    })
    .eq("id", nextPayment.id);

  return {
    paymentId: nextPayment.id,
    paymentPageUrl: paytrEmbedUrl(nextPayment.id),
  };
}

/** @deprecated Prefer finalizeIyzicoPaymentLocked — kept as thin wrapper for call sites. */
export async function finalizePaidPayment(params: {
  serviceClient: SupabaseClient;
  paymentId: string;
  providerPaymentId: string | null;
  raw: Record<string, unknown>;
}): Promise<{ enrollmentId: string; studentUserId: string; alreadyPaid: boolean; recovered?: boolean }> {
  const result = await finalizeIyzicoPaymentLocked(params.serviceClient, {
    paymentId: params.paymentId,
    providerPaymentId: params.providerPaymentId,
    raw: params.raw,
  });

  // Increment coupon used_count only after successful payment confirmation.
  await recordCouponRedemptionForPayment(params.serviceClient, params.paymentId);

  // Always attempt notify (idempotent via enrollments.admin_notified_at).
  // Await on payment callbacks — bare void promises are dropped when the
  // serverless function freezes right after returning OK to PayTR/iyzico.
  await notifyAdminOfParentEnrollment(params.serviceClient, {
    enrollmentId: result.enrollmentId,
    paymentLabel: "Kartla ödendi",
    alreadyPaid: result.alreadyPaid,
  });

  return {
    enrollmentId: result.enrollmentId,
    studentUserId: result.studentUserId,
    alreadyPaid: result.alreadyPaid,
    recovered: result.recovered,
  };
}

export async function markPaymentFailed(params: {
  serviceClient: SupabaseClient;
  paymentId: string;
  raw: Record<string, unknown>;
}): Promise<void> {
  const { serviceClient, paymentId, raw } = params;

  await serviceClient
    .from("payments")
    .update({
      status: "failed",
      provider_raw: raw,
    })
    .eq("id", paymentId)
    .eq("status", "pending");
}
