"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const PRESETS = [3, 5, 10] as const;
type PresetMinutes = (typeof PRESETS)[number];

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

const PRESET_TONES: Record<
  PresetMinutes,
  { idle: string; active: string }
> = {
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

function Hourglass({ ratio, alarm }: { ratio: number; alarm: boolean }) {
  const top = Math.max(0, Math.min(1, ratio));
  const bottom = 1 - top;
  const falling = alarm ? "bg-brand-red" : "bg-brand-yellow";
  const collected = alarm ? "bg-primary-hover" : "bg-brand-green";

  return (
    <div className="relative h-[34vh] w-[18vh] min-w-16 shrink-0" aria-hidden>
      <div
        className="absolute inset-x-0 top-0 h-[46%] bg-white/10"
        style={{ clipPath: "polygon(8% 0, 92% 0, 50% 100%)" }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[46%]"
        style={{ clipPath: "polygon(8% 0, 92% 0, 50% 100%)" }}
      >
        <div
          className={`absolute inset-x-[18%] bottom-0 transition-[height] duration-200 ${falling}`}
          style={{ height: `${top * 100}%` }}
        />
      </div>
      <div className={`absolute left-1/2 top-[44%] h-[12%] w-[6%] -translate-x-1/2 rounded-full ${falling}`} />
      <div
        className="absolute inset-x-0 bottom-0 h-[46%] bg-white/10"
        style={{ clipPath: "polygon(50% 0, 8% 100%, 92% 100%)" }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[46%]"
        style={{ clipPath: "polygon(50% 0, 8% 100%, 92% 100%)" }}
      >
        <div
          className={`absolute inset-x-[18%] bottom-0 transition-[height] duration-200 ${collected}`}
          style={{ height: `${bottom * 100}%` }}
        />
      </div>
    </div>
  );
}

export function ChallengeBoard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const endAtRef = useRef<number | null>(null);
  const [selected, setSelected] = useState<PresetMinutes | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const totalMs = (selected ?? 0) * 60 * 1000;
  const ratio = totalMs > 0 ? remainingMs / totalMs : 1;
  const urgent = running && remainingMs > 0 && remainingMs <= 15_000;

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
        setDone(true);
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!done) {
      return;
    }
    playDoneChime();
  }, [done]);

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === rootRef.current);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  function startPreset(minutes: PresetMinutes) {
    const duration = minutes * 60 * 1000;
    endAtRef.current = Date.now() + duration;
    setSelected(minutes);
    setRemainingMs(duration);
    setDone(false);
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
    if (running || done || remainingMs <= 0 || selected == null) {
      return;
    }
    endAtRef.current = Date.now() + remainingMs;
    setRunning(true);
  }

  function reset() {
    endAtRef.current = null;
    setRunning(false);
    setDone(false);
    setRemainingMs(0);
    setSelected(null);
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

  const clockLabel = done
    ? "Süre doldu"
    : selected
      ? formatClock(remainingMs)
      : "Süreyi seç";

  const alarm = done || urgent;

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
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-brand-yellow">Challenge</p>
        <Link
          href="/instructor"
          className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10"
        >
          Panele dön
        </Link>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-4 sm:flex-row sm:gap-12">
        <Hourglass ratio={selected ? ratio : 1} alarm={alarm} />
        <div className="text-center">
          <p
            className={`font-black tabular-nums leading-none tracking-tight ${
              done
                ? "text-[12vw] text-brand-red motion-safe:animate-pulse"
                : urgent
                  ? "text-[18vw] text-brand-red"
                  : running
                    ? "text-[18vw] text-brand-yellow"
                    : "text-[18vw] text-white"
            }`}
            style={
              alarm
                ? { textShadow: "0 0 42px rgb(230 57 70 / 0.7)" }
                : running
                  ? { textShadow: "0 0 36px rgb(255 183 3 / 0.55)" }
                  : undefined
            }
            aria-live="polite"
          >
            {done ? "SÜRE DOLDU" : clockLabel}
          </p>
          {selected && !done ? (
            <p className="mt-3 text-lg font-semibold text-brand-green sm:text-2xl">
              {selected} dakika
              {running ? "" : remainingMs > 0 ? " · duraklatıldı" : ""}
            </p>
          ) : null}
        </div>
      </div>

      <div className="relative space-y-3 px-4 pb-5 sm:px-8">
        <div className="mx-auto grid max-w-3xl grid-cols-3 gap-3">
          {PRESETS.map((minutes) => {
            const active = selected === minutes;
            const tone = PRESET_TONES[minutes];
            return (
              <button
                key={minutes}
                type="button"
                onClick={() => startPreset(minutes)}
                className={`min-h-16 rounded-2xl text-xl font-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-20 sm:text-2xl ${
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
          ) : (
            <button
              type="button"
              onClick={resume}
              disabled={selected == null || done || remainingMs <= 0}
              className="min-h-12 rounded-full bg-brand-yellow px-6 text-sm font-bold text-navy-950 disabled:opacity-40"
            >
              Devam
            </button>
          )}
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
