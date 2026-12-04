import { describe, expect, it } from "vitest";

import { shouldRotatePaytrCheckout } from "@/infrastructure/payments/paytr-session";

describe("shouldRotatePaytrCheckout", () => {
  it("keeps a pending PayTR iframe inside the token window", () => {
    expect(
      shouldRotatePaytrCheckout({
        status: "pending",
        provider: "paytr",
        createdAt: new Date().toISOString(),
      }),
    ).toBe(false);
  });

  it("rotates a stale token", () => {
    expect(
      shouldRotatePaytrCheckout({
        status: "pending",
        provider: "paytr",
        createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      }),
    ).toBe(true);
  });

  it("does not rotate paid rows", () => {
    expect(
      shouldRotatePaytrCheckout({
        status: "paid",
        provider: "paytr",
        createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      }),
    ).toBe(false);
  });
});
