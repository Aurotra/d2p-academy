import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { after } from "next/server";

import { sendStoreOrderCustomerEmail } from "@/infrastructure/email/store-order-customer-email";
import { mapStoreOrderRow, type StoreOrderRow } from "@/infrastructure/store/map-store-order";
import { getStoreProductBySlug } from "@/shared/constants/store-products";

async function notifyCustomerOfStoreOrderNow(
  client: SupabaseClient,
  orderId: string,
): Promise<void> {
  try {
    const { data, error } = await client
      .from("store_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (error || !data) {
      console.error(
        "[customer store order notify] lookup failed",
        error?.message ?? "missing row",
      );
      return;
    }

    const order = mapStoreOrderRow(data as StoreOrderRow);
    if (order.status !== "paid" && order.status !== "processing") {
      return;
    }

    const previousRaw =
      order.providerRaw && typeof order.providerRaw === "object"
        ? order.providerRaw
        : {};
    if (previousRaw.customerNotifiedAt) {
      return;
    }

    const product = getStoreProductBySlug(order.productSlug);
    await sendStoreOrderCustomerEmail(order.customerEmail, {
      orderNumber: order.orderNumber,
      productTitle: order.productTitle,
      quantity: order.quantity,
      amountTryCents: order.amountTryCents,
      customerName: order.customerName,
      hasDigitalCourse: Boolean(product?.educationIntegration.hasDigitalCourse),
    });

    await client
      .from("store_orders")
      .update({
        provider_raw: {
          ...previousRaw,
          customerNotifiedAt: new Date().toISOString(),
        },
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id);
  } catch (notifyError) {
    console.error("[customer store order notify]", notifyError);
  }
}

export async function notifyCustomerOfStoreOrder(
  client: SupabaseClient,
  orderId: string,
): Promise<void> {
  try {
    after(() => notifyCustomerOfStoreOrderNow(client, orderId));
  } catch {
    void notifyCustomerOfStoreOrderNow(client, orderId);
  }
}
