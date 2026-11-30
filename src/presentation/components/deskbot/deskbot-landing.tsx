"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { DeskbotFace } from "@/presentation/components/deskbot/deskbot-face";
import "./deskbot-landing.css";
import {
  DESKBOT,
  DESKBOT_BUILD_STEPS,
  DESKBOT_EMOTIONS,
  DESKBOT_FEATURES,
  DESKBOT_GAMES_SAMPLE,
  DESKBOT_HARDWARE,
  DESKBOT_JOURNEY,
  DESKBOT_PANEL_TABS,
  DESKBOT_PARENT_GUARANTEES,
  DESKBOT_POMODORO_PRESETS,
  DESKBOT_STAR_HINTS,
  DESKBOT_TAKE_HOME,
  getDeskbotWhatsAppUrl,
  type DeskbotEmotionId,
} from "@/shared/constants/deskbot";

type OfflineMode = "saat" | "pomodoro" | "oyun";

const BLOCKS = [
  { id: "start", label: "Başladığında" },
  { id: "blink", label: "Göz kırp" },
  { id: "look", label: "Bak: sağa" },
] as const;

export function DeskbotLanding() {
  const [wakeProgress, setWakeProgress] = useState(0);
  const [awake, setAwake] = useState(false);
  const [emotion, setEmotion] = useState<DeskbotEmotionId>("mutlu");
  const [blocksOn, setBlocksOn] = useState<string[]>(["start"]);
  const [learning, setLearning] = useState(false);
  const [offlineMode, setOfflineMode] = useState<OfflineMode>("pomodoro");
  const [pomodoro, setPomodoro] = useState(25 * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 1;
      const next = Math.min(100, frame * 2.2);
      setWakeProgress(next);
      if (next >= 100) {
        window.clearInterval(id);
        window.setTimeout(() => setAwake(true), 280);
      }
    }, 48);
    return () => window.clearInterval(id);
  }, []);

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

  function toggleBlock(id: string) {
    setBlocksOn((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function uploadToDuko() {
    setLearning(true);
    setEmotion("merakli");
    window.setTimeout(() => {
      setLearning(false);
      setEmotion("mutlu");
      setAwake(true);
    }, 1600);
  }

  return (
    <div className="deskbot-page">
      {/* ── Hero / Sahne 1 ── */}
      <section className="relative overflow-hidden pb-0 pt-10 sm:pt-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="db-kicker mb-3">{DESKBOT.brandLine}</p>
            <h1 className="db-title text-4xl sm:text-5xl lg:text-[3.35rem]">
              {DESKBOT.name}
              <span className="mt-1 block text-[1.05em] text-[var(--db-orange-deep)]">
                ({DESKBOT.nickname})
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg font-semibold leading-snug text-[var(--db-ink)] sm:text-xl">
              {DESKBOT.tagline}. Başta hiçbir şey bilmeyen bir robotu kodlamayı
              ona sen öğret.
            </p>
            <p className="mt-3 text-base text-[var(--db-ink-soft)]">
              Duko başta hiçbir şey bilmez. {DESKBOT.nameMeaning}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#kayit" className="db-btn">
                Kayıt / Detay
              </a>
              <a href="#video" className="db-btn-ghost">
                30 sn izle
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              <span className="db-chip">{DESKBOT.scheduleLabel}</span>
              <span className="db-chip">{DESKBOT.locationsLabel}</span>
              <span className="db-chip">{DESKBOT.ageRange}</span>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div className="overflow-hidden rounded-[1.75rem] border border-[rgba(44,24,16,0.08)] bg-[rgba(255,255,255,0.35)] shadow-[0_20px_50px_rgba(44,24,16,0.08)]">
              {/* Official tanıtım karesi — Fennec Duko branding */}
              <img
                src={DESKBOT.heroImage}
                alt="Duko uyanıyor — masaüstü kodlama botu"
                className="aspect-[16/10] w-full object-cover object-center"
                width={960}
                height={600}
              />
              <div className="flex flex-col items-center gap-4 border-t border-[rgba(44,24,16,0.06)] px-5 py-5 sm:flex-row sm:justify-between sm:px-6">
                <div className="flex items-center gap-4">
                  <DeskbotFace
                    emotion={emotion}
                    awake={awake}
                    className="max-w-[88px]"
                    screenCaption={awake ? undefined : "Uyanıyorum…"}
                    label="Duko yüzü"
                  />
                  <div>
                    <p className="text-sm font-bold text-[var(--db-ink)]">
                      {awake ? "Duko uyandı." : "Uyanıyorum…"}
                    </p>
                    <div className="db-wake-bar mt-2 w-40" aria-hidden>
                      <div className="db-wake-fill" style={{ width: `${wakeProgress}%` }} />
                    </div>
                  </div>
                </div>
                <img
                  src={DESKBOT.wordmarkImage}
                  alt="duko · fennec"
                  className="h-10 w-auto rounded-lg bg-[#0A0A0A] object-contain px-2 py-1"
                  width={160}
                  height={40}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="db-wood-rail mt-12 h-3 w-full sm:h-4" aria-hidden />
      </section>

      {/* ── 5 Adım + eve gidenler ── */}
      <section className="db-section" id="uret">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Kendi ellerinle · 8 saat</p>
          <h2 className="db-title mt-2 max-w-2xl text-3xl sm:text-4xl">
            Dışarıdan satın alınan oyuncak değil
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--db-ink-soft)]">
            Duko ayrıca satılmaz. Her öğrenci botunu bu eğitimde kendi elleriyle
            yapar ve eve kendi kodlama botuyla döner — masanda “Bunu ben yaptım!”
            diyebileceğin ilk mühendislik eseri.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {DESKBOT_BUILD_STEPS.map((step) => (
              <article
                key={step.n}
                className="db-panel p-5 transition hover:border-[rgba(242,125,22,0.35)]"
              >
                <p className="text-sm font-extrabold tracking-widest text-[var(--db-orange-deep)]">
                  {step.n} | {step.title}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--db-ink-soft)]">
                  {step.body}
                </p>
              </article>
            ))}
          </div>
          <h3 className="db-title mt-12 text-2xl">Eğitimin sonunda eve seninle gelenler</h3>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DESKBOT_TAKE_HOME.map((item) => (
              <article key={item.title} className="db-panel p-5">
                <h4 className="text-sm font-extrabold text-[var(--db-ink)]">{item.title}</h4>
                <p className="mt-2 text-sm text-[var(--db-ink-soft)]">{item.body}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-sm text-[var(--db-ink-soft)]">
            100 derslik yolculuk telefon ya da tabletle sürer — uygulama indirmeden
            atölye paneli.
          </p>
        </div>
      </section>

      {/* ── Sahne 2: Bloklarla kodla ── */}
      <section className="db-section bg-[rgba(255,255,255,0.28)]" id="kodla">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Sahne 2</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">Ona sen öğretirsin.</h2>
          <p className="mt-3 max-w-xl text-[var(--db-ink-soft)]">
            Telefonda üç sekme: Bloklar, Tasarım, Ayarlar. Sürükle, yükle; Duko
            öğrensin. Takılırsan “İpucu al” üç adımda netleştirir.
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
            <div className="mx-auto w-full max-w-sm">
              <div className="rounded-[2rem] border-[10px] border-[#1c1917] bg-[#1c1917] p-3 shadow-xl">
                <div className="rounded-[1.35rem] bg-[var(--db-cream)] px-4 pb-5 pt-4">
                  <p className="text-center text-xs font-extrabold tracking-[0.2em] text-[var(--db-ink-soft)]">
                    BLOKLAR
                  </p>
                  <ul className="mt-4 space-y-2">
                    {BLOCKS.map((b) => {
                      const on = blocksOn.includes(b.id);
                      return (
                        <li key={b.id}>
                          <button
                            type="button"
                            onClick={() => toggleBlock(b.id)}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                              on
                                ? "bg-[var(--db-orange)] text-white"
                                : "bg-white/80 text-[var(--db-ink)] ring-1 ring-[rgba(44,24,16,0.1)]"
                            }`}
                          >
                            {b.label}
                            <span className="text-xs opacity-80">{on ? "ON" : "OFF"}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <button
                    type="button"
                    onClick={uploadToDuko}
                    className="db-btn mt-4 w-full !rounded-xl"
                  >
                    Duko&apos;ya yükle
                  </button>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <DeskbotFace
                      emotion={learning ? "merakli" : emotion}
                      awake
                      className="max-w-[72px]"
                      label={learning ? "Öğreniyorum" : "Duko"}
                    />
                    <p className="text-sm font-bold text-[var(--db-orange-deep)]">
                      {learning ? "Öğreniyorum…" : blocksOn.length ? "Hazırım." : "Blok seç."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Sahne 3: Duygular ── */}
      <section className="db-section" id="duygular">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Sahne 3</p>
          <h2 className="db-title mt-2 max-w-2xl text-3xl sm:text-4xl">
            Duygularını göstermeyi de. 11 duygu, akıcı geçişlerle.
          </h2>
          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="overflow-hidden rounded-[1.5rem] border border-[rgba(44,24,16,0.08)] lg:col-span-5">
              <img
                src={DESKBOT.sceneEmotionsImage}
                alt="Duko duygularını gösteriyor"
                className="aspect-[16/10] w-full object-cover"
                width={960}
                height={600}
              />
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

      {/* ── Sahne 4: Telefonsuz ── */}
      <section className="db-section bg-[rgba(255,255,255,0.28)]" id="modlar">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Sahne 4</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">Telefonsuz da çalışır.</h2>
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
                <p className="db-kicker">Odak sayacı · 25/5 · 15/3 · 10/2</p>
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
            {offlineMode === "oyun" ? (
              <MiniPlatformPreview />
            ) : null}
          </div>
        </div>
      </section>

      {/* ── Sahne 5: 100 ders ── */}
      <section className="db-section" id="yolculuk">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Sahne 5</p>
          <h2 className="db-title mt-2 max-w-2xl text-3xl sm:text-4xl">
            Her derste Duko biraz daha büyür.
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--db-ink-soft)]">
            100 ders · 20 bölüm · her bölümde 5 ders (5. ders proje) · 40., 70. ve
            100. derste numaralı sertifika.
          </p>
          <div className="relative mt-12">
            <div
              className="pointer-events-none absolute left-[8%] right-[8%] top-10 hidden h-1 rounded-full bg-gradient-to-r from-[var(--db-orange)] via-[var(--db-wood-light)] to-[var(--db-orange-deep)] md:block"
              aria-hidden
            />
            <ol className="grid gap-6 md:grid-cols-3">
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
          </div>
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
            İpucu 1 yönü gösterir · İpucu 2 netleştirir · İpucu 3 gereken blokları
            parlatır. Takılmak serbest.
          </p>
        </div>
      </section>

      {/* ── Video ── */}
      <section className="db-section bg-[rgba(255,255,255,0.28)]" id="video">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Tanıtım</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">30 saniyede Duko</h2>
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
        </div>
      </section>

      {/* ── Atölye / donanım / veli / kayıt ── */}
      <section className="db-section" id="kayit">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="db-kicker">Atölye & kayıt</p>
          <h2 className="db-title mt-2 text-3xl sm:text-4xl">Duko&apos;ya sen öğret.</h2>
          <p className="mt-2 text-base font-semibold text-[var(--db-ink-soft)]">
            Birinci Seviye · {DESKBOT.ageRange} · 100 ders
            <span className="mt-1 block text-sm font-medium opacity-80">
              ({DESKBOT.workshopAgeNote})
            </span>
          </p>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <article className="db-panel p-6 sm:p-8">
              <h3 className="text-lg font-extrabold">Atölye bilgileri</h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--db-ink-soft)]">
                <li>
                  <strong className="text-[var(--db-ink)]">Format:</strong>{" "}
                  {DESKBOT.scheduleLabel} (tipik program: haftalık oturumlar · toplam 8
                  saat)
                </li>
                <li>
                  <strong className="text-[var(--db-ink)]">Yerler:</strong>{" "}
                  {DESKBOT.locationsLabel} — güncel gruplar için etkinliklere bakın veya
                  bize yazın.
                </li>
                <li>
                  <strong className="text-[var(--db-ink)]">Ücret:</strong>{" "}
                  {DESKBOT.priceLabel} — {DESKBOT.priceNote}
                </li>
                <li>
                  <strong className="text-[var(--db-ink)]">Ödeme:</strong>{" "}
                  {DESKBOT.paymentNote}
                </li>
                <li>
                  <strong className="text-[var(--db-ink)]">Kontenjan:</strong>{" "}
                  {DESKBOT.capacityNote}
                </li>
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="db-btn">
                  WhatsApp ile kayıt
                </a>
                <Link href="/etkinlikler" className="db-btn-ghost">
                  Etkinliklere bak
                </Link>
              </div>
            </article>

            <article className="db-panel p-6 sm:p-8">
              <h3 className="text-lg font-extrabold">Teknik özellikler</h3>
              <ul className="mt-4 space-y-2">
                {DESKBOT_HARDWARE.map((h) => (
                  <li
                    key={h.label}
                    className="flex justify-between gap-3 rounded-xl bg-white/60 px-3 py-2 text-sm ring-1 ring-[rgba(44,24,16,0.06)]"
                  >
                    <span className="font-semibold text-[var(--db-ink-soft)]">{h.label}</span>
                    <span className="text-right font-bold text-[var(--db-ink)]">{h.value}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-[var(--db-ink-soft)]">
                Açma-kapama düğmesi yok — tek dokunmatik alan. Uyandırmak için ~3 sn
                basılı tut. Sonraki seviyede yeni sensörlerle geliştirme imkânı.
              </p>
            </article>

            <article className="db-panel p-6 sm:p-8">
              <h3 className="text-lg font-extrabold">Veliler için güven</h3>
              <ul className="mt-4 space-y-2">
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

            <article className="db-panel p-6 sm:p-8">
              <h3 className="text-lg font-extrabold">İletişim</h3>
              <ul className="mt-4 space-y-3 text-sm text-[var(--db-ink-soft)]">
                <li>
                  Web:{" "}
                  <Link href="/" className="font-semibold text-[var(--db-orange-deep)] underline-offset-2 hover:underline">
                    www.d2p.com.tr
                  </Link>
                </li>
                <li>
                  Telefon:{" "}
                  <a
                    href={`tel:${DESKBOT.phoneTel}`}
                    className="font-semibold text-[var(--db-ink)]"
                  >
                    {DESKBOT.phoneDisplay}
                  </a>
                </li>
                <li>
                  Instagram:{" "}
                  <a
                    href={DESKBOT.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--db-orange-deep)]"
                  >
                    @{DESKBOT.instagramHandle}
                  </a>
                </li>
              </ul>
            </article>
          </div>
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
        {DESKBOT_GAMES_SAMPLE.join(" · ")} ve daha fazlası — derslerle açılır.
      </p>
    </div>
  );
}
