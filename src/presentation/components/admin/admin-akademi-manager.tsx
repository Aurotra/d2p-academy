"use client";

import { useMemo, useState } from "react";

import type { FennecPaymentStatus, FennecShippingStatus } from "@/core/domain/fennec-order";
import { formatTryCentsDisplay } from "@/core/domain/payment";
import type { AdminFennecOrderDto } from "@/infrastructure/fennec/admin-fennec-order";

type LessonRow = {
  id: string;
  week_number: number;
  sort_order: number;
  title: string;
  booklet_pages: string | null;
  description: string | null;
  lesson_videos:
    | { id: string; youtube_video_id: string }
    | { id: string; youtube_video_id: string }[]
    | null;
  lesson_checklist_items:
    | Array<{ id: string; sort_order: number; label: string }>
    | null;
};

const PAYMENT_LABELS: Record<FennecPaymentStatus, string> = {
  pending: "Ödeme bekliyor",
  paid: "Ödendi",
  failed: "Başarısız",
  refunded: "İade",
  cancelled: "İptal",
  admin_review: "Admin inceleme",
};

const SHIPPING_OPTIONS: Array<{ value: FennecShippingStatus; label: string }> = [
  { value: "preparing", label: "Hazırlanıyor" },
  { value: "shipped", label: "Kargoda" },
  { value: "delivered", label: "Teslim edildi" },
];

function videoIdOf(lesson: LessonRow): string {
  const video = Array.isArray(lesson.lesson_videos)
    ? lesson.lesson_videos[0]
    : lesson.lesson_videos;
  return video?.youtube_video_id ?? "";
}

function checklistText(lesson: LessonRow): string {
  return (lesson.lesson_checklist_items ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item) => item.label)
    .join("\n");
}

export function AdminAkademiManager({
  initialOrders,
  initialLessons,
}: {
  initialOrders: AdminFennecOrderDto[];
  initialLessons: LessonRow[];
}) {
  const [tab, setTab] = useState<"orders" | "lessons">("orders");
  const [orders, setOrders] = useState(initialOrders);
  const [lessons, setLessons] = useState(initialLessons);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [printOrderId, setPrintOrderId] = useState<string | null>(null);

  const [newLesson, setNewLesson] = useState({
    weekNumber: 1,
    sortOrder: 1,
    title: "",
    bookletPages: "",
    description: "",
    youtubeVideoId: "",
    checklistLabels: "",
  });

  const printOrder = useMemo(
    () => orders.find((item) => item.order.id === printOrderId) ?? null,
    [orders, printOrderId],
  );

  async function reloadOrders() {
    const response = await fetch("/api/v1/admin/fennec-orders");
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      data?: AdminFennecOrderDto[];
    } | null;
    if (!response.ok) {
      throw new Error(payload?.error || "Siparişler yüklenemedi.");
    }
    setOrders(payload?.data ?? []);
  }

  async function reloadLessons() {
    const response = await fetch("/api/v1/admin/fennec-lessons");
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      data?: LessonRow[];
    } | null;
    if (!response.ok) {
      throw new Error(payload?.error || "Dersler yüklenemedi.");
    }
    setLessons(payload?.data ?? []);
  }

  async function patchOrder(
    orderId: string,
    patch: {
      shippingStatus?: FennecShippingStatus;
      cargoCompany?: string;
      cargoTrackingCode?: string;
      adminNote?: string;
    },
  ) {
    setSavingId(orderId);
    setError(null);
    try {
      const response = await fetch("/api/v1/admin/fennec-orders", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderId, ...patch }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        data?: AdminFennecOrderDto;
      } | null;
      if (!response.ok || !payload?.data) {
        throw new Error(payload?.error || "Güncellenemedi.");
      }
      setOrders((current) =>
        current.map((item) => (item.order.id === orderId ? payload.data! : item)),
      );
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Güncellenemedi.");
    } finally {
      setSavingId(null);
    }
  }

  async function revokeOrder(orderId: string) {
    if (!window.confirm("Erişimi kapatıp kaydı iptal etmek istiyor musunuz?")) {
      return;
    }
    setSavingId(orderId);
    setError(null);
    try {
      const response = await fetch(`/api/v1/admin/fennec-orders/${orderId}/revoke`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "İade/erişim kapatılamadı.");
      }
      await reloadOrders();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "İade/erişim kapatılamadı.");
    } finally {
      setSavingId(null);
    }
  }

  async function createLesson() {
    setSavingId("new-lesson");
    setError(null);
    try {
      const response = await fetch("/api/v1/admin/fennec-lessons", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          weekNumber: newLesson.weekNumber,
          sortOrder: newLesson.sortOrder,
          title: newLesson.title,
          bookletPages: newLesson.bookletPages,
          description: newLesson.description,
          youtubeVideoId: newLesson.youtubeVideoId,
          checklistLabels: newLesson.checklistLabels
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Ders oluşturulamadı.");
      }
      setNewLesson({
        weekNumber: 1,
        sortOrder: 1,
        title: "",
        bookletPages: "",
        description: "",
        youtubeVideoId: "",
        checklistLabels: "",
      });
      await reloadLessons();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Ders oluşturulamadı.");
    } finally {
      setSavingId(null);
    }
  }

  async function saveLesson(lesson: LessonRow, youtubeVideoId: string, checklistLabels: string) {
    setSavingId(lesson.id);
    setError(null);
    try {
      const response = await fetch(`/api/v1/admin/fennec-lessons/${lesson.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: lesson.title,
          bookletPages: lesson.booklet_pages,
          description: lesson.description,
          weekNumber: lesson.week_number,
          sortOrder: lesson.sort_order,
          youtubeVideoId,
          checklistLabels: checklistLabels
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Ders güncellenemedi.");
      }
      await reloadLessons();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Ders güncellenemedi.");
    } finally {
      setSavingId(null);
    }
  }

  async function deleteLesson(lessonId: string) {
    if (!window.confirm("Bu dersi silmek istiyor musunuz?")) {
      return;
    }
    setSavingId(lessonId);
    setError(null);
    try {
      const response = await fetch(`/api/v1/admin/fennec-lessons/${lessonId}`, {
        method: "DELETE",
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Ders silinemedi.");
      }
      await reloadLessons();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Ders silinemedi.");
    } finally {
      setSavingId(null);
    }
  }

  function printLabel(orderId: string) {
    setPrintOrderId(orderId);
    window.setTimeout(() => window.print(), 50);
  }

  return (
    <div className="space-y-5">
      <div className="no-print">
        <h1 className="text-2xl font-black text-navy-950">Fennec Akademi</h1>
        <p className="mt-1 text-sm text-muted">
          Kit siparişleri, kargo etiketleri, erişim iptali ve ders/video yönetimi.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              tab === "orders"
                ? "bg-document-primary text-white"
                : "border border-border-surface bg-white text-navy-950"
            }`}
          >
            Siparişler
          </button>
          <button
            type="button"
            onClick={() => setTab("lessons")}
            className={`rounded-full px-4 py-2 text-sm font-bold ${
              tab === "lessons"
                ? "bg-document-primary text-white"
                : "border border-border-surface bg-white text-navy-950"
            }`}
          >
            Dersler
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="no-print rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
          {error}
        </p>
      ) : null}

      {tab === "orders" ? (
        <div className="no-print space-y-4">
          {orders.length === 0 ? (
            <p className="text-sm text-muted">Henüz Fennec siparişi yok.</p>
          ) : (
            orders.map((item) => (
              <article
                key={item.order.id}
                className="rounded-2xl border border-border-surface bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-black text-navy-950">{item.order.orderNumber}</p>
                    <p className="mt-1 text-sm text-muted">
                      {item.kitLabel} · {formatTryCentsDisplay(item.order.amountTryCents)}
                    </p>
                    <p className="mt-1 text-sm text-navy-950">
                      Veli: {item.buyerName ?? "—"} ({item.buyerEmail ?? "—"})
                    </p>
                    <p className="text-sm text-navy-950">
                      Öğrenci: {item.studentName ?? "—"}
                      {item.studentUsername ? ` (@${item.studentUsername})` : ""}
                    </p>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
                      {PAYMENT_LABELS[item.order.paymentStatus]} · Erişim{" "}
                      {item.order.accessGranted ? "açık" : "kapalı"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => printLabel(item.order.id)}
                      className="rounded-full border border-border-surface px-3 py-1.5 text-xs font-semibold"
                    >
                      Kargo etiketi
                    </button>
                    {item.order.accessGranted ? (
                      <button
                        type="button"
                        disabled={savingId === item.order.id}
                        onClick={() => void revokeOrder(item.order.id)}
                        className="rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary disabled:opacity-60"
                      >
                        İade / erişimi kapat
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <label className="block text-xs font-semibold text-navy-950">
                    Kargo durumu
                    <select
                      value={item.order.shippingStatus}
                      disabled={savingId === item.order.id}
                      onChange={(event) =>
                        void patchOrder(item.order.id, {
                          shippingStatus: event.target.value as FennecShippingStatus,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                    >
                      {SHIPPING_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-navy-950">
                    Kargo firması
                    <input
                      defaultValue={item.order.cargoCompany ?? ""}
                      disabled={savingId === item.order.id}
                      onBlur={(event) =>
                        void patchOrder(item.order.id, {
                          cargoCompany: event.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-navy-950">
                    Takip kodu
                    <input
                      defaultValue={item.order.cargoTrackingCode ?? ""}
                      disabled={savingId === item.order.id}
                      onBlur={(event) =>
                        void patchOrder(item.order.id, {
                          cargoTrackingCode: event.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <p className="mt-3 text-xs text-muted">
                  Teslimat: {item.order.shippingRecipientName} · {item.order.shippingPhone} ·{" "}
                  {item.order.shippingAddress}, {item.order.shippingDistrict}{" "}
                  {item.order.shippingCity}
                  {item.order.shippingPostalCode ? ` ${item.order.shippingPostalCode}` : ""}
                </p>
              </article>
            ))
          )}
        </div>
      ) : (
        <div className="no-print space-y-4">
          <section className="rounded-2xl border border-border-surface bg-white p-4">
            <h2 className="text-sm font-black text-navy-950">Yeni ders</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                Hafta
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={newLesson.weekNumber}
                  onChange={(event) =>
                    setNewLesson((prev) => ({
                      ...prev,
                      weekNumber: Number(event.target.value) || 1,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold">
                Sıra
                <input
                  type="number"
                  min={1}
                  value={newLesson.sortOrder}
                  onChange={(event) =>
                    setNewLesson((prev) => ({
                      ...prev,
                      sortOrder: Number(event.target.value) || 1,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold sm:col-span-2">
                Başlık
                <input
                  value={newLesson.title}
                  onChange={(event) =>
                    setNewLesson((prev) => ({ ...prev, title: event.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold sm:col-span-2">
                YouTube video ID
                <input
                  value={newLesson.youtubeVideoId}
                  onChange={(event) =>
                    setNewLesson((prev) => ({ ...prev, youtubeVideoId: event.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-semibold sm:col-span-2">
                Kontrol listesi (satır satır)
                <textarea
                  rows={4}
                  value={newLesson.checklistLabels}
                  onChange={(event) =>
                    setNewLesson((prev) => ({ ...prev, checklistLabels: event.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={savingId === "new-lesson"}
              onClick={() => void createLesson()}
              className="mt-3 rounded-full bg-document-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
            >
              Dersi ekle
            </button>
          </section>

          {lessons.map((lesson) => (
            <LessonEditor
              key={lesson.id}
              lesson={lesson}
              saving={savingId === lesson.id}
              onSave={(youtubeVideoId, checklistLabels) =>
                void saveLesson(lesson, youtubeVideoId, checklistLabels)
              }
              onDelete={() => void deleteLesson(lesson.id)}
            />
          ))}
        </div>
      )}

      {printOrder ? (
        <div className="cargo-label-print-root hidden print:block">
          <p className="text-xs font-semibold uppercase tracking-[0.16em]">D2P Academy · Kargo</p>
          <h2 className="mt-2 text-2xl font-black">{printOrder.order.shippingRecipientName}</h2>
          <p className="mt-2 text-base">{printOrder.order.shippingPhone}</p>
          <p className="mt-4 text-base leading-7">
            {printOrder.order.shippingAddress}
            <br />
            {printOrder.order.shippingDistrict} / {printOrder.order.shippingCity}
            {printOrder.order.shippingPostalCode
              ? ` ${printOrder.order.shippingPostalCode}`
              : ""}
          </p>
          <p className="mt-6 text-sm font-semibold">
            Sipariş: {printOrder.order.orderNumber} · {printOrder.kitLabel}
          </p>
          <p className="mt-1 text-sm">Öğrenci: {printOrder.studentName ?? "—"}</p>
        </div>
      ) : null}
    </div>
  );
}

function LessonEditor({
  lesson,
  saving,
  onSave,
  onDelete,
}: {
  lesson: LessonRow;
  saving: boolean;
  onSave: (youtubeVideoId: string, checklistLabels: string) => void;
  onDelete: () => void;
}) {
  const [youtubeVideoId, setYoutubeVideoId] = useState(videoIdOf(lesson));
  const [checklistLabels, setChecklistLabels] = useState(checklistText(lesson));

  return (
    <article className="rounded-2xl border border-border-surface bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {lesson.week_number}. hafta · sıra {lesson.sort_order}
          </p>
          <h3 className="mt-1 text-base font-bold text-navy-950">{lesson.title}</h3>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Sil
        </button>
      </div>
      <label className="mt-3 block text-xs font-semibold">
        YouTube video ID
        <input
          value={youtubeVideoId}
          onChange={(event) => setYoutubeVideoId(event.target.value)}
          className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
        />
      </label>
      <label className="mt-3 block text-xs font-semibold">
        Kontrol listesi
        <textarea
          rows={4}
          value={checklistLabels}
          onChange={(event) => setChecklistLabels(event.target.value)}
          className="mt-1 w-full rounded-xl border border-border-surface px-3 py-2 text-sm"
        />
      </label>
      <button
        type="button"
        disabled={saving}
        onClick={() => onSave(youtubeVideoId, checklistLabels)}
        className="mt-3 rounded-full bg-document-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
      >
        Kaydet
      </button>
    </article>
  );
}
