"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { FennecAcademyPayload } from "@/infrastructure/fennec/fetch-fennec-academy";
import { FennecYoutubePlayer } from "@/presentation/components/fennec/fennec-youtube-player";
import { FENNEC_PRODUCT_PATH } from "@/shared/constants/fennec-academy";

interface FennecAcademyPanelProps {
  initialStudentId?: string | null;
  actorKind: "student" | "parent" | "admin";
}

function shippingLabel(status: FennecAcademyPayload["shippingStatus"]): string {
  switch (status) {
    case "shipped":
      return "Kargoda";
    case "delivered":
      return "Teslim edildi";
    case "preparing":
      return "Hazırlanıyor";
    default:
      return "Bekleniyor";
  }
}

function formsHref(
  enrollmentId: string,
  studentId: string,
  actorKind: string,
): string {
  if (actorKind === "student") {
    return `/student-dashboard/enrollments/${enrollmentId}/forms`;
  }
  return `/dashboard/children/${studentId}/enrollments/${enrollmentId}/forms`;
}

export function FennecAcademyPanel({ initialStudentId, actorKind }: FennecAcademyPanelProps) {
  const [data, setData] = useState<FennecAcademyPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = initialStudentId
        ? `?studentId=${encodeURIComponent(initialStudentId)}`
        : "";
      const response = await fetch(`/api/v1/fennec/academy${query}`);
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        code?: string;
        data?: FennecAcademyPayload;
      } | null;

      if (!response.ok || !payload?.data) {
        throw new Error(payload?.error || "Akademi verisi alınamadı.");
      }
      setData(payload.data);
    } catch (loadError) {
      setData(null);
      setError(loadError instanceof Error ? loadError.message : "Akademi verisi alınamadı.");
    } finally {
      setLoading(false);
    }
  }, [initialStudentId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleChecklist(checklistItemId: string, checked: boolean) {
    if (!data) {
      return;
    }
    setBusyKey(checklistItemId);
    setError(null);
    try {
      const response = await fetch("/api/v1/fennec/checklist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentId: data.studentId,
          checklistItemId,
          checked,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Kontrol listesi güncellenemedi.");
      }
      await load();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "Kontrol listesi güncellenemedi.");
    } finally {
      setBusyKey(null);
    }
  }

  async function completeLesson(lessonId: string) {
    if (!data) {
      return;
    }
    setBusyKey(lessonId);
    setError(null);
    try {
      const response = await fetch("/api/v1/fennec/lessons/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentId: data.studentId,
          lessonId,
          completed: true,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Ders tamamlanamadı.");
      }
      await load();
    } catch (completeError) {
      setError(completeError instanceof Error ? completeError.message : "Ders tamamlanamadı.");
    } finally {
      setBusyKey(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted">Akademi yükleniyor…</p>;
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-xl rounded-[1.5rem] border border-border-surface bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-black text-navy-950">Erişim yok</h1>
        <p className="mt-3 text-sm leading-6 text-muted">{error}</p>
        <Link
          href={FENNEC_PRODUCT_PATH}
          className="mt-6 inline-flex font-semibold text-document-primary hover:underline"
        >
          Fennec Duko kiti sayfasına git
        </Link>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const preTestDone = Boolean(data.preTestCompletedAt);
  const postTestDone = Boolean(data.postTestCompletedAt);

  return (
    <div className="space-y-8">
      <header className="rounded-[1.75rem] border border-border-surface bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
          D2P Academy · Hibrit STEM
        </p>
        <h1 className="mt-2 text-3xl font-black text-navy-950">{data.courseTitle}</h1>
        <p className="mt-2 text-sm text-muted">
          Öğrenci: <span className="font-semibold text-navy-950">{data.studentName}</span>
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <span className="rounded-full border border-border-surface bg-surface-section px-3 py-1.5 text-xs font-semibold text-navy-950">
            Kargo: {shippingLabel(data.shippingStatus)}
          </span>
          {data.cargoTrackingCode ? (
            <span className="rounded-full border border-border-surface bg-surface-section px-3 py-1.5 text-xs font-semibold text-navy-950">
              Takip: {data.cargoCompany ? `${data.cargoCompany} · ` : ""}
              {data.cargoTrackingCode}
            </span>
          ) : null}
          {data.certificateIssuedAt ? (
            <span className="rounded-full border border-document-primary/30 bg-document-primary/10 px-3 py-1.5 text-xs font-semibold text-document-primary">
              Sertifika hazır
            </span>
          ) : null}
        </div>
      </header>

      {error ? (
        <p role="alert" className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
          {error}
        </p>
      ) : null}

      <section className="rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-black text-navy-950">Ön Test</h2>
        <p className="mt-1 text-sm text-muted">
          Haftalar Ön Test tamamlanmadan kilitli kalır. FNK için tüm sınıf seviyelerinde zorunludur.
        </p>
        {preTestDone ? (
          <p className="mt-4 text-sm font-semibold text-document-primary">Ön Test tamamlandı.</p>
        ) : data.enrollmentId ? (
          <Link
            href={formsHref(data.enrollmentId, data.studentId, actorKind)}
            className="mt-4 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-bold text-white"
          >
            Ön Teste git
          </Link>
        ) : (
          <p className="mt-4 text-sm text-muted">Kayıt henüz hazır değil.</p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-black text-navy-950">4 Haftalık Atölye</h2>
        {!preTestDone ? (
          <p className="text-sm text-muted">Ön Test tamamlanınca haftalar sırayla açılır.</p>
        ) : null}

        {data.weeks.map((week) => (
          <article
            key={week.weekNumber}
            className="rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-navy-950">{week.weekNumber}. Hafta</h3>
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                {!week.unlocked ? "Kilitli" : week.complete ? "Tamam" : "Açık"}
              </span>
            </div>

            {!week.unlocked ? (
              <p className="mt-3 text-sm text-muted">
                Bu hafta henüz kilitli. Önceki adımları tamamlayın.
              </p>
            ) : week.lessons.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                Bu haftanın ders içerikleri yakında eklenecek.
              </p>
            ) : (
              <div className="mt-4 space-y-6">
                {week.lessons.map((lesson) => (
                  <div key={lesson.id} className="space-y-3 border-t border-border-surface pt-4 first:border-0 first:pt-0">
                    <div>
                      <h4 className="font-semibold text-navy-950">{lesson.title}</h4>
                      {lesson.bookletPages ? (
                        <p className="mt-1 text-xs text-muted">Kitapçık: {lesson.bookletPages}</p>
                      ) : null}
                      {lesson.description ? (
                        <p className="mt-2 text-sm leading-6 text-muted">{lesson.description}</p>
                      ) : null}
                    </div>

                    {lesson.youtubeVideoId ? (
                      <FennecYoutubePlayer
                        videoId={lesson.youtubeVideoId}
                        title={lesson.title}
                      />
                    ) : (
                      <p className="text-sm text-muted">Video henüz tanımlı değil.</p>
                    )}

                    <ul className="space-y-2">
                      {lesson.checklistItems.map((item) => (
                        <li key={item.id}>
                          <label className="flex items-start gap-3 text-sm text-navy-900">
                            <input
                              type="checkbox"
                              checked={item.checked}
                              disabled={busyKey === item.id || lesson.isCompleted}
                              onChange={(event) =>
                                void toggleChecklist(item.id, event.target.checked)
                              }
                              className="mt-0.5 size-4 rounded border-border-surface text-document-primary"
                            />
                            <span>{item.label}</span>
                          </label>
                        </li>
                      ))}
                    </ul>

                    {lesson.isCompleted ? (
                      <p className="text-sm font-semibold text-document-primary">Ders tamamlandı.</p>
                    ) : (
                      <button
                        type="button"
                        disabled={!lesson.checklistsComplete || busyKey === lesson.id}
                        onClick={() => void completeLesson(lesson.id)}
                        className="inline-flex rounded-full bg-document-primary px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busyKey === lesson.id ? "Kaydediliyor…" : "Dersi tamamla"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </section>

      <section className="rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-black text-navy-950">Son Test</h2>
        <p className="mt-1 text-sm text-muted">
          Dört hafta ve kontrol listeleri bitince Son Test açılır; tamamlanınca FNK sertifikası
          üretilir.
        </p>
        {postTestDone ? (
          <p className="mt-4 text-sm font-semibold text-document-primary">Son Test tamamlandı.</p>
        ) : data.postTestUnlocked && data.enrollmentId ? (
          <Link
            href={formsHref(data.enrollmentId, data.studentId, actorKind)}
            className="mt-4 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-bold text-white"
          >
            Son Teste git
          </Link>
        ) : (
          <p className="mt-4 text-sm text-muted">Son Test henüz kilitli.</p>
        )}
      </section>
    </div>
  );
}
