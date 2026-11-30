"use client";

import type { DeskbotEmotionId } from "@/shared/constants/deskbot";

type Props = {
  emotion: DeskbotEmotionId;
  awake?: boolean;
  className?: string;
  label?: string;
  /** Optional status line drawn on the OLED (e.g. Uyanıyorum…) */
  screenCaption?: string;
};

/**
 * Official Duko look: rounded orange triangle body, black OLED, cream eyes.
 * Matches Fennec / Birinci Seviye pitch art — not a generic prism mock.
 */
export function DeskbotFace({
  emotion,
  awake = true,
  className = "",
  label,
  screenCaption,
}: Props) {
  const e = awake ? emotion : "uykulu";
  const eyes = eyeLayout(e, awake);

  return (
    <div
      className={`deskbot-face relative aspect-square w-full max-w-[260px] ${className}`}
      role="img"
      aria-label={label ?? `Duko: ${awake ? emotion : "uyuyor"}`}
    >
      <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
        <defs>
          <filter id="dukoSoft" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#2C1810" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Body — rounded equilateral triangle like product art */}
        <path
          d="M100 18
             C108 18 168 148 170 156
             C172 164 166 172 158 172
             L42 172
             C34 172 28 164 30 156
             C32 148 92 18 100 18Z"
          fill="#F27D16"
          filter="url(#dukoSoft)"
        />
        {/* Soft right-edge shading */}
        <path
          d="M100 28
             C106 28 156 140 158 154
             C159 160 156 166 150 166
             L100 166 Z"
          fill="#EA580C"
          opacity="0.28"
        />

        {/* OLED bezel */}
        <rect x="58" y="78" width="84" height="52" rx="6" fill="#1C1917" />
        <rect x="62" y="82" width="76" height="44" rx="3" fill="#0A0A0A" />

        {screenCaption ? (
          <text
            x="100"
            y="94"
            textAnchor="middle"
            fill="#F5F0E8"
            fontSize="7"
            fontFamily="var(--font-heading), system-ui, sans-serif"
            fontWeight="700"
          >
            {screenCaption}
          </text>
        ) : null}

        {/* Eyes */}
        <g transform={screenCaption ? "translate(0 4)" : undefined}>
          <ellipse
            cx={86 + eyes.offsetX}
            cy={eyes.cy}
            rx={eyes.rx}
            ry={eyes.ry}
            fill="#F5F0E8"
          />
          <ellipse
            cx={114 + eyes.offsetX}
            cy={eyes.cy}
            rx={eyes.rx}
            ry={eyes.ry}
            fill="#F5F0E8"
          />
          {eyes.pupils ? (
            <>
              <circle cx={86 + eyes.offsetX + eyes.pupilDX} cy={eyes.cy + eyes.pupilDY} r={eyes.pupilR} fill="#2C1810" />
              <circle cx={114 + eyes.offsetX + eyes.pupilDX} cy={eyes.cy + eyes.pupilDY} r={eyes.pupilR} fill="#2C1810" />
            </>
          ) : null}
          {eyes.brows ? (
            <>
              <rect x={76} y={eyes.cy - eyes.ry - 7} width={18} height={3.5} rx={1.5} fill="#F5F0E8" transform={`rotate(${eyes.browAngle} 85 ${eyes.cy - eyes.ry - 5})`} />
              <rect x={106} y={eyes.cy - eyes.ry - 7} width={18} height={3.5} rx={1.5} fill="#F5F0E8" transform={`rotate(${-eyes.browAngle} 115 ${eyes.cy - eyes.ry - 5})`} />
            </>
          ) : null}
        </g>
      </svg>
    </div>
  );
}

type EyeLayout = {
  cy: number;
  rx: number;
  ry: number;
  pupils: boolean;
  pupilR: number;
  pupilDX: number;
  pupilDY: number;
  offsetX: number;
  brows: boolean;
  browAngle: number;
};

function eyeLayout(e: DeskbotEmotionId, awake: boolean): EyeLayout {
  const base: EyeLayout = {
    cy: 104,
    rx: 11,
    ry: 13,
    pupils: true,
    pupilR: 4.5,
    pupilDX: 0,
    pupilDY: 1,
    offsetX: 0,
    brows: false,
    browAngle: 0,
  };

  if (!awake) {
    return { ...base, ry: 1.8, pupils: false };
  }

  switch (e) {
    case "mutlu":
      return { ...base, ry: 7, pupils: false };
    case "saskin":
      return { ...base, rx: 13, ry: 15, pupilR: 5.5 };
    case "uykulu":
    case "yorgun":
      return { ...base, ry: 4, pupils: false };
    case "kizgin":
      return { ...base, ry: 9, brows: true, browAngle: -18, pupilDY: 2 };
    case "uzgun":
    case "agliyor":
      return { ...base, ry: 10, pupilDY: 3, brows: true, browAngle: 16 };
    case "merakli":
      return { ...base, offsetX: 3, pupilDX: 2 };
    case "dusunen":
      return { ...base, offsetX: -2, pupilDX: -2, pupilDY: -1 };
    case "kafasi_karisik":
      return { ...base, brows: true, browAngle: 12, pupilDX: 1 };
    case "emin_misin":
      return { ...base, ry: 11, brows: true, browAngle: 8, pupilR: 4 };
    default:
      return base;
  }
}
