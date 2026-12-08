export const FENNEC_PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "refunded",
  "cancelled",
  "admin_review",
] as const;

export type FennecPaymentStatus = (typeof FENNEC_PAYMENT_STATUSES)[number];

export const FENNEC_SHIPPING_STATUSES = ["preparing", "shipped", "delivered"] as const;
export type FennecShippingStatus = (typeof FENNEC_SHIPPING_STATUSES)[number];

export function isFennecPaymentStatus(value: string): value is FennecPaymentStatus {
  return (FENNEC_PAYMENT_STATUSES as readonly string[]).includes(value);
}

export function isFennecShippingStatus(value: string): value is FennecShippingStatus {
  return (FENNEC_SHIPPING_STATUSES as readonly string[]).includes(value);
}

export interface FennecKitOrder {
  id: string;
  orderNumber: string;
  buyerId: string;
  studentId: string;
  enrollmentId: string | null;
  courseId: string;
  kitVariant: "standard" | "pro_3d_pen";
  amountTryCents: number;
  currency: string;
  paymentStatus: FennecPaymentStatus;
  accessGranted: boolean;
  shippingStatus: FennecShippingStatus;
  shippingRecipientName: string;
  shippingPhone: string;
  shippingCity: string;
  shippingDistrict: string;
  shippingAddress: string;
  shippingPostalCode: string | null;
  billingFullName: string;
  billingAddress: string;
  billingTcNo: string;
  cargoCompany: string | null;
  cargoTrackingCode: string | null;
  provider: string;
  providerConversationId: string | null;
  providerToken: string | null;
  providerPaymentId: string | null;
  providerRaw: Record<string, unknown> | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  refundedAt: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}
