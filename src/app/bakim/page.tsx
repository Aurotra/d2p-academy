import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { currentUserIsAdmin, getMaintenanceSettings } from "@/infrastructure/settings/get-maintenance-settings";
import { MaintenanceLanding } from "@/presentation/components/maintenance/maintenance-landing";
import { NO_INDEX_METADATA } from "@/shared/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Bakım çalışması",
};

export default async function MaintenancePreviewPage() {
  const settings = await getMaintenanceSettings();
  const isAdmin = await currentUserIsAdmin();

  if (!settings.enabled && !isAdmin) {
    redirect("/");
  }

  return <MaintenanceLanding message={settings.message} />;
}
