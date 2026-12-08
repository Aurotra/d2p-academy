import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  FENNEC_COURSE_ID,
  FENNEC_KIT_VARIANTS,
  type FennecKitVariantId,
  fennecKitAmountTryCents,
} from "@/shared/constants/fennec-academy";
import { SITE_URL } from "@/shared/constants/site";
import {
  initializePaytrCheckout,
  isPaytrConfigured,
} from "@/infrastructure/payments/paytr-client";
import { merchantOidFromPaymentId } from "@/infrastructure/payments/paytr-hash";
import {
  buildFennecOrderNumber,
  mapFennecKitOrderRow,
  type FennecKitOrderRow,
} from "@/infrastructure/fennec/map-fennec-order";
import {
  buildConsentAudit,
  mapFennecConsentToColumns,
} from "@/lib/utils/consent-audit";
import {
  isValidTurkishNationalId,
  normalizeTurkishNationalId,
} from "@/shared/utils/turkish-national-id";

const PLACEHOLDER_BILLING_TC = "11111111111";

function siteBase(): string {
  return SITE_URL.replace(/\/$/, "");
}

function isKitVariant(value: string): value is FennecKitVariantId {
  return value === "standard" || value === "pro_3d_pen";
}

export interface StartFennecCheckoutInput {
  serviceClient: SupabaseClient;
  buyerId: string;
  buyerEmail: string;
  buyerName: string;
  studentId: string;
  kitVariant: string;
  shippingRecipientName: string;
  shippingPhone: string;
  shippingCity: string;
  shippingDistrict?: string | null;
  shippingAddress: string;
  shippingPostalCode?: string | null;
  billingFullName: string;
  billingAddress: string;
  billingTcNo?: string | null;
  distanceSalesAccepted: boolean;
  preInformationAccepted: boolean;
  kvkkAccepted: boolean;
  buyerIp: string;
}

export async function startFennecCheckout(input: StartFennecCheckoutInput): Promise<{
  orderId: string;
  orderNumber: string;
  paymentPageUrl: string;
  amountTryCents: number;
}> {
  if (!isPaytrConfigured()) {
    throw new Error("PayTR ödeme yapılandırması eksik.");
  }

  if (!isKitVariant(input.kitVariant)) {
    throw new Error("Geçersiz kit seçimi.");
  }

  if (!input.distanceSalesAccepted || !input.preInformationAccepted || !input.kvkkAccepted) {
    throw new Error("Mesafeli satış, ön bilgilendirme ve KVKK onayları zorunludur.");
  }

  const shippingRecipientName = input.shippingRecipientName.trim();
  const shippingPhone = input.shippingPhone.trim();
  const shippingCity = input.shippingCity.trim();
  const shippingDistrict = input.shippingDistrict?.trim() || "";
  const shippingAddress = input.shippingAddress.trim();
  const shippingPostalCode = input.shippingPostalCode?.trim() || null;
  const billingFullName = input.billingFullName.trim();
  const billingAddress = input.billingAddress.trim();

  if (!shippingRecipientName || !shippingPhone) {
    throw new Error("Teslimat alıcı adı ve telefon zorunludur.");
  }
  if (!shippingCity || !shippingAddress) {
    throw new Error("Teslimat adresi zorunludur.");
  }
  if (!billingFullName || !billingAddress) {
    throw new Error("Fatura bilgileri zorunludur.");
  }

  const rawTc = (input.billingTcNo ?? "").trim() || PLACEHOLDER_BILLING_TC;
  const normalizedTc =
    rawTc === PLACEHOLDER_BILLING_TC
      ? PLACEHOLDER_BILLING_TC
      : normalizeTurkishNationalId(rawTc);
  if (!normalizedTc || (normalizedTc !== PLACEHOLDER_BILLING_TC && !isValidTurkishNationalId(normalizedTc))) {
    throw new Error("Geçerli bir T.C. kimlik numarası girin veya varsayılanı kullanın.");
  }

  const { data: student, error: studentError } = await input.serviceClient
    .from("profiles")
    .select("id, parent_id, full_name, role")
    .eq("id", input.studentId)
    .maybeSingle();

  if (studentError || !student || student.role !== "student") {
    throw new Error("Öğrenci profili bulunamadı.");
  }
  if (student.parent_id !== input.buyerId) {
    throw new Error("Bu öğrenci hesabı size bağlı değil.");
  }

  const { data: activeSeat } = await input.serviceClient
    .from("fennec_kit_orders")
    .select("id")
    .eq("student_id", input.studentId)
    .eq("payment_status", "paid")
    .eq("access_granted", true)
    .maybeSingle();

  if (activeSeat) {
    throw new Error("Bu öğrenci için aktif Fennec Duko erişimi zaten var.");
  }

  const amountTryCents = fennecKitAmountTryCents(input.kitVariant);
  const consent = buildConsentAudit(input.buyerIp);
  const consentColumns = {
    ...mapFennecConsentToColumns("distance_sales", consent),
    ...mapFennecConsentToColumns("pre_information", consent),
    ...mapFennecConsentToColumns("kvkk", consent),
  };

  let orderNumber = buildFennecOrderNumber();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data: existing } = await input.serviceClient
      .from("fennec_kit_orders")
      .select("id")
      .eq("order_number", orderNumber)
      .maybeSingle();
    if (!existing) {
      break;
    }
    orderNumber = buildFennecOrderNumber();
  }

  const { data: created, error: createError } = await input.serviceClient
    .from("fennec_kit_orders")
    .insert({
      order_number: orderNumber,
      buyer_id: input.buyerId,
      student_id: input.studentId,
      course_id: FENNEC_COURSE_ID,
      kit_variant: input.kitVariant,
      amount_try_cents: amountTryCents,
      currency: "TRY",
      payment_status: "pending",
      access_granted: false,
      shipping_status: "preparing",
      shipping_recipient_name: shippingRecipientName,
      shipping_phone: shippingPhone,
      shipping_city: shippingCity,
      shipping_district: shippingDistrict,
      shipping_address: shippingAddress,
      shipping_postal_code: shippingPostalCode,
      billing_full_name: billingFullName,
      billing_address: billingAddress,
      billing_tc_no: normalizedTc,
      provider: "paytr",
      ...consentColumns,
    })
    .select("*")
    .single();

  if (createError || !created) {
    throw new Error(createError?.message || "Sipariş oluşturulamadı.");
  }

  const order = mapFennecKitOrderRow(created as FennecKitOrderRow);
  const merchantOid = merchantOidFromPaymentId(order.id);
  const addressLine = [shippingAddress, shippingDistrict, shippingCity]
    .filter(Boolean)
    .join(", ");
  const variantLabel = FENNEC_KIT_VARIANTS[input.kitVariant].label;

  const init = await initializePaytrCheckout({
    paymentId: order.id,
    priceTryCents: amountTryCents,
    eventTitle: `Fennec Duko Kiti — ${variantLabel}`,
    buyer: {
      name: input.buyerName.trim() || billingFullName,
      email: input.buyerEmail,
      phone: shippingPhone,
      ip: input.buyerIp,
      address: addressLine,
    },
    okUrl: `${siteBase()}/urunler/fennec-duko-kiti/odeme/basarili?orderId=${encodeURIComponent(order.id)}`,
    failUrl: `${siteBase()}/urunler/fennec-duko-kiti/odeme/basarisiz?orderId=${encodeURIComponent(order.id)}`,
  });

  const { error: updateError } = await input.serviceClient
    .from("fennec_kit_orders")
    .update({
      provider_conversation_id: merchantOid,
      provider_token: init.token,
      provider_raw: {
        iframeUrl: init.iframeUrl,
        merchantOid: init.merchantOid,
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id);

  if (updateError) {
    throw new Error(updateError.message || "Ödeme oturumu kaydedilemedi.");
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentPageUrl: `${siteBase()}/urunler/fennec-duko-kiti/odeme/${order.id}?fresh=1`,
    amountTryCents,
  };
}

export async function rotateFennecPaytrCheckout(params: {
  serviceClient: SupabaseClient;
  orderId: string;
  buyerIp: string;
}): Promise<{ iframeUrl: string }> {
  const { data, error } = await params.serviceClient
    .from("fennec_kit_orders")
    .select("*")
    .eq("id", params.orderId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Sipariş bulunamadı.");
  }

  const order = mapFennecKitOrderRow(data as FennecKitOrderRow);
  if (order.paymentStatus !== "pending" && order.paymentStatus !== "failed") {
    throw new Error("Bu sipariş için ödeme yenilenemez.");
  }

  const merchantOid = merchantOidFromPaymentId(order.id);
  const addressLine = [
    order.shippingAddress,
    order.shippingDistrict,
    order.shippingCity,
  ]
    .filter(Boolean)
    .join(", ");
  const variantLabel = FENNEC_KIT_VARIANTS[order.kitVariant].label;

  const { data: buyer } = await params.serviceClient
    .from("profiles")
    .select("full_name, email")
    .eq("id", order.buyerId)
    .maybeSingle();

  const init = await initializePaytrCheckout({
    paymentId: order.id,
    priceTryCents: order.amountTryCents,
    eventTitle: `Fennec Duko Kiti — ${variantLabel}`,
    buyer: {
      name: buyer?.full_name?.trim() || order.billingFullName,
      email: buyer?.email?.trim() || "veli@d2p.com.tr",
      phone: order.shippingPhone,
      ip: params.buyerIp,
      address: addressLine,
    },
    okUrl: `${siteBase()}/urunler/fennec-duko-kiti/odeme/basarili?orderId=${encodeURIComponent(order.id)}`,
    failUrl: `${siteBase()}/urunler/fennec-duko-kiti/odeme/basarisiz?orderId=${encodeURIComponent(order.id)}`,
  });

  await params.serviceClient
    .from("fennec_kit_orders")
    .update({
      provider_conversation_id: merchantOid,
      provider_token: init.token,
      provider_raw: {
        iframeUrl: init.iframeUrl,
        merchantOid: init.merchantOid,
      },
      payment_status: "pending",
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id);

  return { iframeUrl: init.iframeUrl };
}
