"use client";

import { useEffect, useRef, useState } from "react";

import { DeskbotFace } from "@/presentation/components/deskbot/deskbot-face";
import type { DeskbotEmotionId } from "@/shared/constants/deskbot";

const BLOCKS = [
  { id: "start", label: "Başladığında" },
  { id: "blink", label: "Göz kırp" },
  { id: "look", label: "Bak: sağa" },
] as const;

type BlockId = (typeof BLOCKS)[number]["id"];

type Phase = "idle" | "loading" | "blink" | "look" | "done";

export function DeskbotBlocksDemo() {
  const [selected, setSelected] = useState<Record<BlockId, boolean>>({
    start: true,
    blink: true,
    look: false,
  });
  const [phase, setPhase] = useState<Phase>("idle");
  const [emotion, setEmotion] = useState<DeskbotEmotionId>("mutlu");
  const [status, setStatus] = useState("Blokları aç, sonra yükle.");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const selectedCount = BLOCKS.filter((b) => selected[b.id]).length;
  const busy = phase !== "idle" && phase !== "done";

  function clearTimers() {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  function later(ms: number, fn: () => void) {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }

  function toggle(id: BlockId) {
    if (busy) return;
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
    setPhase("idle");
    setEmotion("merakli");
    setStatus("Hazır olunca “Duko’ya yükle”ye bas.");
  }

  function upload() {
    if (busy) return;
    if (selectedCount === 0) {
      setStatus("Önce en az bir blok aç.");
      setEmotion("emin_misin");
      return;
    }

    clearTimers();
    setPhase("loading");
    setEmotion("merakli");
    setStatus("Öğreniyorum…");

    later(900, () => {
      if (selected.blink) {
        setPhase("blink");
        setEmotion("uykulu");
        setStatus("Göz kırp…");
        later(450, () => setEmotion("mutlu"));
      }

      const afterBlink = selected.blink ? 900 : 0;
      later(afterBlink, () => {
        if (selected.look) {
          setPhase("look");
          setEmotion("merakli");
          setStatus("Bak: sağa…");
        }

        const afterLook = selected.look ? 900 : 200;
        later(afterLook, () => {
          setPhase("done");
          setEmotion("mutlu");
          setStatus("Öğrendim! Program bende.");
        });
      });
    });
  }

  return (
    <div className="relative z-10 mx-auto w-full max-w-sm">
      <div className="rounded-[2rem] border-[10px] border-[#1c1917] bg-[#1c1917] p-3 shadow-xl">
        <div className="rounded-[1.35rem] bg-[var(--db-cream)] px-4 pb-5 pt-4">
          <p className="text-center text-xs font-extrabold tracking-[0.2em] text-[var(--db-ink-soft)]">
            BLOKLAR
          </p>

          <ul className="mt-4 space-y-2">
            {BLOCKS.map((b) => {
              const on = selected[b.id];
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={on}
                    onClick={() => toggle(b.id)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-3 text-left text-sm font-semibold transition disabled:cursor-wait ${
                      on
                        ? "bg-[var(--db-orange)] text-white shadow-sm"
                        : "bg-white text-[var(--db-ink)] ring-1 ring-[rgba(44,24,16,0.12)] hover:ring-[rgba(242,125,22,0.45)]"
                    }`}
                  >
                    <span>{b.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wide ${
                        on ? "bg-white/25" : "bg-[rgba(44,24,16,0.06)]"
                      }`}
                    >
                      {on ? "AÇIK" : "KAPALI"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            disabled={busy}
            onClick={upload}
            className="db-btn mt-4 w-full !rounded-xl disabled:cursor-wait disabled:opacity-70"
          >
            {busy ? "Yükleniyor…" : "Duko'ya yükle"}
          </button>

          <div className="mt-4 flex items-center justify-center gap-3">
            <DeskbotFace
              emotion={emotion}
              awake
              className="max-w-[88px] shrink-0"
              label={status}
              screenCaption={phase === "loading" ? "Öğreniyorum…" : undefined}
            />
            <p className="min-h-[2.5rem] max-w-[9rem] text-sm font-bold leading-snug text-[var(--db-orange-deep)]">
              {status}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
