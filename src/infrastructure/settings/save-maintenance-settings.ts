import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  normalizeMaintenanceMessage,
  parseMaintenanceSettings,
  type MaintenanceSettings,
} from "@/infrastructure/settings/parse-maintenance-settings";
import { MAINTENANCE_SETTING_KEY } from "@/shared/constants/maintenance";

export async function saveMaintenanceSettings(
  client: SupabaseClient,
  input: { enabled: boolean; message?: string | null; updatedBy: string },
): Promise<MaintenanceSettings> {
  const next = parseMaintenanceSettings({
    enabled: input.enabled,
    message: normalizeMaintenanceMessage(input.message),
  });

  const { error } = await client.from("site_settings").upsert(
    {
      key: MAINTENANCE_SETTING_KEY,
      value: {
        enabled: next.enabled,
        message: next.message,
      },
      updated_at: new Date().toISOString(),
      updated_by: input.updatedBy,
    },
    { onConflict: "key" },
  );

  if (error) {
    throw new Error("Bakım modu ayarı kaydedilemedi.");
  }

  return next;
}
