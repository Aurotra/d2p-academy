import {
  isFennecPaymentStatus,
  isFennecShippingStatus,
  type FennecKitOrder,
  type FennecPaymentStatus,
  type FennecShippingStatus,
} from "@/core/domain/fennec-order";
import type { FennecKitVariantId } from "@/shared/constants/fennec-academy";

export interface FennecKitOrderRow {
  id: string;
  order_number: string;
  buyer_id: string;
  student_id: string;
  enrollment_id: string | null;
  course_id: string;
  kit_variant: string;
  amount_try_cents: number;
  currency: string;
  payment_status: string;
  access_granted: boolean;
  shipping_status: string;
  shipping_recipient_name: string;
  shipping_phone: string;
  shipping_city: string;
  shipping_district: string;
  shipping_address: string;
  shipping_postal_code: string | null;
  billing_full_name: string;
  billing_address: string;
  billing_tc_no: string;
  cargo_company: string | null;
  cargo_tracking_code: string | null;
  provider: string;
  provider_conversation_id: string | null;
  provider_token: string | null;
  provider_payment_id: string | null;
  provider_raw: Record<string, unknown> | null;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  refunded_at: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

function asVariant(value: string): FennecKitVariantId {
  return value === "pro_3d_pen" ? "pro_3d_pen" : "standard";
}

export function mapFennecKitOrderRow(row: FennecKitOrderRow): FennecKitOrder {
  const paymentStatus: FennecPaymentStatus = isFennecPaymentStatus(row.payment_status)
    ? row.payment_status
    : "pending";
  const shippingStatus: FennecShippingStatus = isFennecShippingStatus(row.shipping_status)
    ? row.shipping_status
    : "preparing";

  return {
    id: row.id,
    orderNumber: row.order_number,
    buyerId: row.buyer_id,
    studentId: row.student_id,
    enrollmentId: row.enrollment_id,
    courseId: row.course_id,
    kitVariant: asVariant(row.kit_variant),
    amountTryCents: row.amount_try_cents,
    currency: row.currency,
    paymentStatus,
    accessGranted: Boolean(row.access_granted),
    shippingStatus,
    shippingRecipientName: row.shipping_recipient_name,
    shippingPhone: row.shipping_phone,
    shippingCity: row.shipping_city,
    shippingDistrict: row.shipping_district,
    shippingAddress: row.shipping_address,
    shippingPostalCode: row.shipping_postal_code,
    billingFullName: row.billing_full_name,
    billingAddress: row.billing_address,
    billingTcNo: row.billing_tc_no,
    cargoCompany: row.cargo_company,
    cargoTrackingCode: row.cargo_tracking_code,
    provider: row.provider,
    providerConversationId: row.provider_conversation_id,
    providerToken: row.provider_token,
    providerPaymentId: row.provider_payment_id,
    providerRaw: row.provider_raw,
    paidAt: row.paid_at,
    shippedAt: row.shipped_at,
    deliveredAt: row.delivered_at,
    refundedAt: row.refunded_at,
    adminNote: row.admin_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function buildFennecOrderNumber(now = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `F${y}${m}${d}-${rand}`;
}
