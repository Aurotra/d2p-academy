import { NextResponse } from "next/server";

import {
  parsePaytrNotification,
  verifyPaytrNotification,
} from "@/infrastructure/payments/paytr-client";
import { notifyAdminOfParentEnrollment } from "@/infrastructure/email/notify-admin-parent-enrollment";
import {
  finalizePaidPayment,
  markPaymentFailed,
} from "@/infrastructure/payments/start-paid-enrollment-checkout";
import {
  finalizeFennecOrderPaid,
  markFennecOrderFailed,
} from "@/infrastructure/fennec/finalize-fennec-order";
import {
  finalizeStoreOrderPaid,
  markStoreOrderFailed,
} from "@/infrastructure/store/finalize-store-order";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";

function ok() {
  return new NextResponse("OK", {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

function fail(message: string, status = 400) {
  console.error("[paytr callback]", message);
  return new NextResponse(message, { status });
}

export async function POST(request: Request) {
  let form: URLSearchParams;
  try {
    const contentType = request.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const json = (await request.json().catch(() => null)) as Record<string, string> | null;
      form = new URLSearchParams(json ?? {});
    } else {
      const formData = await request.formData();
      form = new URLSearchParams();
      for (const [key, value] of formData.entries()) {
        if (typeof value === "string") {
          form.set(key, value);
        }
      }
    }
  } catch {
    return fail("invalid body");
  }

  let notification;
  try {
    notification = parsePaytrNotification(form);
  } catch {
    return fail("parse failed");
  }

  let valid = false;
  try {
    valid = verifyPaytrNotification(notification);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "config");
  }

  if (!valid) {
    return fail("bad hash");
  }

  let serviceClient;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return fail("config", 500);
  }

  const { data: payment } = await serviceClient
    .from("payments")
    .select("id, status, enrollment_id")
    .eq("provider", "paytr")
    .eq("provider_conversation_id", notification.merchantOid)
    .maybeSingle();

  if (payment) {
    if (payment.status === "paid") {
      // Recover missed admin mail if the first finalize froze before Resend finished.
      if (payment.enrollment_id && notification.status === "success") {
        try {
          await notifyAdminOfParentEnrollment(serviceClient, {
            enrollmentId: payment.enrollment_id,
            paymentLabel: "Kartla ödendi",
            alreadyPaid: true,
          });
        } catch (error) {
          console.error("[paytr callback notify recovery]", error);
        }
      }
      return ok();
    }

    if (notification.status === "success") {
      try {
        await finalizePaidPayment({
          serviceClient,
          paymentId: payment.id,
          providerPaymentId: notification.merchantOid,
          raw: notification.raw,
        });
      } catch (error) {
        console.error("[paytr callback finalize]", error);
        return fail("finalize failed", 500);
      }
      return ok();
    }

    try {
      await markPaymentFailed({
        serviceClient,
        paymentId: payment.id,
        raw: notification.raw,
      });
    } catch (error) {
      console.error("[paytr callback mark failed]", error);
    }

    return ok();
  }

  const { data: fennecOrder } = await serviceClient
    .from("fennec_kit_orders")
    .select("id, payment_status, access_granted")
    .eq("provider", "paytr")
    .eq("provider_conversation_id", notification.merchantOid)
    .maybeSingle();

  if (fennecOrder) {
    if (fennecOrder.payment_status === "paid" && fennecOrder.access_granted) {
      return ok();
    }

    if (notification.status === "success") {
      try {
        await finalizeFennecOrderPaid({
          serviceClient,
          orderId: fennecOrder.id,
          providerPaymentId: notification.merchantOid,
          raw: notification.raw,
          paymentAmountRaw: notification.raw.payment_amount,
          totalAmountRaw: notification.totalAmount,
        });
      } catch (error) {
        console.error("[paytr callback fennec finalize]", error);
        return fail("fennec finalize failed", 500);
      }
      return ok();
    }

    try {
      await markFennecOrderFailed({
        serviceClient,
        orderId: fennecOrder.id,
        raw: notification.raw,
      });
    } catch (error) {
      console.error("[paytr callback fennec mark failed]", error);
    }

    return ok();
  }

  const { data: storeOrder } = await serviceClient
    .from("store_orders")
    .select("id, status")
    .eq("provider", "paytr")
    .eq("provider_conversation_id", notification.merchantOid)
    .maybeSingle();

  if (!storeOrder) {
    return fail("payment not found");
  }

  if (
    storeOrder.status === "paid" ||
    storeOrder.status === "processing" ||
    storeOrder.status === "shipped" ||
    storeOrder.status === "completed"
  ) {
    return ok();
  }

  // admin_review still accepts a corrected success callback re-check via finalize.

  if (notification.status === "success") {
    try {
      await finalizeStoreOrderPaid({
        serviceClient,
        orderId: storeOrder.id,
        providerPaymentId: notification.merchantOid,
        raw: notification.raw,
        paymentAmountRaw: notification.raw.payment_amount,
        totalAmountRaw: notification.totalAmount,
      });
    } catch (error) {
      console.error("[paytr callback store finalize]", error);
      return fail("store finalize failed", 500);
    }
    return ok();
  }

  try {
    await markStoreOrderFailed({
      serviceClient,
      orderId: storeOrder.id,
      raw: notification.raw,
    });
  } catch (error) {
    console.error("[paytr callback store mark failed]", error);
  }

  return ok();
}
