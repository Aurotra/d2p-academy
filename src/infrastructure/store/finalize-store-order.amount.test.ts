import { describe, expect, it } from "vitest";

import { evaluatePaytrAmountMatch } from "@/infrastructure/payments/paytr-amount-check";

/**
 * Documents the store PayTR amount rule used by finalizeStoreOrderPaid:
 * single-shot (equal totals) and installment (total >= order, payment_amount exact).
 */
describe("store PayTR amount scenarios", () => {
  const orderCents = 1_450_00;

  it("single payment: payment_amount and total_amount equal order", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: String(orderCents),
        totalAmountRaw: String(orderCents),
        orderAmountTryCents: orderCents,
      }),
    ).toEqual({ ok: true });
  });

  it("installment: total_amount may exceed order while payment_amount matches", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: String(orderCents),
        totalAmountRaw: String(orderCents + 12_500),
        orderAmountTryCents: orderCents,
      }),
    ).toEqual({ ok: true });
  });

  it("mismatch marks admin_review path (does not grant)", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: String(orderCents - 100),
        totalAmountRaw: String(orderCents),
        orderAmountTryCents: orderCents,
      }).ok,
    ).toBe(false);
  });
});
