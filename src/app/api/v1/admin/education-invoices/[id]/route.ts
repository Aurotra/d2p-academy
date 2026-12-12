import { NextResponse } from "next/server";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import {
  assignEducationInvoice,
  createEducationInvoiceDownloadUrl,
  deleteEducationInvoice,
  sendPendingEducationInvoices,
} from "@/infrastructure/invoices/education-invoice-store";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as { parentId?: string };
    const parentId = body.parentId?.trim() ?? "";
    if (!parentId) {
      return NextResponse.json({ error: "Veli seçilmedi." }, { status: 400 });
    }

    await assignEducationInvoice({
      client: createServiceRoleClient(),
      invoiceId: id,
      parentId,
    });
    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Fatura bağlanamadı." },
      { status: 400 },
    );
  }
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const { id } = await context.params;
    const result = await sendPendingEducationInvoices({
      client: createServiceRoleClient(),
      invoiceId: id,
      onlyUnsent: false,
    });
    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Mail gönderilemedi." },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const { id } = await context.params;
    await deleteEducationInvoice({
      client: createServiceRoleClient(),
      invoiceId: id,
    });
    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Fatura silinemedi." },
      { status: 400 },
    );
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireAdminApiAccess();
  if (access.response) {
    return access.response;
  }

  try {
    const { id } = await context.params;
    const {
      data: { user },
    } = await access.client.auth.getUser();
    const url = await createEducationInvoiceDownloadUrl({
      client: createServiceRoleClient(),
      invoiceId: id,
      requesterId: user?.id ?? "",
      isAdmin: true,
    });
    return NextResponse.redirect(url);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Fatura açılamadı." },
      { status: 400 },
    );
  }
}
