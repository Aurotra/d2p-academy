"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { SITE_LOGO_SRC, SITE_NAME } from "@/shared/constants/site";

/**
 * Full-bleed brand backdrop for classroom projection / photo boards.
 * Click or press F → fullscreen; ESC exits. UI fades so the logo stays clean on camera.
 */
export function ProjectionBackdrop() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);

  const bumpHint = useCallback(() => {
    setHintVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setHintVisible(false), 2600);
  }, []);

  const enterFullscreen = useCallback(async () => {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      }
    } catch {
      /* browser may require gesture; F11 still works */
    }
    bumpHint();
  }, [bumpHint]);

  const exitFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        /* ignore */
      }
    }
  }, []);

  useEffect(() => {
    bumpHint();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [bumpHint]);

  useEffect(() => {
    function onFs() {
      setIsFullscreen(Boolean(document.fullscreenElement));
      bumpHint();
    }
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [bumpHint]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        void exitFullscreen();
        return;
      }
      if (event.key === "f" || event.key === "F" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (document.fullscreenElement) void exitFullscreen();
        else void enterFullscreen();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enterFullscreen, exitFullscreen]);

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={`${SITE_NAME} projeksiyon arka planı`}
      className="relative flex h-[100dvh] w-full cursor-pointer select-none items-center justify-center overflow-hidden bg-white"
      onClick={() => {
        if (document.fullscreenElement) bumpHint();
        else void enterFullscreen();
      }}
      onMouseMove={bumpHint}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SITE_LOGO_SRC}
        alt=""
        className="relative z-[1] h-auto w-[min(78vw,920px)] object-contain"
        draggable={false}
      />

      <div
        className={`absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-white via-white/90 to-transparent px-4 pb-6 pt-16 transition-opacity duration-300 ${
          hintVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className="rounded-xl border border-navy-950/15 bg-navy-950/5 px-4 py-2.5 text-sm font-semibold text-navy-950 backdrop-blur hover:bg-navy-950/10"
            onClick={() => void (isFullscreen ? exitFullscreen() : enterFullscreen())}
          >
            {isFullscreen ? "Tam ekrandan çık" : "Tam ekran"}
          </button>
          <p className="text-center text-xs text-navy-950/55">
            Tıkla veya F / Space · ESC çıkış · Fotoğraf için arka plan
          </p>
        </div>
      </div>
    </div>
  );
}
