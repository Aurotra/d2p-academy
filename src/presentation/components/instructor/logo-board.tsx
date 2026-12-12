"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { SITE_LOGO_SRC, SITE_NAME } from "@/shared/constants/site";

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
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-navy-900/70">D2P logo</p>
          <Link
            href="/instructor"
            className="rounded-full border border-navy-900/20 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-navy-950/5"
          >
            Panele dön
          </Link>
        </div>
      )}

      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        className="flex flex-1 items-center justify-center px-6"
        aria-label={isFullscreen ? "Tam ekrandan çık" : "Logoyu tam ekran yap"}
      >
        <img
          src={SITE_LOGO_SRC}
          alt={`${SITE_NAME} logosu`}
          className={
            isFullscreen
              ? "max-h-screen w-auto max-w-screen object-contain"
              : "max-h-[78vh] w-auto max-w-[92vw] object-contain"
          }
          decoding="async"
        />
      </button>

      {isFullscreen ? null : (
        <div className="flex justify-center pb-5">
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="min-h-12 rounded-full bg-navy-950 px-6 text-sm font-bold text-white"
          >
            Tam ekran
          </button>
        </div>
      )}
    </div>
  );
}
