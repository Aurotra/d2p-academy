import "server-only";

import { cache } from "react";

import { getAdminAccess } from "@/infrastructure/auth/get-admin-access";
import {
  parseMaintenanceSettings,
  type MaintenanceSettings,
} from "@/infrastructure/settings/parse-maintenance-settings";
import { createSupabasePublicClient } from "@/infrastructure/supabase/create-public-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { MAINTENANCE_SETTING_KEY } from "@/shared/constants/maintenance";

export const getMaintenanceSettings = cache(async (): Promise<MaintenanceSettings> => {
  const client = createSupabasePublicClient();
  if (!client) {
    return parseMaintenanceSettings(null);
  }

  const { data, error } = await client
    .from("site_settings")
    .select("value")
    .eq("key", MAINTENANCE_SETTING_KEY)
    .maybeSingle();

  if (error) {
    console.error("[maintenance settings]", error.message);
    return parseMaintenanceSettings(null);
  }

  return parseMaintenanceSettings(data?.value);
});

export const currentUserIsAdmin = cache(async (): Promise<boolean> => {
  const client = await createSupabaseServerClient();
  if (!client) {
    return false;
  }

  const access = await getAdminAccess(client);
  return access.authorized;
});

export async function getMaintenanceChromeState(): Promise<{
  compactPublicChrome: boolean;
  adminMaintenanceBanner: boolean;
}> {
  const settings = await getMaintenanceSettings();
  if (!settings.enabled) {
    return { compactPublicChrome: false, adminMaintenanceBanner: false };
  }

  const isAdmin = await currentUserIsAdmin();
  return {
    compactPublicChrome: !isAdmin,
    adminMaintenanceBanner: isAdmin,
  };
}
