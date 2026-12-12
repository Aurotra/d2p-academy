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

function Hourglass({ ratio }: { ratio: number }) {
  const top = Math.max(0, Math.min(1, ratio));
  const bottom = 1 - top;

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
          className="absolute inset-x-[18%] bottom-0 bg-[#f4c56d]"
          style={{ height: `${top * 100}%` }}
        />
      </div>
      <div className="absolute left-1/2 top-[44%] h-[12%] w-[6%] -translate-x-1/2 rounded-full bg-[#f4c56d]" />
      <div
        className="absolute inset-x-0 bottom-0 h-[46%] bg-white/10"
        style={{ clipPath: "polygon(50% 0, 8% 100%, 92% 100%)" }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[46%]"
        style={{ clipPath: "polygon(50% 0, 8% 100%, 92% 100%)" }}
      >
        <div
          className="absolute inset-x-[18%] bottom-0 bg-[#e8a23a]"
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

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col bg-[#07111f] text-white"
    >
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#f4c56d]">Challenge</p>
        <Link
          href="/instructor"
          className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10"
        >
          Panele dön
        </Link>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 sm:flex-row sm:gap-12">
        <Hourglass ratio={selected ? ratio : 1} />
        <div className="text-center">
          <p
            className={`font-black tabular-nums leading-none tracking-tight ${
              done
                ? "text-[12vw] text-[#fb7185] motion-safe:animate-pulse"
                : urgent
                  ? "text-[18vw] text-[#fb7185]"
                  : "text-[18vw] text-white"
            }`}
            aria-live="polite"
          >
            {done ? "SÜRE DOLDU" : clockLabel}
          </p>
          {selected && !done ? (
            <p className="mt-3 text-lg font-semibold text-white/70 sm:text-2xl">
              {selected} dakika
              {running ? "" : remainingMs > 0 ? " · duraklatıldı" : ""}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3 px-4 pb-5 sm:px-8">
        <div className="mx-auto grid max-w-3xl grid-cols-3 gap-3">
          {PRESETS.map((minutes) => {
            const active = selected === minutes;
            return (
              <button
                key={minutes}
                type="button"
                onClick={() => startPreset(minutes)}
                className={`min-h-16 rounded-2xl text-xl font-black sm:min-h-20 sm:text-2xl ${
                  active
                    ? "bg-[#f4c56d] text-[#07111f]"
                    : "border border-white/20 bg-white/5 text-white hover:bg-white/10"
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
              className="min-h-12 rounded-full bg-white px-6 text-sm font-bold text-[#07111f]"
            >
              Duraklat
            </button>
          ) : (
            <button
              type="button"
              onClick={resume}
              disabled={selected == null || done || remainingMs <= 0}
              className="min-h-12 rounded-full bg-white px-6 text-sm font-bold text-[#07111f] disabled:opacity-40"
            >
              Devam
            </button>
          )}
          <button
            type="button"
            onClick={reset}
            className="min-h-12 rounded-full border border-white/25 px-6 text-sm font-bold text-white"
          >
            Sıfırla
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="min-h-12 rounded-full border border-[#f4c56d]/60 px-6 text-sm font-bold text-[#f4c56d]"
          >
            {isFullscreen ? "Tam ekrandan çık" : "Tam ekran"}
          </button>
        </div>
      </div>
    </div>
  );
}
