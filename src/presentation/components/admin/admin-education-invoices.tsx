"use client";

import { useMemo, useState } from "react";

import type {
  EducationInvoiceRow,
  InvoiceParentOption,
} from "@/infrastructure/invoices/education-invoice-types";

const STATUS_LABEL = {
  matched: "Eşleşti",
  unmatched: "Eşleşmedi",
  ambiguous: "Birden fazla",
} as const;

function formatWhen(value: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date(value));
}

export function AdminEducationInvoices({
  initialInvoices,
  parents,
  loadError = null,
}: {
  initialInvoices: EducationInvoiceRow[];
  parents: InvoiceParentOption[];
  loadError?: string | null;
}) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [batchLabel, setBatchLabel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<Record<string, string>>({});

  const parentName = useMemo(() => {
    const map = new Map(parents.map((parent) => [parent.id, parent.fullName]));
    return (id: string | null) => (id ? map.get(id) ?? "Veli" : "—");
  }, [parents]);

  async function reload() {
    const response = await fetch("/api/v1/admin/education-invoices");
    const payload = (await response.json()) as {
      error?: string;
      data?: { invoices: EducationInvoiceRow[] };
    };
    if (!response.ok || !payload.data) {
      throw new Error(payload.error || "Liste yenilenemedi.");
    }
    setInvoices(payload.data.invoices);
  }

  async function uploadFiles(fileList: FileList | null) {
    const files = [...(fileList ?? [])];
    if (files.length === 0) return;
    setError(null);
    setNotice(null);
    setBusy("upload");
    let ok = 0;
    try {
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index]!;
        setProgress(`${index + 1} / ${files.length} · ${file.name}`);
        const body = new FormData();
        body.set("file", file);
        body.set("batchLabel", batchLabel);
        const response = await fetch("/api/v1/admin/education-invoices", {
          method: "POST",
          body,
        });
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        if (!response.ok) {
          throw new Error(payload?.error || `${file.name} yüklenemedi.`);
        }
        ok += 1;
      }
      await reload();
      setNotice(`${ok} fatura yüklendi. Eşleşmeyenleri listeden veliye bağlayın.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Yükleme durdu.");
      await reload().catch(() => undefined);
    } finally {
      setBusy(null);
      setProgress(null);
    }
  }

  async function assign(invoiceId: string) {
    const parentId = assignments[invoiceId];
    if (!parentId) {
      setError("Önce bir veli seçin.");
      return;
    }
    setBusy(invoiceId);
    setError(null);
    try {
      const response = await fetch(`/api/v1/admin/education-invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ parentId }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Bağlanamadı.");
      }
      await reload();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "Bağlanamadı.");
    } finally {
      setBusy(null);
    }
  }

  async function sendOne(invoiceId: string) {
    setBusy(invoiceId);
    setError(null);
    try {
      const response = await fetch(`/api/v1/admin/education-invoices/${invoiceId}`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        data?: { sent: number; failed: number };
      } | null;
      if (!response.ok || !payload?.data) {
        throw new Error(payload?.error || "Mail gönderilemedi.");
      }
      if (payload.data.failed > 0) {
        setError("Mail gönderilemedi. Satırdaki hata notuna bakın.");
      }
      await reload();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Mail gönderilemedi.");
    } finally {
      setBusy(null);
    }
  }

  async function removeInvoice(invoiceId: string) {
    setBusy(invoiceId);
    setError(null);
    try {
      const response = await fetch(`/api/v1/admin/education-invoices/${invoiceId}`, {
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Fatura silinemedi.");
      }
      await reload();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Fatura silinemedi.");
    } finally {
      setBusy(null);
    }
  }

  async function sendAllUnsent() {
    setBusy("send-all");
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/v1/admin/education-invoices/send", { method: "POST" });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        data?: { sent: number; failed: number; skipped: number };
      } | null;
      if (!response.ok || !payload?.data) {
        throw new Error(payload?.error || "Toplu mail gönderilemedi.");
      }
      setNotice(
        `${payload.data.sent} mail gönderildi. Başarısız: ${payload.data.failed}. Atlanan: ${payload.data.skipped}.`,
      );
      await reload();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Toplu mail gönderilemedi.");
    } finally {
      setBusy(null);
    }
  }

  const unsent = invoices.filter((invoice) => invoice.match_status === "matched" && !invoice.emailed_at).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-navy-950">Eğitim faturaları</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Mali müşavirden gelen PDF’leri toplu yükleyin. Sistem fatura metnindeki veya dosya
            adındaki ismi veli ve öğrenci profilleriyle eşleştirir. Eşleşen fatura velinin
            panelinde görünür.
          </p>
        </div>
        <button
          type="button"
          disabled={busy !== null || unsent === 0}
          onClick={() => void sendAllUnsent()}
          className="rounded-full bg-document-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy === "send-all" ? "Gönderiliyor…" : `Gönderilmeyenleri maille (${unsent})`}
        </button>
      </div>

      <section className="rounded-2xl border border-border-surface bg-white p-4 shadow-sm">
        <label className="block text-sm font-semibold text-navy-950">
          Eğitim / dönem adı
          <input
            value={batchLabel}
            onChange={(event) => setBatchLabel(event.target.value)}
            placeholder="Örn. Mart Discovery Camp"
            className="mt-1.5 w-full max-w-md rounded-xl border border-border-surface px-3 py-2.5 text-sm"
          />
        </label>
        <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full bg-navy-950 px-5 py-2.5 text-sm font-bold text-white">
          {busy === "upload" ? "Yükleniyor…" : "PDF’leri seç"}
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            disabled={busy !== null}
            className="sr-only"
            onChange={(event) => {
              void uploadFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
        {progress ? <p className="mt-3 text-sm text-muted">{progress}</p> : null}
      </section>

      {loadError ? (
        <p role="alert" className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
          {loadError} Supabase SQL editöründe `20250613000100_education_invoices.sql` dosyasını çalıştırın.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>
      ) : null}

      <div className="space-y-3">
        {invoices.length === 0 ? (
          <p className="text-sm text-muted">Henüz fatura yok.</p>
        ) : (
          invoices.map((invoice) => (
            <article key={invoice.id} className="rounded-2xl border border-border-surface bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-navy-950">{invoice.original_filename}</p>
                  <p className="mt-1 text-sm text-muted">
                    {invoice.batch_label ? `${invoice.batch_label} · ` : ""}
                    {formatWhen(invoice.created_at)}
                  </p>
                  <p className="mt-1 text-sm text-navy-950">
                    {STATUS_LABEL[invoice.match_status]}
                    {invoice.detected_name ? ` · ${invoice.detected_name}` : ""}
                    {invoice.parent_id ? ` · ${parentName(invoice.parent_id)}` : ""}
                    {invoice.recipient_email ? ` · ${invoice.recipient_email}` : ""}
                  </p>
                  {invoice.match_note ? (
                    <p className="mt-1 text-xs text-muted">{invoice.match_note}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-muted">
                    Mail: {invoice.emailed_at ? formatWhen(invoice.emailed_at) : "gönderilmedi"}
                    {invoice.email_error ? ` · ${invoice.email_error}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`/api/v1/admin/education-invoices/${invoice.id}`}
                    className="rounded-full border border-border-surface px-3 py-1.5 text-xs font-semibold"
                  >
                    PDF
                  </a>
                  {invoice.match_status === "matched" ? (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void sendOne(invoice.id)}
                      className="rounded-full border border-border-surface px-3 py-1.5 text-xs font-semibold"
                    >
                      {invoice.emailed_at ? "Yeniden maille" : "Mail gönder"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void removeInvoice(invoice.id)}
                    className="rounded-full border border-border-surface px-3 py-1.5 text-xs font-semibold text-primary"
                  >
                    Sil
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <select
                  value={assignments[invoice.id] ?? invoice.parent_id ?? ""}
                  onChange={(event) =>
                    setAssignments((current) => ({ ...current, [invoice.id]: event.target.value }))
                  }
                  className="w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                >
                  <option value="">Veli seç</option>
                  {parents.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.fullName}
                      {parent.email ? ` · ${parent.email}` : " · e-posta yok"}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void assign(invoice.id)}
                  className="rounded-full bg-navy-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Veliye bağla
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
