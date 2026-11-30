"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { DeskbotBlocksDemo } from "@/presentation/components/deskbot/deskbot-blocks-demo";
import { DeskbotFace } from "@/presentation/components/deskbot/deskbot-face";
import { EventEnrollButton } from "@/presentation/components/events/event-enroll-button";
import "./deskbot-landing.css";
import {
  DESKBOT,
  DESKBOT_BUILD_STEPS,
  DESKBOT_EMOTIONS,
  DESKBOT_FEATURES,
  DESKBOT_GAMES_SAMPLE,
  DESKBOT_JOURNEY,
  DESKBOT_PANEL_TABS,
  DESKBOT_PARENT_GUARANTEES,
  DESKBOT_PARENT_REASONS,
  DESKBOT_POMODORO_PRESETS,
  DESKBOT_STAR_HINTS,
  DESKBOT_TAKE_HOME,
  getDeskbotWhatsAppUrl,
  type DeskbotEmotionId,
} from "@/shared/constants/deskbot";
import type { DeskbotEventSummary } from "@/shared/utils/deskbot-events";
import { formatEventDateLong, eventLocationLabel } from "@/shared/utils/event-format";

type OfflineMode = "saat" | "pomodoro" | "oyun";

type Props = {
  activeEvents?: DeskbotEventSummary[];
};

export function DeskbotLanding({ activeEvents = [] }: Props) {
  const [emotion, setEmotion] = useState<DeskbotEmotionId>("mutlu");
  const [offlineMode, setOfflineMode] = useState<OfflineMode>("pomodoro");
  const [pomodoro, setPomodoro] = useState(25 * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock(new Date())), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!pomodoroRunning || offlineMode !== "pomodoro") return;
    const id = window.setInterval(() => {
      setPomodoro((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomodoroRunning, offlineMode]);

  const whatsappHref = getDeskbotWhatsAppUrl();
  const hasOpenGroups = activeEvents.length > 0;
  const primaryRegisterHref = hasOpenGroups
    ? `/etkinlikler/${activeEvents[0].slug}`
    : "/etkinlikler";

  return (
    <div className="deskbot-page">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden pb-0 pt-10 sm:pt-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="db-kicker mb-3">{DESKBOT.brandLine}</p>
            <h1 className="db-title text-4xl sm:text-5xl lg:text-[3.25rem]">
              {DESKBOT.nickname}
              <span className="mt-1 block text-[0.72em] font-bold tracking-tight text-[var(--db-ink-soft)]">
                {DESKBOT.name} · Birinci Seviye
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-xl font-bold leading-snug text-[var(--db-ink)] sm:text-2xl">
              {DESKBOT.tagline}
            </p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--db-ink-soft)]">
              {DESKBOT.heroSupport}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#kayit" className="db-btn">
                {hasOpenGroups ? "Hemen kayıt ol" : "Açık gruplara bak"}
              </a>
              <a href="#video" className="db-btn-ghost">
                30 sn izle
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              <span className="db-chip">{DESKBOT.ageRange}</span>
              <span className="db-chip">{DESKBOT.scheduleLabel}</span>
              <span className="db-chip">{DESKBOT.capacityNote}</span>
              {hasOpenGroups ? (
                <span className="db-chip">
                  {activeEvents.length} açık grup · kayıt açık
                </span>
              ) : (
                <span className="db-chip">{DESKBOT.locationsLabel}</span>
              )}
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <figure className="overflow-hidden rounded-[1.75rem] border border-[rgba(44,24,16,0.08)] bg-[rgba(255,255,255,0.35)] shadow-[0_20px_50px_rgba(44,24,16,0.08)]">
              <img
                src={DESKBOT.heroImage}
                alt="Gerçek Duko — 3D tasarlanıp üretilen masaüstü kodlama botu"
                className="aspect-[4/3] w-full object-cover object-center"
                width={1600}
                height={1200}
              />
            </figure>
            <p className="mt-3 text-center text-sm text-[var(--db-ink-soft)] sm:text-left">
              {DESKBOT.nameMeaning} — tasarla, bas, canlandır.
            </p>
          </div>
        </div>
        <div className="db-wood-rail mt-12 h-3 w-full sm:h-4" aria-hidden />
      </section>

      {/* ── Neden göndermeli? ── */}
      <section className="db-section" id="neden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Veliler için</p>
          <h2 className="db-title mt-2 max-w-2xl text-3xl sm:text-4xl">
            Neden çocuğunu Duko’ya göndermelisin?
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--db-ink-soft)]">
            Merak uyandıran bir bot değil yalnızca — tasarım, üretim ve kodlama
            disiplinini tek atölyede birleştiren somut bir yolculuk.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {DESKBOT_PARENT_REASONS.map((reason, i) => (
              <article key={reason.title} className="db-panel p-6">
                <p className="text-xs font-extrabold tracking-[0.14em] text-[var(--db-orange-deep)]">
                  0{i + 1}
                </p>
                <h3 className="mt-2 text-lg font-extrabold text-[var(--db-ink)]">
                  {reason.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--db-ink-soft)]">
                  {reason.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Üretim ── */}
      <section className="db-section bg-[rgba(255,255,255,0.28)]" id="uret">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Atölyede · 8 saat</p>
          <h2 className="db-title mt-2 max-w-2xl text-3xl sm:text-4xl">
            Dışarıdan alınan oyuncak değil — kendi elleriyle üretir
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--db-ink-soft)]">
            Duko ayrıca satılmaz. Her öğrenci botunu bu eğitimde yapar ve eve kendi
            kodlama botuyla döner.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {DESKBOT_BUILD_STEPS.map((step) => (
              <article key={step.n} className="db-panel p-5">
                <p className="text-sm font-extrabold tracking-widest text-[var(--db-orange-deep)]">
                  {step.n} · {step.title}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--db-ink-soft)]">
                  {step.body}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-12 grid items-center gap-8 lg:grid-cols-12">
            <div className="overflow-hidden rounded-[1.5rem] border border-[rgba(44,24,16,0.08)] lg:col-span-5">
              <img
                src={DESKBOT.productImage}
                alt="Duko ürün fotoğrafı — atölye masasında"
                className="aspect-[4/3] w-full object-cover"
                width={1600}
                height={1200}
              />
            </div>
            <div className="lg:col-span-7">
              <h3 className="db-title text-2xl">Eve giden paket</h3>
              <p className="mt-2 text-sm text-[var(--db-ink-soft)]">
                Masada kalacak gerçek bot — çizimden baskıya, montajdan uyanışa.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {DESKBOT_TAKE_HOME.map((item) => (
                  <article key={item.title} className="db-panel p-5">
                    <h4 className="text-sm font-extrabold text-[var(--db-ink)]">{item.title}</h4>
                    <p className="mt-2 text-sm text-[var(--db-ink-soft)]">{item.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Video (erken merak) ── */}
      <section className="db-section" id="video">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">30 saniye</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">Duko’yu izle, sonra sor</h2>
          <p className="mt-3 text-[var(--db-ink-soft)]">
            Uyanıştan blok kodlamaya — kısa tanıtım.
          </p>
          <div className="db-panel mt-8 overflow-hidden p-2 sm:p-3">
            <video
              className="aspect-video w-full rounded-xl bg-[var(--db-screen)] object-cover"
              controls
              playsInline
              preload="metadata"
              poster={DESKBOT.videoPoster}
            >
              <source src={DESKBOT.videoSrc} type="video/mp4" />
              Tarayıcınız video etiketini desteklemiyor.
            </video>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#kayit" className="db-btn">
              {hasOpenGroups ? "Kayıt bölümüne git" : "Açık gruplara bak"}
            </a>
            <Link href={primaryRegisterHref} className="db-btn-ghost">
              {hasOpenGroups ? "İlk gruba git" : "Etkinlikler"}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Öğrenme yolu ── */}
      <section className="db-section bg-[rgba(255,255,255,0.28)]" id="yolculuk">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Evde devam eder</p>
          <h2 className="db-title mt-2 max-w-2xl text-3xl sm:text-4xl">
            Atölye biter; öğrenme bitmez
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--db-ink-soft)]">
            100 ders · 20 bölüm · 3 numaralı sertifika. Uygulama indirmeden telefon
            veya tabletle sürer.
          </p>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {DESKBOT_JOURNEY.map((stage, i) => (
              <li key={stage.title} className="db-panel relative p-6 pt-8">
                <span className="absolute -top-3 left-6 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--db-orange)] text-sm font-extrabold text-white shadow">
                  {i + 1}
                </span>
                <p className="text-xs font-bold tracking-wide text-[var(--db-orange-deep)]">
                  {stage.range}
                </p>
                <h3 className="mt-1 text-xl font-extrabold text-[var(--db-ink)]">
                  {stage.title}
                </h3>
                <p className="mt-2 text-sm text-[var(--db-ink-soft)]">{stage.body}</p>
                <p className="mt-4 text-xs font-semibold text-[var(--db-ink)]">
                  ★ {stage.cert}
                </p>
              </li>
            ))}
          </ol>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {DESKBOT_STAR_HINTS.map((h) => (
              <article key={h.label} className="db-panel p-5 text-center">
                <p className="text-lg tracking-widest text-[var(--db-orange-deep)]">
                  {h.stars}
                </p>
                <p className="mt-2 text-sm font-extrabold">{h.label}</p>
                <p className="mt-1 text-xs text-[var(--db-ink-soft)]">{h.detail}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-[var(--db-ink-soft)]">
            Takılmak serbest — ipuçları yanındadır; ipucusuz çözenlere 3 yıldız.
          </p>
        </div>
      </section>

      {/* ── Deneyim: blok + duygu ── */}
      <section className="db-section" id="deneyim">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Kendin dene</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">Ona sen öğretirsin</h2>
          <p className="mt-3 max-w-xl text-[var(--db-ink-soft)]">
            Bloklarla programla; duygularını tıkla. Atölyede ve evde aynı dil.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {DESKBOT_PANEL_TABS.map((tab) => (
              <article key={tab.title} className="db-panel p-4">
                <h3 className="text-sm font-extrabold">{tab.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--db-ink-soft)]">
                  {tab.body}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-10 grid items-center gap-8 lg:grid-cols-2">
            <div className="overflow-hidden rounded-[1.5rem] border border-[rgba(44,24,16,0.08)]">
              <img
                src={DESKBOT.sceneBlocksImage}
                alt="Bloklarla kodla — telefon paneli ve Duko"
                className="aspect-[16/10] w-full object-cover"
                width={960}
                height={600}
              />
            </div>
            <DeskbotBlocksDemo />
          </div>

          <div className="mt-16 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <h3 className="db-title text-2xl sm:text-3xl">
                11 duygu, akıcı geçişlerle
              </h3>
              <p className="mt-2 text-sm text-[var(--db-ink-soft)]">
                Çocuk Duko’ya duygularını da öğretir — tıklayıp dene.
              </p>
              <div className="mt-6 overflow-hidden rounded-[1.5rem] border border-[rgba(44,24,16,0.08)]">
                <img
                  src={DESKBOT.sceneEmotionsImage}
                  alt="Duko duygularını gösteriyor"
                  className="aspect-[16/10] w-full object-cover"
                  width={960}
                  height={600}
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="db-panel flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-start">
                <DeskbotFace emotion={emotion} awake className="max-w-[140px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[var(--db-ink)]">
                    Şu an: {DESKBOT_EMOTIONS.find((x) => x.id === emotion)?.label}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {DESKBOT_EMOTIONS.map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => setEmotion(em.id)}
                        className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                          emotion === em.id
                            ? "bg-[var(--db-orange)] text-white shadow-md"
                            : "bg-white/70 text-[var(--db-ink-soft)] ring-1 ring-[rgba(44,24,16,0.1)] hover:ring-[rgba(242,125,22,0.4)]"
                        }`}
                      >
                        {em.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {DESKBOT_FEATURES.map((f) => (
                  <article key={f.title} className="db-panel p-5">
                    <h3 className="text-sm font-extrabold text-[var(--db-ink)]">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--db-ink-soft)]">
                      {f.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Telefonsuz ── */}
      <section className="db-section bg-[rgba(255,255,255,0.28)]" id="modlar">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Masada kalır</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">Telefonsuz da çalışır</h2>
          <p className="mt-3 max-w-xl text-[var(--db-ink-soft)]">
            Ders masasında saat, odak sayacı ve oyunlar — telefon zorunlu değil.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {(
              [
                ["saat", "Saat"],
                ["pomodoro", "Pomodoro"],
                ["oyun", "14 oyun"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setOfflineMode(id)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                  offlineMode === id
                    ? "bg-[var(--db-ink)] text-[var(--db-cream)]"
                    : "bg-white/70 text-[var(--db-ink-soft)] ring-1 ring-[rgba(44,24,16,0.1)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="db-panel mt-8 mx-auto max-w-lg p-8 text-center">
            {offlineMode === "saat" ? (
              <>
                <p className="db-kicker">Masaüstü saat</p>
                <p className="db-title mt-4 text-5xl tabular-nums tracking-tight sm:text-6xl">
                  {clock}
                </p>
              </>
            ) : null}
            {offlineMode === "pomodoro" ? (
              <>
                <p className="db-kicker">Odak sayacı</p>
                <p className="db-title mt-4 text-5xl tabular-nums text-[var(--db-orange-deep)] sm:text-6xl">
                  {formatTimer(pomodoro)}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {DESKBOT_POMODORO_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className="rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold ring-1 ring-[rgba(44,24,16,0.1)]"
                      onClick={() => {
                        setPomodoroRunning(false);
                        setPomodoro(p.work);
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex justify-center gap-3">
                  <button
                    type="button"
                    className="db-btn !py-2.5 !text-sm"
                    onClick={() => setPomodoroRunning((v) => !v)}
                  >
                    {pomodoroRunning ? "Duraklat" : "Başlat"}
                  </button>
                  <button
                    type="button"
                    className="db-btn-ghost !py-2.5 !text-sm"
                    onClick={() => {
                      setPomodoroRunning(false);
                      setPomodoro(25 * 60);
                    }}
                  >
                    Sıfırla
                  </button>
                </div>
              </>
            ) : null}
            {offlineMode === "oyun" ? <MiniPlatformPreview /> : null}
          </div>
        </div>
      </section>

      {/* ── Güven + kayıt ── */}
      <section className="db-section" id="kayit">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Güven & kayıt</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">
            Aile olarak içiniz rahat olsun
          </h2>
          <p className="mt-2 text-base text-[var(--db-ink-soft)]">
            Birinci Seviye · {DESKBOT.ageRange} · 100 derslik yolculuk
          </p>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <article className="db-panel p-6 sm:p-8">
              <h3 className="text-lg font-extrabold">Veliler için güvenceler</h3>
              <ul className="mt-4 space-y-3">
                {DESKBOT_PARENT_GUARANTEES.map((g) => (
                  <li
                    key={g}
                    className="flex gap-2 text-sm text-[var(--db-ink-soft)] before:mt-2 before:h-1.5 before:w-1.5 before:shrink-0 before:rounded-full before:bg-[var(--db-orange)] before:content-['']"
                  >
                    {g}
                  </li>
                ))}
              </ul>
            </article>

            <article className="db-panel border-[rgba(242,125,22,0.25)] p-6 sm:p-8">
              <h3 className="text-lg font-extrabold">
                {hasOpenGroups
                  ? `${activeEvents.length} açık Duko grubu — kaydı tamamla`
                  : "Açık gruplar"}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--db-ink-soft)]">
                {hasOpenGroups
                  ? "Aşağıdan grubunu seçip veli hesabıyla kaydı tamamla. Kontenjan dolmadan yerini ayır."
                  : `${DESKBOT.locationsLabel}. Yeni gruplar Etkinlikler’de yayınlanır; şimdilik listeyi kontrol et veya bize yaz.`}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[var(--db-ink-soft)]">
                <li>
                  <strong className="text-[var(--db-ink)]">Format:</strong>{" "}
                  {DESKBOT.scheduleLabel}
                </li>
                <li>
                  <strong className="text-[var(--db-ink)]">Ödeme:</strong>{" "}
                  {DESKBOT.paymentNote}
                </li>
              </ul>

              {hasOpenGroups ? (
                <ul className="mt-6 space-y-4">
                  {activeEvents.map((event) => {
                    const startAt = new Date(event.startAtIso);
                    return (
                      <li
                        key={event.id}
                        className="rounded-2xl bg-white/70 p-4 ring-1 ring-[rgba(44,24,16,0.08)]"
                      >
                        <p className="text-sm font-extrabold text-[var(--db-ink)]">
                          {event.title}
                        </p>
                        <p className="mt-1 text-xs text-[var(--db-ink-soft)]">
                          {formatEventDateLong(startAt)}
                          {" · "}
                          {eventLocationLabel({
                            locationName: event.locationName,
                            isOnline: false,
                          })}
                        </p>
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <div className="min-w-0 flex-1">
                            <EventEnrollButton
                              eventId={event.id}
                              paymentMode={event.paymentMode}
                              isPaid={event.isPaid}
                              compact
                            />
                          </div>
                          <Link
                            href={`/etkinlikler/${event.slug}`}
                            className="db-btn-ghost !py-2.5 !text-sm"
                          >
                            Detay
                          </Link>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/etkinlikler" className="db-btn">
                    Etkinliklere git
                  </Link>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="db-btn-ghost"
                  >
                    WhatsApp ile sor
                  </a>
                </div>
              )}

              {hasOpenGroups ? (
                <p className="mt-4 text-xs text-[var(--db-ink-soft)]">
                  Yardım lazımsa:{" "}
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--db-orange-deep)] underline-offset-2 hover:underline"
                  >
                    WhatsApp
                  </a>
                  {" · "}
                  <a href={`tel:${DESKBOT.phoneTel}`} className="font-semibold text-[var(--db-ink)]">
                    {DESKBOT.phoneDisplay}
                  </a>
                </p>
              ) : (
                <p className="mt-5 text-sm text-[var(--db-ink-soft)]">
                  Tel:{" "}
                  <a href={`tel:${DESKBOT.phoneTel}`} className="font-semibold text-[var(--db-ink)]">
                    {DESKBOT.phoneDisplay}
                  </a>
                  {" · "}
                  <a
                    href={DESKBOT.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--db-orange-deep)]"
                  >
                    @{DESKBOT.instagramHandle}
                  </a>
                </p>
              )}
            </article>
          </div>

          <p className="db-title mt-14 text-center text-2xl sm:text-3xl">
            Duko’ya sen öğret.
          </p>
          <p className="mt-2 text-center text-sm text-[var(--db-ink-soft)]">
            Masada kalacak bir bot. Elinde kalacak bir disiplin.
          </p>
        </div>
      </section>

      <div className="db-wood-rail h-4 w-full sm:h-5" aria-hidden />
    </div>
  );
}

function formatClock(d: Date): string {
  return d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTimer(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function MiniPlatformPreview() {
  return (
    <div>
      <p className="db-kicker">14 tek tuşlu oyun</p>
      <div className="relative mx-auto mt-5 h-36 max-w-xs overflow-hidden rounded-xl bg-[var(--db-screen)]">
        <div className="absolute bottom-6 left-0 right-0 h-2 bg-[var(--db-wood)]" />
        <div className="absolute bottom-8 left-[18%] h-8 w-8 rounded-sm bg-[var(--db-orange)] shadow-[0_0_12px_rgba(242,125,22,0.5)]" />
        <div className="absolute bottom-8 right-[22%] h-10 w-6 rounded-sm bg-[#78716c]" />
        <div className="absolute bottom-8 right-[38%] h-6 w-6 rounded-sm bg-[#a8a29e]" />
        <p className="absolute left-0 right-0 top-3 text-center text-[10px] font-bold tracking-widest text-[var(--db-orange)]">
          TEK TUŞ · ZIPLA
        </p>
      </div>
      <p className="mt-3 text-sm text-[var(--db-ink-soft)]">
        {DESKBOT_GAMES_SAMPLE.join(" · ")} — derslerle açılır.
      </p>
    </div>
  );
}
