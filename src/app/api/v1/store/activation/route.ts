import { NextResponse } from "next/server";
import { z } from "zod";

import {
  listKitProgressForProfile,
  redeemActivationCode,
  updateKitCompletedSteps,
} from "@/infrastructure/store/kit-activation-repository";
import { resolveKitActivationActor } from "@/infrastructure/store/resolve-kit-activation-actor";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { getStoreProductBySlug } from "@/shared/constants/store-products";
import { apiCatchResponse } from "@/shared/utils/api-error";

const activateSchema = z.object({
  code: z.string().min(3).max(64),
});

const progressSchema = z.object({
  productSlug: z.string().min(1).max(120),
  completedSteps: z.array(z.number().int().positive()).max(64),
});

function unauthorized() {
  return NextResponse.json(
    {
      error: "Kit aktivasyonu için giriş yapmalısınız.",
      code: "AUTH_REQUIRED",
    },
    { status: 401 },
  );
}

/** List account-bound kit progress. */
export async function GET() {
  try {
    const actor = await resolveKitActivationActor();
    if (!actor) {
      return unauthorized();
    }

    const serviceClient = createServiceRoleClient();
    const kits = await listKitProgressForProfile({
      serviceClient,
      profileId: actor.profileId,
    });

    return NextResponse.json({ data: { kits } });
  } catch (error) {
    return apiCatchResponse(error, "Kit ilerlemesi yüklenemedi.", {
      logLabel: "[store activation GET]",
    });
  }
}

/** Redeem a physical/demo kit activation code. */
export async function POST(request: Request) {
  try {
    const actor = await resolveKitActivationActor();
    if (!actor) {
      return unauthorized();
    }

    const json = await request.json().catch(() => null);
    const parsed = activateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Aktivasyon kodu gerekli." }, { status: 400 });
    }

    const serviceClient = createServiceRoleClient();
    const result = await redeemActivationCode({
      serviceClient,
      profileId: actor.profileId,
      rawCode: parsed.data.code,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const kits = await listKitProgressForProfile({
      serviceClient,
      profileId: actor.profileId,
    });

    return NextResponse.json({ data: { ...result, kits } });
  } catch (error) {
    return apiCatchResponse(error, "Aktivasyon tamamlanamadı.", {
      logLabel: "[store activation POST]",
    });
  }
}

/** Update completed curriculum steps for an unlocked kit. */
export async function PATCH(request: Request) {
  try {
    const actor = await resolveKitActivationActor();
    if (!actor) {
      return unauthorized();
    }

    const json = await request.json().catch(() => null);
    const parsed = progressSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz ilerleme isteği." }, { status: 400 });
    }

    const product = getStoreProductBySlug(parsed.data.productSlug);
    if (!product?.educationIntegration.hasDigitalCourse) {
      return NextResponse.json({ error: "Bu ürün için müfredat yok." }, { status: 400 });
    }

    const totalSteps = product.educationIntegration.curriculumPreview.length;
    const serviceClient = createServiceRoleClient();
    const updated = await updateKitCompletedSteps({
      serviceClient,
      profileId: actor.profileId,
      productSlug: parsed.data.productSlug,
      completedSteps: parsed.data.completedSteps,
      totalSteps,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Önce bu kiti aktivasyon koduyla açmalısınız." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      data: {
        productSlug: parsed.data.productSlug,
        progress: updated,
      },
    });
  } catch (error) {
    return apiCatchResponse(error, "İlerleme kaydedilemedi.", {
      logLabel: "[store activation PATCH]",
    });
  }
}
