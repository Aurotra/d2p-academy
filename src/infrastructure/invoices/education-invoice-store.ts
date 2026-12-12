import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { extractPdfText } from "@/infrastructure/invoices/extract-pdf-text";
import {
  matchInvoiceToProfile,
  type InvoiceMatchCandidate,
} from "@/infrastructure/invoices/match-invoice-name";
import { sendEducationInvoiceEmail } from "@/infrastructure/invoices/send-education-invoice-email";
import type {
  EducationInvoiceRow,
  InvoiceParentOption,
} from "@/infrastructure/invoices/education-invoice-types";

const BUCKET = "education-invoices";

export type { EducationInvoiceRow, InvoiceParentOption };

async function loadCandidates(client: SupabaseClient): Promise<InvoiceMatchCandidate[]> {
  const { data, error } = await client
    .from("profiles")
    .select("id, full_name, email, role, parent_id")
    .in("role", ["parent", "student"])
    .not("full_name", "is", null)
    .limit(5000);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? [])
    .filter((row) => row.role === "parent" || row.role === "student")
    .map((row) => ({
      id: row.id,
      fullName: row.full_name ?? "",
      email: row.email,
      role: row.role as "parent" | "student",
      parentId: row.parent_id,
    }));
}

export async function listInvoiceParents(client: SupabaseClient): Promise<InvoiceParentOption[]> {
  const { data, error } = await client
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "parent")
    .order("full_name", { ascending: true })
    .limit(2000);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    fullName: row.full_name ?? "Veli",
    email: row.email,
  }));
}

export async function listEducationInvoices(client: SupabaseClient): Promise<EducationInvoiceRow[]> {
  const { data, error } = await client
    .from("education_invoices")
    .select(
      "id, storage_path, original_filename, batch_label, detected_name, parent_id, matched_profile_id, recipient_email, match_status, match_note, emailed_at, email_error, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(300);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as EducationInvoiceRow[];
}

export async function ingestEducationInvoice(input: {
  client: SupabaseClient;
  fileName: string;
  bytes: Uint8Array;
  batchLabel: string | null;
  uploadedBy: string | null;
}): Promise<EducationInvoiceRow> {
  if (!input.fileName.toLowerCase().endsWith(".pdf")) {
    throw new Error("Yalnızca PDF yüklenebilir.");
  }
  if (input.bytes.byteLength > 8 * 1024 * 1024) {
    throw new Error("PDF 8 MB sınırını aşıyor.");
  }

  const candidates = await loadCandidates(input.client);
  let pdfText = "";
  try {
    pdfText = await extractPdfText(input.bytes);
  } catch (error) {
    console.error("[education invoice] pdf text", error);
  }

  const match = matchInvoiceToProfile({
    pdfText,
    fileName: input.fileName,
    candidates,
  });

  const storagePath = `${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await input.client.storage.from(BUCKET).upload(storagePath, input.bytes, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data, error } = await input.client
    .from("education_invoices")
    .insert({
      storage_path: storagePath,
      original_filename: input.fileName.slice(0, 180),
      batch_label: input.batchLabel,
      detected_name: match.detectedName,
      parent_id: match.parentId,
      matched_profile_id: match.matchedProfileId,
      recipient_email: match.recipientEmail,
      match_status: match.status,
      match_note: match.note,
      uploaded_by: input.uploadedBy,
    })
    .select(
      "id, storage_path, original_filename, batch_label, detected_name, parent_id, matched_profile_id, recipient_email, match_status, match_note, emailed_at, email_error, created_at",
    )
    .single();

  if (error || !data) {
    await input.client.storage.from(BUCKET).remove([storagePath]);
    throw new Error(error?.message || "Fatura kaydı oluşturulamadı.");
  }

  return data as EducationInvoiceRow;
}

export async function assignEducationInvoice(input: {
  client: SupabaseClient;
  invoiceId: string;
  parentId: string;
}): Promise<void> {
  const { data: parent, error: parentError } = await input.client
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", input.parentId)
    .maybeSingle();

  if (parentError || !parent || parent.role !== "parent") {
    throw new Error("Veli hesabı bulunamadı.");
  }

  const email = parent.email?.trim() || null;
  const { error } = await input.client
    .from("education_invoices")
    .update({
      parent_id: parent.id,
      matched_profile_id: parent.id,
      detected_name: parent.full_name,
      recipient_email: email,
      match_status: email ? "matched" : "unmatched",
      match_note: email ? "Elle veliye bağlandı." : "Veli seçildi ama e-posta yok.",
      email_error: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.invoiceId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function sendPendingEducationInvoices(input: {
  client: SupabaseClient;
  onlyUnsent?: boolean;
  invoiceId?: string;
}): Promise<{ sent: number; failed: number; skipped: number }> {
  let query = input.client
    .from("education_invoices")
    .select(
      "id, storage_path, original_filename, batch_label, detected_name, recipient_email, match_status, emailed_at",
    )
    .eq("match_status", "matched")
    .not("recipient_email", "is", null)
    .order("created_at", { ascending: true })
    .limit(40);

  if (input.invoiceId) {
    query = query.eq("id", input.invoiceId);
  } else if (input.onlyUnsent !== false) {
    query = query.is("emailed_at", null);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const row of data ?? []) {
    const email = row.recipient_email?.trim();
    if (!email) {
      skipped += 1;
      continue;
    }

    try {
      const downloaded = await input.client.storage.from(BUCKET).download(row.storage_path);
      if (downloaded.error || !downloaded.data) {
        throw new Error(downloaded.error?.message || "PDF indirilemedi.");
      }
      const buffer = Buffer.from(await downloaded.data.arrayBuffer());
      await sendEducationInvoiceEmail({
        to: email,
        parentName: row.detected_name || "Veli",
        batchLabel: row.batch_label,
        fileName: row.original_filename || "fatura.pdf",
        pdfBase64: buffer.toString("base64"),
      });
      await input.client
        .from("education_invoices")
        .update({
          emailed_at: new Date().toISOString(),
          email_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
      sent += 1;
    } catch (sendError) {
      failed += 1;
      const message = sendError instanceof Error ? sendError.message : "Mail gönderilemedi.";
      await input.client
        .from("education_invoices")
        .update({
          email_error: message.slice(0, 400),
          updated_at: new Date().toISOString(),
        })
        .eq("id", row.id);
    }
  }

  return { sent, failed, skipped };
}

export async function deleteEducationInvoice(input: {
  client: SupabaseClient;
  invoiceId: string;
}): Promise<void> {
  const { data, error } = await input.client
    .from("education_invoices")
    .select("storage_path")
    .eq("id", input.invoiceId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Fatura bulunamadı.");
  }

  await input.client.storage.from(BUCKET).remove([data.storage_path]);
  const removed = await input.client.from("education_invoices").delete().eq("id", input.invoiceId);
  if (removed.error) {
    throw new Error(removed.error.message);
  }
}

export async function createEducationInvoiceDownloadUrl(input: {
  client: SupabaseClient;
  invoiceId: string;
  requesterId: string;
  isAdmin: boolean;
}): Promise<string> {
  const { data, error } = await input.client
    .from("education_invoices")
    .select("storage_path, parent_id")
    .eq("id", input.invoiceId)
    .maybeSingle();

  if (error || !data) {
    throw new Error("Fatura bulunamadı.");
  }
  if (!input.isAdmin && data.parent_id !== input.requesterId) {
    throw new Error("Bu faturayı görüntüleme yetkiniz yok.");
  }

  const signed = await input.client.storage.from(BUCKET).createSignedUrl(data.storage_path, 60);
  if (signed.error || !signed.data?.signedUrl) {
    throw new Error(signed.error?.message || "İndirme bağlantısı oluşturulamadı.");
  }
  return signed.data.signedUrl;
}
