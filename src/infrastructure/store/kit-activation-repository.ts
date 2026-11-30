import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { ActivatedKitProgress, ActivatedKitsMap } from "@/lib/store/activation";
import { normalizeActivationCode, ACTIVATION_CODE_REGEX } from "@/lib/store/activation";
import { getStoreProductBySlug } from "@/shared/constants/store-products";

export type RedeemActivationSuccess = {
  ok: true;
  code: string;
  primarySlug: string;
  unlockedSlugs: string[];
  alreadyActivated: boolean;
  unlockedBundleChildren: boolean;
};

export type RedeemActivationFailure = {
  ok: false;
  error: string;
};

export type RedeemActivationResult = RedeemActivationSuccess | RedeemActivationFailure;

type ProgressRow = {
  product_slug: string;
  activated_at: string;
  completed_steps: number[] | null;
};

export async function redeemActivationCode(params: {
  serviceClient: SupabaseClient;
  profileId: string;
  rawCode: string;
}): Promise<RedeemActivationResult> {
  const code = normalizeActivationCode(params.rawCode);

  if (!ACTIVATION_CODE_REGEX.test(code)) {
    return {
      ok: false,
      error:
        "Geçersiz kod formatı. Lütfen kutu üzerindeki kodu D2P-XXXX-XXXX formatında (yalnızca büyük harf ve rakam) giriniz.",
    };
  }

  const { data, error } = await params.serviceClient.rpc("redeem_activation_code", {
    p_code: code,
    p_profile_id: params.profileId,
  });

  if (error) {
    console.error("[kit-activation] redeem rpc", error);
    return { ok: false, error: "Aktivasyon şu an tamamlanamadı. Lütfen tekrar deneyin." };
  }

  const payload = data as Record<string, unknown> | null;
  if (!payload || payload.ok !== true) {
    const message =
      typeof payload?.error === "string" && payload.error.trim()
        ? payload.error
        : "Bu aktivasyon kodu sistemde bulunamadı.";
    return { ok: false, error: message };
  }

  const unlockedSlugs = Array.isArray(payload.unlockedSlugs)
    ? payload.unlockedSlugs.filter((slug): slug is string => typeof slug === "string")
    : [];

  const primarySlug =
    typeof payload.primarySlug === "string" && payload.primarySlug
      ? payload.primarySlug
      : unlockedSlugs[0];

  if (!primarySlug || !getStoreProductBySlug(primarySlug)) {
    return {
      ok: false,
      error: "Kod geçerli ancak bağlı ürün mağazada bulunamadı. Lütfen yöneticiye bildirin.",
    };
  }

  return {
    ok: true,
    code: typeof payload.code === "string" ? payload.code : code,
    primarySlug,
    unlockedSlugs: unlockedSlugs.length > 0 ? unlockedSlugs : [primarySlug],
    alreadyActivated: Boolean(payload.alreadyActivated),
    unlockedBundleChildren: Boolean(payload.unlockedBundleChildren),
  };
}

export async function listKitProgressForProfile(params: {
  serviceClient: SupabaseClient;
  profileId: string;
}): Promise<ActivatedKitsMap> {
  const { data, error } = await params.serviceClient
    .from("user_kit_progress")
    .select("product_slug, activated_at, completed_steps")
    .eq("profile_id", params.profileId);

  if (error) {
    console.error("[kit-activation] list progress", error);
    throw new Error("Kit ilerlemesi yüklenemedi.");
  }

  const map: ActivatedKitsMap = {};
  for (const row of (data ?? []) as ProgressRow[]) {
    map[row.product_slug] = {
      activatedAt: row.activated_at,
      completedSteps: Array.isArray(row.completed_steps)
        ? row.completed_steps.filter((step): step is number => typeof step === "number")
        : [],
    };
  }
  return map;
}

export async function updateKitCompletedSteps(params: {
  serviceClient: SupabaseClient;
  profileId: string;
  productSlug: string;
  completedSteps: number[];
  totalSteps: number;
}): Promise<ActivatedKitProgress | null> {
  const product = getStoreProductBySlug(params.productSlug);
  if (!product?.educationIntegration.hasDigitalCourse) {
    return null;
  }

  const allowed = new Set(
    Array.from({ length: params.totalSteps }, (_, index) => index + 1),
  );
  const completedSteps = [...new Set(params.completedSteps)]
    .filter((step) => allowed.has(step))
    .sort((left, right) => left - right);

  const { data, error } = await params.serviceClient
    .from("user_kit_progress")
    .update({ completed_steps: completedSteps })
    .eq("profile_id", params.profileId)
    .eq("product_slug", params.productSlug)
    .select("activated_at, completed_steps")
    .maybeSingle();

  if (error) {
    console.error("[kit-activation] update steps", error);
    throw new Error("İlerleme kaydedilemedi.");
  }

  if (!data) {
    return null;
  }

  return {
    activatedAt: data.activated_at as string,
    completedSteps: Array.isArray(data.completed_steps)
      ? (data.completed_steps as number[])
      : completedSteps,
  };
}
