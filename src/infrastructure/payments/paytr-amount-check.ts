/**
 * PayTR callback amount rule (installment-safe):
 * - payment_amount (original charged base, kuruş) must equal the order amount exactly
 * - total_amount (may include installment interest) must be >= order amount
 */
export function evaluatePaytrAmountMatch(params: {
  paymentAmountRaw: string | null | undefined;
  totalAmountRaw: string | null | undefined;
  orderAmountTryCents: number;
}): { ok: true } | { ok: false; reason: string } {
  const orderCents = Math.trunc(params.orderAmountTryCents);
  if (!Number.isFinite(orderCents) || orderCents <= 0) {
    return { ok: false, reason: "invalid_order_amount" };
  }

  const paymentRaw = (params.paymentAmountRaw ?? "").trim();
  if (!/^\d+$/.test(paymentRaw)) {
    return { ok: false, reason: "missing_or_invalid_payment_amount" };
  }
  const paymentCents = Number(paymentRaw);
  if (paymentCents !== orderCents) {
    return { ok: false, reason: "payment_amount_mismatch" };
  }

  const totalRaw = (params.totalAmountRaw ?? "").trim();
  if (!/^\d+$/.test(totalRaw)) {
    return { ok: false, reason: "missing_or_invalid_total_amount" };
  }
  const totalCents = Number(totalRaw);
  if (totalCents < orderCents) {
    return { ok: false, reason: "total_amount_below_order" };
  }

  return { ok: true };
}
