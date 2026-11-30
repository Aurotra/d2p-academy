"use client";

import type { DeskbotEmotionId } from "@/shared/constants/deskbot";

type Props = {
  emotion: DeskbotEmotionId;
  awake?: boolean;
  className?: string;
  label?: string;
};

/** OLED-style triangular DeskBot face — CSS transitions between emotions. */
export function DeskbotFace({
  emotion,
  awake = true,
  className = "",
  label,
}: Props) {
  const e = awake ? emotion : "uykulu";

  return (
    <div
      className={`deskbot-face relative aspect-[5/6] w-full max-w-[280px] ${className}`}
      role="img"
      aria-label={label ?? `Duko yüzü: ${awake ? emotion : "uyuyor"}`}
    >
      <svg viewBox="0 0 200 240" className="h-full w-full drop-shadow-lg" aria-hidden>
        <defs>
          <linearGradient id="deskbotBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F9E4C8" />
            <stop offset="45%" stopColor="#F27D16" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id="deskbotSide" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9A3412" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </defs>
        {/* Prism body */}
        <polygon points="100,12 188,210 12,210" fill="url(#deskbotBody)" />
        <polygon points="100,12 188,210 148,210 100,48" fill="url(#deskbotSide)" opacity="0.35" />
        {/* Screen bezel */}
        <rect x="58" y="72" width="84" height="78" rx="10" fill="#1C1917" />
        <rect x="64" y="78" width="72" height="66" rx="6" fill="#0C0A09" />
        {/* Eyes */}
        <g className={`deskbot-eyes deskbot-eyes--${e}`}>
          <ellipse
            className="deskbot-eye deskbot-eye--l"
            cx="86"
            cy="102"
            rx={eyeRx(e, awake)}
            ry={eyeRy(e, awake)}
            fill="#F27D16"
          />
          <ellipse
            className="deskbot-eye deskbot-eye--r"
            cx="114"
            cy="102"
            rx={eyeRx(e, awake)}
            ry={eyeRy(e, awake)}
            fill="#F27D16"
          />
          {e === "saskin" && awake ? (
            <>
              <circle cx="86" cy="102" r="4" fill="#1C1917" />
              <circle cx="114" cy="102" r="4" fill="#1C1917" />
            </>
          ) : null}
        </g>
        {/* Mouth */}
        <path
          d={mouthPath(e, awake)}
          fill="none"
          stroke="#F27D16"
          strokeWidth="3"
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
        {/* Touch button hint */}
        <circle cx="100" cy="198" r="8" fill="#292524" stroke="#F27D16" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function eyeRx(e: DeskbotEmotionId, awake: boolean): number {
  if (!awake) return 10;
  switch (e) {
    case "uykulu":
      return 11;
    case "saskin":
      return 14;
    case "ofkeli":
      return 10;
    case "utanmis":
      return 9;
    default:
      return 11;
  }
}

function eyeRy(e: DeskbotEmotionId, awake: boolean): number {
  if (!awake) return 1.5;
  switch (e) {
    case "uykulu":
      return 3;
    case "saskin":
      return 14;
    case "mutlu":
    case "gururlu":
    case "heyecanli":
      return 10;
    case "ofkeli":
      return 6;
    case "merakli":
      return 12;
    case "dusunen":
      return 8;
    default:
      return 9;
  }
}

function mouthPath(e: DeskbotEmotionId, awake: boolean): string {
  if (!awake) return "M 88 128 Q 100 124 112 128";
  switch (e) {
    case "mutlu":
    case "gururlu":
      return "M 84 126 Q 100 142 116 126";
    case "uzgun":
      return "M 84 134 Q 100 122 116 134";
    case "saskin":
      return "M 96 128 A 6 8 0 1 0 96.1 128";
    case "uykulu":
      return "M 88 130 Q 100 126 112 130";
    case "ofkeli":
      return "M 86 132 L 114 132";
    case "merakli":
      return "M 90 128 Q 100 136 110 128";
    case "heyecanli":
      return "M 82 124 Q 100 146 118 124";
    case "utanmis":
      return "M 90 130 Q 100 134 110 130";
    case "sakin":
      return "M 88 130 L 112 130";
    case "dusunen":
      return "M 92 128 Q 104 132 112 126";
    default:
      return "M 88 128 Q 100 134 112 128";
  }
}
