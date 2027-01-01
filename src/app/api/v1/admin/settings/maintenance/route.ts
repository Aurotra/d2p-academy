import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import { getMaintenanceSettings } from "@/infrastructure/settings/get-maintenance-settings";
import { saveMaintenanceSettings } from "@/infrastructure/settings/save-maintenance-settings";
import { apiCatchResponse } from "@/shared/utils/api-error";
import { MAINTENANCE_MESSAGE_MAX_LENGTH } from "@/shared/constants/maintenance";

const updateSchema = z.object({
  enabled: z.boolean(),
  message: z.string().max(MAINTENANCE_MESSAGE_MAX_LENGTH).optional(),
});

export async function GET() {
  const access = await requireAdminApiAccess();
  if (access.response) return access.response;

  try {
    const settings = await getMaintenanceSettings();
    return NextResponse.json({ data: settings });
  } catch (error) {
    return apiCatchResponse(error, "Bakım modu ayarı alınamadı.", {
      logLabel: "[admin maintenance GET]",
      status: 500,
    });
  }
}

export async function PUT(request: Request) {
  const access = await requireAdminApiAccess();
  if (access.response) return access.response;

  const json = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz bakım modu ayarı." }, { status: 400 });
  }

  const {
    data: { user },
  } = await access.client.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Bu işlem için giriş yapmalısınız." }, { status: 401 });
  }

  try {
    const settings = await saveMaintenanceSettings(access.client, {
      enabled: parsed.data.enabled,
      message: parsed.data.message,
      updatedBy: user.id,
    });
    return NextResponse.json({ data: settings });
  } catch (error) {
    return apiCatchResponse(error, "Bakım modu ayarı kaydedilemedi.", {
      logLabel: "[admin maintenance PUT]",
      status: 500,
    });
  }
}
