import type { ReactElement } from 'react';

export type PencilTone = 'pink' | 'sky' | 'mint' | 'amber';

const TONE_HEX: Readonly<
  Record<PencilTone, { readonly stroke: string; readonly soft: string; readonly accent: string }>
> = {
  pink: { stroke: '#ec4899', soft: '#fbcfe8', accent: '#7c4dff' },
  sky: { stroke: '#06b6d4', soft: '#cffafe', accent: '#7c4dff' },
  mint: { stroke: '#10b981', soft: '#d1fae5', accent: '#22d3ee' },
  amber: { stroke: '#7c4dff', soft: '#ede9fe', accent: '#ec4899' },
};

interface PencilUnderlineProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function PencilUnderline({ tone, className = '' }: PencilUnderlineProps): ReactElement {
  const palette = TONE_HEX[tone];
  return (
    <div className={`relative h-2.5 w-36 overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 180 14" fill="none" className="h-full w-full">
        <path
          d="M3 9.5 C 34 4.5, 78 12.2, 118 7.5 C 142 4.8, 162 8.2, 177 6.2"
          stroke={palette.soft}
          strokeWidth="6"
          strokeLinecap="round"
          className="animate-pencil-draw dark:opacity-35"
        />
        <path
          d="M2 8.8 C 36 5.2, 74 11.4, 115 7.2 C 144 4.2, 163 8.0, 178 6.4"
          stroke={palette.stroke}
          strokeWidth="2"
          strokeLinecap="round"
          className="animate-pencil-draw"
          style={{ animationDelay: '100ms' }}
        />
        <rect x="166" y="4" width="4" height="4" fill={palette.accent} />
        <rect x="173" y="4" width="4" height="4" fill={palette.stroke} />
      </svg>
    </div>
  );
}

interface WashiTapeProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function WashiTape({ tone, className = '' }: WashiTapeProps): ReactElement {
  const palette = TONE_HEX[tone];
  return (
    <svg
      viewBox="0 0 88 14"
      fill="none"
      aria-hidden="true"
      className={`washi-tape-anim pointer-events-none h-3.5 w-20 drop-shadow-[0_2px_8px_rgba(124,77,255,0.28)] dark:opacity-95 dark:drop-shadow-[0_2px_10px_rgba(56,232,255,0.32)] ${className}`}
    >
      <path
        d="M6 1 H82 L87 7 L82 13 H6 L1 7 Z"
        fill={palette.soft}
        fillOpacity="0.82"
        stroke={palette.stroke}
        strokeOpacity="0.72"
        strokeWidth="1.2"
        className="dark:fill-[#171a36]"
      />
      <rect
        x="14"
        y="5.5"
        width="38"
        height="3"
        rx="1.5"
        fill={palette.stroke}
        fillOpacity="0.75"
      />
      <rect x="57" y="5" width="4" height="4" fill={palette.accent} />
      <rect x="65" y="5" width="4" height="4" fill={palette.stroke} fillOpacity="0.6" />
      <rect x="73" y="5" width="4" height="4" fill={palette.accent} fillOpacity="0.5" />
    </svg>
  );
}

interface PencilSparkleProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function PencilSparkle({ tone, className = '' }: PencilSparkleProps): ReactElement {
  const palette = TONE_HEX[tone];
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`animate-sparkle-float h-8 w-8 drop-shadow-[0_0_8px_rgba(124,77,255,0.38)] ${className}`}
    >
      <path
        d="M19 3 C19.8 13 21.5 16.5 34 19 C21.5 21.5 19.8 25 19 35 C18.2 25 16.5 21.5 4 19 C16.5 16.5 18.2 13 19 3 Z"
        fill={palette.soft}
        stroke={palette.stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="dark:fill-[#1d1c38]"
      />
      <rect x="30" y="6" width="5" height="5" fill={palette.accent} />
      <rect x="6" y="29" width="4" height="4" fill={palette.stroke} />
      <path
        d="M9 9 L9 14 M6.5 11.5 L11.5 11.5"
        stroke={palette.accent}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CornerMarks(): ReactElement {
  return (
    <>
      <span
        aria-hidden="true"
        className="hud-tl pointer-events-none absolute -left-px -top-px h-4 w-4 rounded-tl-2xl border-l-2 border-t-2 border-[#7c4dff]/80 dark:border-[#38e8ff]/85"
      />
      <span
        aria-hidden="true"
        className="hud-tr pointer-events-none absolute -right-px -top-px h-4 w-4 rounded-tr-2xl border-r-2 border-t-2 border-[#06b6d4]/80 dark:border-[#f472b6]/85"
      />
      <span
        aria-hidden="true"
        className="hud-bl pointer-events-none absolute -bottom-px -left-px h-4 w-4 rounded-bl-2xl border-b-2 border-l-2 border-[#ec4899]/80 dark:border-[#a78bfa]/85"
      />
      <span
        aria-hidden="true"
        className="hud-br pointer-events-none absolute -bottom-px -right-px h-4 w-4 rounded-br-2xl border-b-2 border-r-2 border-[#7c4dff]/80 dark:border-[#38e8ff]/85"
      />
    </>
  );
}

interface PencilDividerProps {
  readonly code: string;
}

export function PencilDivider({ code }: PencilDividerProps): ReactElement {
  const cleanLabel = code.replaceAll('//', '·').trim();
  const segments = [0, 1, 2, 3, 4, 5];

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden border-y border-[#7c4dff]/20 bg-white/65 py-2 backdrop-blur-xs dark:border-[#a78bfa]/20 dark:bg-[#111327]/70"
    >
      <div className="animate-marquee flex w-max items-center gap-6 font-mono text-[11px] font-medium tracking-[0.22em] text-[#5b21b6]/75 dark:text-[#c4b5fd]/80">
        {[0, 1].map((loop) => (
          <div key={loop} className="flex shrink-0 items-center gap-6">
            {segments.map((idx) => (
              <span key={`${String(loop)}-${String(idx)}`} className="flex items-center gap-6">
                <span>{cleanLabel}</span>
                <span className="text-[#06b6d4] dark:text-[#38e8ff]">✦</span>
                <span className="text-[#ec4899] dark:text-[#f472b6]">◆</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HeroPixelOrbiters(): ReactElement {
  return (
    <>
      <div
        aria-hidden="true"
        className="animate-orbit-bob pointer-events-none absolute -left-3 -top-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl border border-[#06b6d4]/60 bg-white/85 text-[#06b6d4] shadow-[0_8px_20px_-6px_rgba(6,182,212,0.45)] backdrop-blur-md dark:border-[#38e8ff]/65 dark:bg-[#13162c]/85 dark:text-[#38e8ff]"
      >
        <svg viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
          <path d="M8 1l6 3.5v7L8 15l-6-3.5v-7L8 1zm0 2.1L3.9 5.5 8 7.9l4.1-2.4L8 3.1z" />
        </svg>
      </div>
      <div
        aria-hidden="true"
        className="animate-orbit-bob-reverse pointer-events-none absolute -bottom-3 -right-2 z-20 flex h-9 w-9 items-center justify-center rounded-xl border border-[#ec4899]/60 bg-white/85 text-[#ec4899] shadow-[0_8px_20px_-6px_rgba(236,72,153,0.45)] backdrop-blur-md dark:border-[#f472b6]/65 dark:bg-[#13162c]/85 dark:text-[#f472b6]"
      >
        <svg viewBox="0 0 14 12" fill="currentColor" className="h-4 w-4">
          <path d="M2 0h3v2h2v2H7V2h2V0h3v2h2v4h-2v2h-2v2H8v2H6v-2H4V8H2V6H0V2h2V0z" />
        </svg>
      </div>
    </>
  );
}
