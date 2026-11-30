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
 * Official Duko look: rounded orange triangle, black OLED, cream eye marks.
 * Happy = closed crescent eyes (matches Fennec tanıtım art).
 */
export function DeskbotFace({
  emotion,
  awake = true,
  className = "",
  label,
  screenCaption,
}: Props) {
  const e = awake ? emotion : "uykulu";

  return (
    <div
      className={`deskbot-face relative aspect-square w-full max-w-[260px] ${className}`}
      role="img"
      aria-label={label ?? `Duko: ${awake ? emotion : "uyuyor"}`}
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

        <g transform={screenCaption ? "translate(0 6)" : undefined}>
          <Eyes emotion={e} awake={awake} />
        </g>
      </svg>
    </div>
  );
}

function Eyes({ emotion, awake }: { emotion: DeskbotEmotionId; awake: boolean }) {
  const cream = "#F5F0E8";
  const ink = "#2C1810";

  if (!awake || emotion === "uykulu" || emotion === "yorgun") {
    return (
      <>
        <line x1="74" y1="104" x2="96" y2="104" stroke={cream} strokeWidth="4" strokeLinecap="round" />
        <line x1="104" y1="104" x2="126" y2="104" stroke={cream} strokeWidth="4" strokeLinecap="round" />
      </>
    );
  }

  // Official “Mutlu”: closed crescent eyes
  if (emotion === "mutlu") {
    return (
      <>
        <path
          d="M74 108 Q86 96 98 108"
          fill="none"
          stroke={cream}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M102 108 Q114 96 126 108"
          fill="none"
          stroke={cream}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </>
    );
  }

  if (emotion === "uzgun" || emotion === "agliyor") {
    return (
      <>
        <path
          d="M74 100 Q86 112 98 100"
          fill="none"
          stroke={cream}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M102 100 Q114 112 126 100"
          fill="none"
          stroke={cream}
          strokeWidth="5"
          strokeLinecap="round"
        />
        {emotion === "agliyor" ? (
          <>
            <circle cx="86" cy="118" r="2.2" fill={cream} opacity="0.85" />
            <circle cx="114" cy="120" r="2.2" fill={cream} opacity="0.85" />
          </>
        ) : null}
      </>
    );
  }

  if (emotion === "kizgin") {
    return (
      <>
        <path d="M72 96 L98 102" stroke={cream} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M128 96 L102 102" stroke={cream} strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="86" cy="110" rx="9" ry="7" fill={cream} />
        <ellipse cx="114" cy="110" rx="9" ry="7" fill={cream} />
        <circle cx="86" cy="111" r="3.5" fill={ink} />
        <circle cx="114" cy="111" r="3.5" fill={ink} />
      </>
    );
  }

  if (emotion === "saskin") {
    return (
      <>
        <ellipse cx="86" cy="104" rx="12" ry="14" fill={cream} />
        <ellipse cx="114" cy="104" rx="12" ry="14" fill={cream} />
        <circle cx="86" cy="104" r="5" fill={ink} />
        <circle cx="114" cy="104" r="5" fill={ink} />
      </>
    );
  }

  if (emotion === "merakli") {
    return (
      <>
        <ellipse cx="88" cy="104" rx="10" ry="12" fill={cream} />
        <ellipse cx="118" cy="104" rx="10" ry="12" fill={cream} />
        <circle cx="91" cy="104" r="4" fill={ink} />
        <circle cx="121" cy="104" r="4" fill={ink} />
      </>
    );
  }

  if (emotion === "dusunen") {
    return (
      <>
        <ellipse cx="84" cy="104" rx="10" ry="11" fill={cream} />
        <ellipse cx="112" cy="104" rx="10" ry="11" fill={cream} />
        <circle cx="81" cy="103" r="4" fill={ink} />
        <circle cx="109" cy="103" r="4" fill={ink} />
        <circle cx="132" cy="90" r="2" fill={cream} opacity="0.7" />
        <circle cx="138" cy="82" r="1.5" fill={cream} opacity="0.55" />
      </>
    );
  }

  if (emotion === "kafasi_karisik") {
    return (
      <>
        <path d="M74 94 L92 98" stroke={cream} strokeWidth="3" strokeLinecap="round" />
        <path d="M126 92 L108 98" stroke={cream} strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="86" cy="108" rx="10" ry="10" fill={cream} />
        <ellipse cx="114" cy="108" rx="10" ry="10" fill={cream} />
        <circle cx="88" cy="108" r="4" fill={ink} />
        <circle cx="116" cy="108" r="4" fill={ink} />
      </>
    );
  }

  if (emotion === "emin_misin") {
    return (
      <>
        <ellipse cx="86" cy="104" rx="10" ry="11" fill={cream} />
        <ellipse cx="114" cy="104" rx="10" ry="11" fill={cream} />
        <circle cx="86" cy="106" r="3.5" fill={ink} />
        <circle cx="114" cy="106" r="3.5" fill={ink} />
        <path
          d="M92 122 Q100 128 108 122"
          fill="none"
          stroke={cream}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.8"
        />
      </>
    );
  }

  // default open eyes
  return (
    <>
      <ellipse cx="86" cy="104" rx="10" ry="12" fill={cream} />
      <ellipse cx="114" cy="104" rx="10" ry="12" fill={cream} />
      <circle cx="86" cy="105" r="4" fill={ink} />
      <circle cx="114" cy="105" r="4" fill={ink} />
    </>
  );
}
