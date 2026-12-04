import type { SupabaseClient } from "@supabase/supabase-js";

import { merchantOidFromPaymentId } from "@/infrastructure/payments/paytr-hash";
import { queryPaytrSuccessfulPayment } from "@/infrastructure/payments/paytr-client";
import { finalizePaidPayment } from "@/infrastructure/payments/start-paid-enrollment-checkout";

interface PayableRow {
  id: string;
  status: string;
  provider: string;
  provider_conversation_id: string | null;
  enrollment_id: string | null;
  student_user_id: string | null;
}

/**
 * The browser success page often opens before PayTR's server callback lands.
 * Ask PayTR directly and close the enrollment when the charge already succeeded.
 */
export async function confirmPaytrPaymentIfSucceeded<T extends PayableRow>(
  serviceClient: SupabaseClient,
  payment: T,
): Promise<T> {
  if (payment.status === "paid" || payment.provider !== "paytr") {
    return payment;
  }

  const merchantOid =
    payment.provider_conversation_id?.trim() || merchantOidFromPaymentId(payment.id);

  let remote;
  try {
    remote = await queryPaytrSuccessfulPayment(merchantOid);
  } catch (error) {
    console.error("[paytr status query]", error);
    return payment;
  }

  if (!remote.paid) {
    return payment;
  }

  try {
    await finalizePaidPayment({
      serviceClient,
      paymentId: payment.id,
      providerPaymentId: merchantOid,
      raw: { source: "paytr-status-query", ...remote.raw },
    });
  } catch (error) {
    console.error("[paytr status finalize]", error);
    return payment;
  }

  const { data } = await serviceClient
    .from("payments")
    .select("id, status, provider, provider_conversation_id, enrollment_id, student_user_id, payer_user_id")
    .eq("id", payment.id)
    .maybeSingle();

  if (!data) {
    return { ...payment, status: "paid" };
  }

  return { ...payment, ...data } as T;
}
