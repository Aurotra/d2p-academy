import { redirect } from "next/navigation";

import { getAdminAccess } from "@/infrastructure/auth/get-admin-access";
import {
  listEducationInvoices,
  listInvoiceParents,
} from "@/infrastructure/invoices/education-invoice-store";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { AdminEducationInvoices } from "@/presentation/components/admin/admin-education-invoices";

export const dynamic = "force-dynamic";

export default async function AdminEducationInvoicesPage() {
  const session = await createSupabaseServerClient();
  if (!session) {
    redirect("/login");
  }

  const access = await getAdminAccess(session);
  if (!access.authorized) {
    redirect("/login");
  }

  let invoices: Awaited<ReturnType<typeof listEducationInvoices>> = [];
  let parents: Awaited<ReturnType<typeof listInvoiceParents>> = [];
  let loadError: string | null = null;
  try {
    const client = createServiceRoleClient();
    [invoices, parents] = await Promise.all([
      listEducationInvoices(client),
      listInvoiceParents(client),
    ]);
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Faturalar okunamadı.";
  }

  return (
    <AdminEducationInvoices initialInvoices={invoices} parents={parents} loadError={loadError} />
  );
}
