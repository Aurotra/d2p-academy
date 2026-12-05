"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import type {
  EventParticipantRoster,
  EventRosterOption,
} from "@/infrastructure/enrollments/fetch-event-participant-roster";
import { Button } from "@/presentation/components/ui/button";

function formatEventWhen(value: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date(value));
}

function formatOptionLabel(option: EventRosterOption): string {
  const when = new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(new Date(option.startAt));
  return `${option.title} · ${when}`;
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadCsv(roster: EventParticipantRoster) {
  const header = [
    "No",
    "Çocuk",
    "Cinsiyet",
    "Sınıf",
    "Okul",
    "İlçe",
    "Veli",
    "Veli telefon",
    "Veli e-posta",
    "Sağlık notu",
    "Kullanıcı adı",
  ];
  const lines = [
    header.join(","),
    ...roster.rows.map((row, index) =>
      [
        String(index + 1),
        row.childName,
        row.genderLabel,
        row.gradeLabel,
        row.schoolName,
        row.cityDistrict,
        row.parentName,
        row.parentPhone,
        row.parentEmail ?? "",
        row.healthNote ?? "",
        row.username ?? "",
      ]
        .map(csvEscape)
        .join(","),
    ),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `katilimci-listesi-${stamp}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function AdminParticipantRoster({
  events,
  selectedEventId,
  roster,
}: {
  events: EventRosterOption[];
  selectedEventId: string | null;
  roster: EventParticipantRoster | null;
}) {
  const router = useRouter();
  const [eventId, setEventId] = useState(selectedEventId ?? "");

  const missingPhoneCount = useMemo(
    () => roster?.rows.filter((row) => !row.parentPhone || row.parentPhone === "—").length ?? 0,
    [roster],
  );

  function openEvent(nextId: string) {
    setEventId(nextId);
    if (!nextId) {
      router.push("/admin/katilimci-listesi");
      return;
    }
    router.push(`/admin/katilimci-listesi?event_id=${encodeURIComponent(nextId)}`);
  }

  return (
    <div className="space-y-6">
      <div className="no-print rounded-[1.75rem] border border-border-surface bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-document-primary">
          Acil durum / katılımcı listesi
        </p>
        <h1 className="mt-2 text-2xl font-bold text-navy-950">Eğitim katılımcı listesi</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
          Eğitime giderken yanınızda basabileceğiniz veli iletişim listesi. Çocuk adı, cinsiyet,
          sınıf, okul, veli adı, telefon ve varsa sağlık notu buradan çıkar.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block min-w-0 flex-1 text-sm font-semibold text-navy-950">
            Etkinlik
            <select
              className="mt-2 w-full rounded-xl border border-border-surface bg-white px-3 py-2.5 text-sm font-medium text-navy-950"
              value={eventId}
              onChange={(event) => openEvent(event.target.value)}
            >
              <option value="">Etkinlik seçin</option>
              {events.map((option) => (
                <option key={option.id} value={option.id}>
                  {formatOptionLabel(option)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => window.print()}
              disabled={!roster || roster.rows.length === 0}
            >
              Yazdır / PDF
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => roster && downloadCsv(roster)}
              disabled={!roster || roster.rows.length === 0}
            >
              CSV indir
            </Button>
            {selectedEventId ? (
              <Link
                href={`/admin/enrollments?event_id=${encodeURIComponent(selectedEventId)}`}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border-surface bg-white px-4 text-sm font-semibold text-navy-950"
              >
                Kayıtlara git
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {!selectedEventId ? (
        <p className="rounded-2xl border border-dashed border-border-surface bg-white px-5 py-8 text-center text-sm text-muted">
          Listeyi görmek için yukarıdan bir etkinlik seçin.
        </p>
      ) : !roster ? (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          Etkinlik bulunamadı.
        </p>
      ) : (
        <div className="roster-print-root space-y-4">
          <div className="rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-subtle">
                  D2P Academy · Acil durum listesi
                </p>
                <h2 className="mt-1 text-xl font-bold text-navy-950">{roster.eventTitle}</h2>
                <p className="mt-1 text-sm text-muted">{formatEventWhen(roster.eventStartAt)}</p>
                {roster.eventLocation ? (
                  <p className="mt-1 text-sm text-muted">{roster.eventLocation}</p>
                ) : null}
              </div>
              <div className="text-right text-sm text-navy-950">
                <p className="font-semibold">{roster.rows.length} katılımcı</p>
                {missingPhoneCount > 0 ? (
                  <p className="mt-1 text-amber-800">{missingPhoneCount} telefonsuz kayıt</p>
                ) : (
                  <p className="mt-1 text-emerald-800">Tüm kayıtlarda telefon var</p>
                )}
              </div>
            </div>
          </div>

          {roster.rows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border-surface bg-white px-5 py-8 text-center text-sm text-muted">
              Bu etkinlikte kayıtlı / katılan öğrenci yok.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-[1.5rem] border border-border-surface bg-white shadow-sm">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-border-surface bg-surface-section/70 text-xs uppercase tracking-wide text-subtle">
                  <tr>
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Çocuk</th>
                    <th className="px-3 py-3">Cinsiyet</th>
                    <th className="px-3 py-3">Sınıf</th>
                    <th className="px-3 py-3">Okul</th>
                    <th className="px-3 py-3">Veli</th>
                    <th className="px-3 py-3">Telefon</th>
                    <th className="px-3 py-3">Sağlık / not</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.rows.map((row, index) => (
                    <tr key={row.enrollmentId} className="border-b border-border-surface last:border-0">
                      <td className="px-3 py-3 font-semibold text-subtle">{index + 1}</td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-navy-950">{row.childName}</p>
                        <p className="text-xs text-subtle">
                          {row.cityDistrict}
                          {row.username ? ` · @${row.username}` : ""}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-navy-950">{row.genderLabel}</td>
                      <td className="px-3 py-3 text-navy-950">{row.gradeLabel}</td>
                      <td className="px-3 py-3 text-navy-950">{row.schoolName}</td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-navy-950">{row.parentName}</p>
                        {row.parentEmail ? (
                          <p className="text-xs text-subtle">{row.parentEmail}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3">
                        {row.parentPhone !== "—" ? (
                          <a
                            href={`tel:${row.parentPhone.replace(/\s+/g, "")}`}
                            className="font-semibold text-document-primary hover:underline"
                          >
                            {row.parentPhone}
                          </a>
                        ) : (
                          <span className="font-semibold text-amber-800">Yok</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-navy-950">
                        {row.healthNote ? (
                          <span className="font-medium text-rose-900">{row.healthNote}</span>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-xs text-subtle">
            Liste yalnızca kayıtlı / katıldı / tamamlandı durumundaki çocuk hesaplarını gösterir.
            Ödeme bekleyen veya iptal kayıtlar dahil değildir.
          </p>
        </div>
      )}
    </div>
  );
}
