import { describe, expect, it } from "vitest";

import { evaluatePaytrAmountMatch } from "@/infrastructure/payments/paytr-amount-check";

describe("evaluatePaytrAmountMatch", () => {
  it("accepts exact payment_amount and equal total_amount", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: "800000",
        totalAmountRaw: "800000",
        orderAmountTryCents: 800_000,
      }),
    ).toEqual({ ok: true });
  });

  it("accepts installment total above order amount", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: "800000",
        totalAmountRaw: "880000",
        orderAmountTryCents: 800_000,
      }),
    ).toEqual({ ok: true });
  });

  it("rejects payment_amount mismatch", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: "799000",
        totalAmountRaw: "800000",
        orderAmountTryCents: 800_000,
      }),
    ).toEqual({ ok: false, reason: "payment_amount_mismatch" });
  });

  it("rejects total_amount below order", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: "800000",
        totalAmountRaw: "790000",
        orderAmountTryCents: 800_000,
      }),
    ).toEqual({ ok: false, reason: "total_amount_below_order" });
  });

  it("rejects missing payment_amount", () => {
    expect(
      evaluatePaytrAmountMatch({
        paymentAmountRaw: null,
        totalAmountRaw: "800000",
        orderAmountTryCents: 800_000,
      }),
    ).toEqual({ ok: false, reason: "missing_or_invalid_payment_amount" });
  });
});
