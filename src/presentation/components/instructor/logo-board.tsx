"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const WORDMARK_SRC = "/d2p-wordmark.svg";

export function LogoBoard() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === rootRef.current);
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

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

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-white">
      {isFullscreen ? null : (
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-navy-900/70">
              Fotoğraf arka planı
            </p>
            <p className="mt-1 text-sm text-navy-900/70">
              Tam ekranda yalnızca d2p logosu kalır. Çıkmak için Esc.
            </p>
          </div>
          <Link
            href="/instructor"
            className="rounded-full border border-navy-900/20 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-950/5"
          >
            Panele dön
          </Link>
        </div>
      )}

      <div className="flex flex-1 items-center justify-center px-4">
        <img
          src={WORDMARK_SRC}
          alt="d2p logosu"
          className={
            isFullscreen
              ? "h-auto w-[min(96vw,168vh)] max-w-none object-contain"
              : "h-auto w-[min(92vw,150vh)] max-w-none object-contain"
          }
          decoding="async"
        />
      </div>

      {isFullscreen ? null : (
        <div className="flex justify-center pb-6">
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="min-h-12 rounded-full bg-navy-950 px-8 text-sm font-bold text-white"
          >
            Tam ekran
          </button>
        </div>
      )}
    </div>
  );
}
