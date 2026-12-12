import { NextResponse } from "next/server";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import {
  ingestEducationInvoice,
  listEducationInvoices,
  listInvoiceParents,
} from "@/infrastructure/invoices/education-invoice-store";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";

export const maxDuration = 60;

export async function GET() {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const client = createServiceRoleClient();
    const [invoices, parents] = await Promise.all([
      listEducationInvoices(client),
      listInvoiceParents(client),
    ]);
    return NextResponse.json({ data: { invoices, parents } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Faturalar alınamadı." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    const batchLabel = String(form.get("batchLabel") ?? "").trim() || null;
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "PDF seçilmedi." }, { status: 400 });
    }

    const {
      data: { user },
    } = await access.client.auth.getUser();
    const client = createServiceRoleClient();
    const invoice = await ingestEducationInvoice({
      client,
      fileName: file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
      batchLabel,
      uploadedBy: user?.id ?? null,
    });

    return NextResponse.json({ data: invoice }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Fatura yüklenemedi." },
      { status: 400 },
    );
  }
}
