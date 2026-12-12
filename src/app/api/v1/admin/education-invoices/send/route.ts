import { NextResponse } from "next/server";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import { sendPendingEducationInvoices } from "@/infrastructure/invoices/education-invoice-store";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";

export const maxDuration = 60;

export async function POST() {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const result = await sendPendingEducationInvoices({
      client: createServiceRoleClient(),
      onlyUnsent: true,
    });
    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Mailler gönderilemedi." },
      { status: 400 },
    );
  }
}
