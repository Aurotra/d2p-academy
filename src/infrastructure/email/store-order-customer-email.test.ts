import { describe, expect, it } from "vitest";

import { buildStoreOrderCustomerEmail } from "@/infrastructure/email/store-order-customer-email";

describe("buildStoreOrderCustomerEmail", () => {
  it("includes kit activation guidance for digital-course products", () => {
    const { subject, html } = buildStoreOrderCustomerEmail({
      orderNumber: "D2P-ORD-1",
      productTitle: "D2P STEM Keşif Kiti",
      quantity: 1,
      amountTryCents: 189000,
      customerName: "Ayşe Veli",
      hasDigitalCourse: true,
    });

    expect(subject).toContain("D2P-ORD-1");
    expect(html).toMatch(/Dijital eğitim aktivasyonu/);
    expect(html).toMatch(/D2P-XXXX-XXXX/);
    expect(html).toMatch(/Ayşe Veli/);
  });

  it("omits kit block for non-course products", () => {
    const { html } = buildStoreOrderCustomerEmail({
      orderNumber: "D2P-ORD-2",
      productTitle: "ATH PlaneSpotter",
      quantity: 1,
      amountTryCents: 345000,
      customerName: "Ali",
      hasDigitalCourse: false,
    });

    expect(html).not.toMatch(/Dijital eğitim aktivasyonu/);
  });
});
