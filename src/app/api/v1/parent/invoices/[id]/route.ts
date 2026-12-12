import { NextResponse } from "next/server";

import { getAdminAccess } from "@/infrastructure/auth/get-admin-access";
import { createEducationInvoiceDownloadUrl } from "@/infrastructure/invoices/education-invoice-store";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await createSupabaseServerClient();
  if (!session) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const {
    data: { user },
  } = await session.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const admin = await getAdminAccess(session);

  try {
    const { id } = await context.params;
    const url = await createEducationInvoiceDownloadUrl({
      client: createServiceRoleClient(),
      invoiceId: id,
      requesterId: user.id,
      isAdmin: admin.authorized,
    });
    return NextResponse.redirect(url);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Fatura açılamadı." },
      { status: 403 },
    );
  }
}
