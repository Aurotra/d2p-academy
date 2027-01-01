import { parseMaintenanceSettings, type MaintenanceSettings } from "@/infrastructure/settings/parse-maintenance-settings";
import { MAINTENANCE_SETTING_KEY } from "@/shared/constants/maintenance";

/** Edge-safe reader for middleware. Fail-open: missing/error means maintenance stays off. */
export async function fetchMaintenanceSettingsEdge(): Promise<MaintenanceSettings> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return parseMaintenanceSettings(null);
  }

  try {
    const response = await fetch(
      `${url}/rest/v1/site_settings?key=eq.${encodeURIComponent(MAINTENANCE_SETTING_KEY)}&select=value`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return parseMaintenanceSettings(null);
    }

    const rows = (await response.json()) as Array<{ value?: unknown }>;
    return parseMaintenanceSettings(rows[0]?.value);
  } catch {
    return parseMaintenanceSettings(null);
  }
}
