"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const PRESETS = [3, 5, 10] as const;
type PresetMinutes = (typeof PRESETS)[number];
type Phase = "pick" | "pen" | "handoff" | "review" | "complete";

function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function playDoneChime() {
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return;
  }

  const context = new AudioCtx();
  [0, 0.18, 0.36].forEach((offset, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = index === 2 ? 880 : 659;
    gain.gain.setValueAtTime(0.0001, context.currentTime + offset);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + offset + 0.16);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(context.currentTime + offset);
    oscillator.stop(context.currentTime + offset + 0.18);
  });
  window.setTimeout(() => {
    void context.close();
  }, 900);
}

const PRESET_TONES: Record<PresetMinutes, { idle: string; active: string }> = {
  3: {
    idle: "border-2 border-brand-yellow bg-brand-yellow/20 text-brand-yellow hover:bg-brand-yellow/35",
    active: "border-2 border-brand-yellow bg-brand-yellow text-navy-950 shadow-glow-accent",
  },
  5: {
    idle: "border-2 border-brand-green bg-brand-green/20 text-white hover:bg-brand-green/35",
    active: "border-2 border-brand-green bg-brand-green text-white shadow-glow-secondary",
  },
  10: {
    idle: "border-2 border-brand-red bg-brand-red/25 text-white hover:bg-brand-red/40",
    active: "border-2 border-brand-red bg-brand-red text-white shadow-glow-primary",
  },
};

function PenMeter({ ratio, alarm }: { ratio: number; alarm: boolean }) {
  const fill = Math.max(0, Math.min(1, ratio));
  const cartridgeTop = 36;
  const cartridgeHeight = 108;
  const inkHeight = Math.max(0, cartridgeHeight * fill);
  const inkY = cartridgeTop + (cartridgeHeight - inkHeight);
  const drip = (1 - fill) * 42;
  const ink = alarm ? "#e63946" : "#ffb703";

  return (
    <svg viewBox="0 0 80 250" className="h-[32vh] w-auto shrink-0" aria-hidden>
      <rect x="22" y="16" width="36" height="152" rx="16" fill="#1e293b" stroke="white" strokeOpacity="0.4" />
      <rect x="30" y="36" width="20" height="108" rx="8" fill="#0f172a" />
      {inkHeight > 0 ? <rect x="33" y={inkY} width="14" height={inkHeight} rx="5" fill={ink} /> : null}
      <rect x="28" y="28" width="24" height="8" rx="2" fill="#334155" />
      <polygon points="30,168 50,168 40,198" fill="#e2e8f0" />
      {drip > 4 ? (
        <path
          d={`M40 198 C46 ${206 + drip * 0.25} 34 ${214 + drip * 0.45} 40 ${198 + drip}`}
          stroke="#2a9d8f"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}

export function ChallengeBoard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const endAtRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("pick");
  const [selected, setSelected] = useState<PresetMinutes | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<Phase>("pick");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const totalMs = (selected ?? 0) * 60 * 1000;
  const ratio = totalMs > 0 ? remainingMs / totalMs : 1;
  const urgent = running && remainingMs > 0 && remainingMs <= 15_000;
  const presetsLocked = phase === "pen" || phase === "review" || phase === "handoff";

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (!running) {
      return;
    }

    const timer = window.setInterval(() => {
      const endAt = endAtRef.current;
      if (endAt == null) {
        return;
      }
      const left = Math.max(0, endAt - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        endAtRef.current = null;
        setRunning(false);
        setPhase(phaseRef.current === "review" ? "complete" : "handoff");
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (phase === "handoff" || phase === "complete") {
      playDoneChime();
    }
  }, [phase]);

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === rootRef.current);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  function choose(minutes: PresetMinutes) {
    if (presetsLocked) {
      return;
    }
    setSelected(minutes);
    setRemainingMs(minutes * 60 * 1000);
    setPhase("pick");
    setRunning(false);
    endAtRef.current = null;
  }

  function begin(next: "pen" | "review") {
    if (selected == null) {
      return;
    }
    const duration = selected * 60 * 1000;
    endAtRef.current = Date.now() + duration;
    setRemainingMs(duration);
    setPhase(next);
    setRunning(true);
  }

  function pause() {
    if (!running || endAtRef.current == null) {
      return;
    }
    const left = Math.max(0, endAtRef.current - Date.now());
    endAtRef.current = null;
    setRemainingMs(left);
    setRunning(false);
  }

  function resume() {
    if (running || remainingMs <= 0 || (phase !== "pen" && phase !== "review")) {
      return;
    }
    endAtRef.current = Date.now() + remainingMs;
    setRunning(true);
  }

  function reset() {
    endAtRef.current = null;
    setRunning(false);
    setPhase("pick");
    setRemainingMs(0);
    setSelected(null);
  }

  function newRound() {
    if (selected == null) {
      reset();
      return;
    }
    endAtRef.current = null;
    setRunning(false);
    setPhase("pick");
    setRemainingMs(selected * 60 * 1000);
  }

  async function toggleFullscreen() {
    const node = rootRef.current;
    if (!node) {
      return;
    }
    if (document.fullscreenElement === node) {
      await document.exitFullscreen();
      return;
    }
    await node.requestFullscreen();
  }

  const showMessage = phase === "handoff" || phase === "complete" || (phase === "pick" && selected == null);
  const hero = phase === "handoff"
    ? "KALEMİ VER"
    : phase === "complete"
      ? "TUR BİTTİ"
      : phase === "pick" && selected == null
        ? "SÜRE SEÇ"
        : formatClock(remainingMs);
  const alarm = urgent || phase === "handoff";
  const penLabel =
    phase === "review"
      ? "Kalem arkadaşta"
      : phase === "handoff"
        ? "El değiştir"
        : phase === "complete"
          ? "Tur bitti"
          : "Kalem sende";

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-navy-950 text-white"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-20 h-80 w-80 rounded-full bg-brand-red/40 blur-3xl" />
        <div className="absolute -right-16 top-8 h-72 w-72 rounded-full bg-brand-yellow/35 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-brand-green/35 blur-3xl" />
      </div>

      <div className="relative flex items-center justify-between px-4 py-3 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-brand-yellow">
          Challenge · 3D kalem
        </p>
        <Link
          href="/instructor"
          className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10"
        >
          Panele dön
        </Link>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center gap-4 px-4 sm:flex-row sm:gap-10">
        <div className="flex flex-col items-center">
          <PenMeter ratio={selected ? ratio : 1} alarm={alarm} />
          <p className="mt-1 text-sm font-bold uppercase tracking-[0.18em] text-brand-yellow">{penLabel}</p>
        </div>
        <div className="max-w-4xl text-center">
          {phase === "pen" || phase === "review" ? (
            <p className={`mb-2 text-sm font-black uppercase tracking-[0.22em] sm:text-base ${phase === "review" ? "text-brand-green" : "text-brand-yellow"}`}>
              {phase === "review" ? "Değerlendir" : "3D kalem sende"}
            </p>
          ) : null}
          <p
            className={`font-black uppercase leading-none tracking-tight ${
              showMessage ? "text-[9vw] sm:text-[7vw]" : "text-[16vw] tabular-nums"
            } ${
              alarm
                ? "text-brand-red motion-safe:animate-pulse"
                : phase === "complete"
                  ? "text-brand-green"
                  : phase === "review"
                    ? "text-brand-green"
                    : running
                      ? "text-brand-yellow"
                      : "text-white"
            }`}
            style={
              alarm
                ? { textShadow: "0 0 42px rgb(230 57 70 / 0.7)" }
                : running
                  ? { textShadow: "0 0 36px rgb(255 183 3 / 0.45)" }
                  : undefined
            }
            aria-live="polite"
          >
            {hero}
          </p>
          <div className="mt-4 text-lg font-semibold text-white/90 sm:text-2xl">
            {phase === "pick" && selected != null ? (
              <p>
                Kalem {selected} dk, sonra değerlendirme {selected} dk. Hazır olunca başlat.
              </p>
            ) : null}
            {phase === "pick" && selected == null ? (
              <p>Süreyi seç. Kalem bitince aynı süreyle değerlendirme açılır.</p>
            ) : null}
            {phase === "pen" ? (
              <p>{running ? "Bitir, kalemi sıradaki arkadaşa ver." : "Duraklatıldı"}</p>
            ) : null}
            {phase === "handoff" ? (
              <p>Kalemi arkadaşına ver. Sen işini değerlendireceksin.</p>
            ) : null}
            {phase === "review" ? (
              <div>
                {!running ? <p className="mb-2 text-brand-yellow">Duraklatıldı</p> : null}
                <ul className="mx-auto max-w-xl space-y-1 text-left text-base sm:text-xl">
                  <li>1. Ne yaptın?</li>
                  <li>2. Neyi değiştirirdin?</li>
                  <li>3. Arkadaşına bir cümle söyle.</li>
                </ul>
              </div>
            ) : null}
            {phase === "complete" ? <p>Kalemler masada. Yeni tur için başlat.</p> : null}
          </div>
        </div>
      </div>

      <div className="relative space-y-3 px-4 pb-5 sm:px-8">
        <div className="mx-auto grid max-w-3xl grid-cols-3 gap-3">
          {PRESETS.map((minutes) => {
            const tone = PRESET_TONES[minutes];
            const active = selected === minutes;
            return (
              <button
                key={minutes}
                type="button"
                disabled={presetsLocked}
                onClick={() => choose(minutes)}
                className={`min-h-16 rounded-2xl text-xl font-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40 sm:min-h-20 sm:text-2xl ${
                  active ? tone.active : tone.idle
                }`}
              >
                {minutes} dk
              </button>
            );
          })}
        </div>
        <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-2">
          {running ? (
            <button
              type="button"
              onClick={pause}
              className="min-h-12 rounded-full bg-white px-6 text-sm font-bold text-navy-950"
            >
              Duraklat
            </button>
          ) : null}
          {!running && (phase === "pen" || phase === "review") && remainingMs > 0 ? (
            <button
              type="button"
              onClick={resume}
              className="min-h-12 rounded-full bg-brand-yellow px-6 text-sm font-bold text-navy-950"
            >
              Devam
            </button>
          ) : null}
          {phase === "pick" ? (
            <button
              type="button"
              onClick={() => begin("pen")}
              disabled={selected == null}
              className="min-h-12 rounded-full bg-brand-yellow px-8 text-sm font-black text-navy-950 disabled:opacity-40"
            >
              Başlat
            </button>
          ) : null}
          {phase === "handoff" ? (
            <button
              type="button"
              onClick={() => begin("review")}
              className="min-h-12 rounded-full bg-brand-green px-8 text-sm font-black text-white"
            >
              Değerlendirmeyi başlat
            </button>
          ) : null}
          {phase === "complete" ? (
            <button
              type="button"
              onClick={newRound}
              className="min-h-12 rounded-full bg-brand-yellow px-8 text-sm font-black text-navy-950"
            >
              Yeni tur
            </button>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="min-h-12 rounded-full border border-white/30 px-6 text-sm font-bold text-white"
          >
            Sıfırla
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="min-h-12 rounded-full border border-brand-yellow px-6 text-sm font-bold text-brand-yellow"
          >
            {isFullscreen ? "Tam ekrandan çık" : "Tam ekran"}
          </button>
        </div>
      </div>
    </div>
  );
}
