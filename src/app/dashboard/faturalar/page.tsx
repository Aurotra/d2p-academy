import Link from "next/link";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";

export const dynamic = "force-dynamic";

interface InvoiceRow {
  id: string;
  original_filename: string;
  batch_label: string | null;
  detected_name: string | null;
  created_at: string;
}

export default async function ParentInvoicesPage() {
  const client = await createSupabaseServerClient();
  if (!client) {
    redirect("/login");
  }

  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data } = await client
    .from("education_invoices")
    .select("id, original_filename, batch_label, detected_name, created_at")
    .eq("parent_id", user.id)
    .eq("match_status", "matched")
    .order("created_at", { ascending: false });

  const invoices = (data ?? []) as InvoiceRow[];

  return (
    <section className="px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-document-primary">
          Veli paneli
        </p>
        <h1 className="mt-2 text-3xl font-black text-navy-950">Eğitim faturalarım</h1>
        <p className="mt-2 text-sm text-muted">
          Adınıza veya çocuğunuzun adına kesilen eğitim faturaları burada görünür.
        </p>

        <div className="mt-8 space-y-3">
          {invoices.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border-surface bg-white px-4 py-8 text-sm text-muted">
              Henüz görüntülenecek fatura yok.
            </p>
          ) : (
            invoices.map((invoice) => (
              <article
                key={invoice.id}
                className="flex flex-col gap-3 rounded-2xl border border-border-surface bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h2 className="font-bold text-navy-950">
                    {invoice.batch_label || "Eğitim faturası"}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {invoice.detected_name ? `${invoice.detected_name} · ` : ""}
                    {new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(
                      new Date(invoice.created_at),
                    )}
                  </p>
                </div>
                <a
                  href={`/api/v1/parent/invoices/${invoice.id}`}
                  className="inline-flex items-center justify-center rounded-xl bg-document-primary px-4 py-2.5 text-sm font-semibold text-white"
                >
                  PDF’yi aç
                </a>
              </article>
            ))
          )}
        </div>

        <Link href="/dashboard" className="mt-6 inline-flex text-sm font-semibold text-document-primary">
          Panele dön
        </Link>
      </div>
    </section>
  );
}
