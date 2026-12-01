"use client";

import {
  deskbotEyeSrc,
  type DeskbotEmotionId,
} from "@/shared/constants/deskbot";

type Props = {
  emotion: DeskbotEmotionId;
  awake?: boolean;
  className?: string;
  label?: string;
  /** Optional status line above the OLED eyes */
  screenCaption?: string;
};

/**
 * Official Duko body + real OLED eye sprites from the device catalog.
 */
export function DeskbotFace({
  emotion,
  awake = true,
  className = "",
  label,
  screenCaption,
}: Props) {
  const eyeId: DeskbotEmotionId = awake ? emotion : "kapali";

  return (
    <div
      className={`deskbot-face relative aspect-square w-full max-w-[260px] ${className}`}
      role="img"
      aria-label={label ?? `Duko: ${awake ? emotion : "kapalı"}`}
    >
      <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden>
        <defs>
          <filter id="dukoSoft" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="8"
              stdDeviation="6"
              floodColor="#2C1810"
              floodOpacity="0.18"
            />
          </filter>
          <clipPath id="dukoOledClip">
            <rect x="62" y="82" width="76" height="44" rx="3" />
          </clipPath>
        </defs>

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
        <path
          d="M100 28
             C106 28 156 140 158 154
             C159 160 156 166 150 166
             L100 166 Z"
          fill="#EA580C"
          opacity="0.28"
        />

        <rect x="58" y="78" width="84" height="52" rx="6" fill="#1C1917" />
        <rect x="62" y="82" width="76" height="44" rx="3" fill="#0A0A0A" />

        {screenCaption ? (
          <text
            x="100"
            y="92"
            textAnchor="middle"
            fill="#F5F0E8"
            fontSize="6.5"
            fontFamily="var(--font-heading), system-ui, sans-serif"
            fontWeight="700"
          >
            {screenCaption}
          </text>
        ) : null}

        <image
          href={deskbotEyeSrc(eyeId)}
          x="64"
          y={screenCaption ? 92 : 86}
          width="72"
          height={screenCaption ? 30 : 36}
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#dukoOledClip)"
          style={{ imageRendering: "pixelated" }}
        />
      </svg>
    </div>
  );
}
