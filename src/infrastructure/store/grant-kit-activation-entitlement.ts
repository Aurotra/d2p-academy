import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getStoreProductBySlug } from "@/shared/constants/store-products";

/**
 * After a store order is paid, grant curriculum activation seats for education kits.
 * Idempotent per (store_order_id, product_slug).
 */
export async function grantKitActivationEntitlement(params: {
  serviceClient: SupabaseClient;
  profileId: string | null | undefined;
  productSlug: string;
  storeOrderId: string;
  quantity: number;
}): Promise<{ granted: boolean; reason?: string }> {
  if (!params.profileId) {
    return {
      granted: false,
      reason: "Siparişte hesap bağlı değil; aktivasyon hakkı yazılamadı.",
    };
  }

  const product = getStoreProductBySlug(params.productSlug);
  if (!product?.educationIntegration.hasDigitalCourse) {
    return { granted: false, reason: "Üründe dijital müfredat yok." };
  }

  const seats = Math.min(20, Math.max(1, Math.floor(params.quantity)));

  const { error } = await params.serviceClient.from("kit_activation_entitlements").upsert(
    {
      profile_id: params.profileId,
      product_slug: params.productSlug,
      store_order_id: params.storeOrderId,
      seats,
      seats_used: 0,
      granted_at: new Date().toISOString(),
    },
    {
      onConflict: "store_order_id,product_slug",
      ignoreDuplicates: true,
    },
  );

  if (error) {
    console.error("[kit entitlement grant]", error);
    throw new Error("Aktivasyon hakkı kaydedilemedi.");
  }

  return { granted: true };
}
