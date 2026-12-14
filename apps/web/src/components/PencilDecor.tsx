import type { ReactElement } from 'react';

export type PencilTone = 'pink' | 'sky' | 'mint' | 'amber';

const TONE_HEX: Readonly<Record<PencilTone, { readonly stroke: string; readonly soft: string }>> = {
  pink: { stroke: '#ea7c9c', soft: '#f9d3df' },
  sky: { stroke: '#55a9dc', soft: '#cde8f8' },
  mint: { stroke: '#59b285', soft: '#cdebd9' },
  amber: { stroke: '#df9f3d', soft: '#f9e4bc' },
};

interface PencilUnderlineProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function PencilUnderline({ tone, className = '' }: PencilUnderlineProps): ReactElement {
  const palette = TONE_HEX[tone];
  return (
    <svg viewBox="0 0 180 14" fill="none" aria-hidden="true" className={`h-3 w-36 ${className}`}>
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
        strokeWidth="1.6"
        strokeLinecap="round"
        className="animate-pencil-draw"
        style={{ animationDelay: '120ms' }}
      />
      <path
        d="M12 11.6 C 55 9.8, 110 12.1, 168 9.2"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeDasharray="3 3"
        className="text-slate-600 dark:text-slate-400"
      />
    </svg>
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
      viewBox="0 0 92 22"
      fill="none"
      aria-hidden="true"
      className={`washi-tape-anim pointer-events-none h-5 w-20 drop-shadow-[1px_2px_0_rgba(148,163,184,0.35)] dark:opacity-75 dark:drop-shadow-[1px_2px_0_rgba(0,0,0,0.55)] ${className}`}
    >
      <path
        d="M4 2 L88 1 L91 7 L87 13 L90 20 L3 21 L1 14 L5 8 Z"
        fill={palette.soft}
        fillOpacity="0.86"
        stroke={palette.stroke}
        strokeOpacity="0.45"
        strokeWidth="0.9"
        className="dark:fill-opacity-40"
      />
      <g stroke={palette.stroke} strokeOpacity="0.28" strokeWidth="1.2">
        <line x1="14" y1="2" x2="8" y2="20" />
        <line x1="28" y1="2" x2="22" y2="20" />
        <line x1="42" y1="2" x2="36" y2="20" />
        <line x1="56" y1="2" x2="50" y2="20" />
        <line x1="70" y1="2" x2="64" y2="20" />
        <line x1="84" y1="2" x2="78" y2="20" />
      </g>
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
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`animate-sparkle-float h-7 w-7 dark:opacity-80 ${className}`}
    >
      <path
        d="M18 3 C18.5 12 20 15.5 31 18 C20 20.5 18.5 24 18 33 C17.5 24 16 20.5 5 18 C16 15.5 17.5 12 18 3 Z"
        fill={palette.soft}
        stroke={palette.stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
        className="dark:fill-slate-800/70"
      />
      <circle
        cx="29"
        cy="8"
        r="2"
        stroke="currentColor"
        strokeWidth="1.1"
        className="text-slate-500 dark:text-slate-400"
      />
      <path
        d="M7 26 L7 31 M4.5 28.5 L9.5 28.5"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        className="text-slate-500 dark:text-slate-400"
      />
    </svg>
  );
}

export function CornerMarks(): ReactElement {
  return (
    <>
      <span
        aria-hidden="true"
        className="hud-tl pointer-events-none absolute -left-px -top-px h-2.5 w-2.5 border-l-2 border-t-2 border-slate-700 dark:border-slate-400"
      />
      <span
        aria-hidden="true"
        className="hud-tr pointer-events-none absolute -right-px -top-px h-2.5 w-2.5 border-r-2 border-t-2 border-slate-700 dark:border-slate-400"
      />
      <span
        aria-hidden="true"
        className="hud-bl pointer-events-none absolute -bottom-px -left-px h-2.5 w-2.5 border-b-2 border-l-2 border-slate-700 dark:border-slate-400"
      />
      <span
        aria-hidden="true"
        className="hud-br pointer-events-none absolute -bottom-px -right-px h-2.5 w-2.5 border-b-2 border-r-2 border-slate-700 dark:border-slate-400"
      />
    </>
  );
}

interface PencilDividerProps {
  readonly code: string;
}

export function PencilDivider({ code }: PencilDividerProps): ReactElement {
  return (
    <div
      aria-hidden="true"
      className="flex items-center gap-3 py-2 text-slate-400 dark:text-slate-500"
    >
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      <svg viewBox="0 0 48 12" fill="none" className="h-3 w-12">
        <path
          d="M2 6 Q 10 1, 18 6 T 34 6 T 46 6"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          className="animate-pencil-draw"
        />
      </svg>
      <span className="font-mono text-[10px] tracking-[0.2em] text-slate-400 dark:text-slate-500">
        {code}
      </span>
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}
