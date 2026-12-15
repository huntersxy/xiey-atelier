import type { ReactElement } from 'react';

export type PencilTone = 'pink' | 'sky' | 'mint' | 'amber';

interface PencilUnderlineProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function PencilUnderline({ className = '' }: PencilUnderlineProps): ReactElement {
  return (
    <div className={`mt-2 flex items-center gap-1.5 ${className}`} aria-hidden="true">
      <span className="h-[2px] w-10 bg-[#5b5bd6] dark:bg-[#818cf8]" />
      <span className="h-[2px] w-4 bg-slate-300 dark:bg-slate-600" />
      <span className="h-[2px] w-1.5 bg-slate-300/70 dark:bg-slate-700" />
    </div>
  );
}

interface WashiTapeProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function WashiTape({ className = '' }: WashiTapeProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={`washi-tape-anim pointer-events-none block h-[2px] w-12 bg-gradient-to-r from-transparent via-[#5b5bd6]/55 to-transparent dark:via-[#818cf8]/60 ${className}`}
    />
  );
}

interface PencilSparkleProps {
  readonly tone: PencilTone;
  readonly className?: string;
}

export function PencilSparkle({ className = '' }: PencilSparkleProps): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
      className={`h-4 w-4 text-slate-400/70 dark:text-slate-500/70 ${className}`}
    >
      <path d="M12 4v16M4 12h16" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CornerMarks(): ReactElement {
  return (
    <>
      <span
        aria-hidden="true"
        className="hud-tl pointer-events-none absolute -left-px -top-px h-3.5 w-3.5 rounded-tl-2xl border-l border-t border-slate-400/45 dark:border-slate-500/40"
      />
      <span
        aria-hidden="true"
        className="hud-tr pointer-events-none absolute -right-px -top-px h-3.5 w-3.5 rounded-tr-2xl border-r border-t border-slate-400/45 dark:border-slate-500/40"
      />
      <span
        aria-hidden="true"
        className="hud-bl pointer-events-none absolute -bottom-px -left-px h-3.5 w-3.5 rounded-bl-2xl border-b border-l border-slate-400/45 dark:border-slate-500/40"
      />
      <span
        aria-hidden="true"
        className="hud-br pointer-events-none absolute -bottom-px -right-px h-3.5 w-3.5 rounded-br-2xl border-b border-r border-slate-400/45 dark:border-slate-500/40"
      />
    </>
  );
}

interface PencilDividerProps {
  readonly code: string;
}

export function PencilDivider({ code }: PencilDividerProps): ReactElement {
  const cleanLabel = code.replaceAll('//', '·').trim();

  return (
    <div
      aria-hidden="true"
      className="relative flex items-center gap-4 py-1 font-mono text-[10px] tracking-[0.22em] text-slate-400 dark:text-slate-500"
    >
      <span className="relative h-px flex-1 overflow-hidden bg-gradient-to-r from-transparent via-slate-300/80 to-slate-300/80 dark:via-slate-700/80 dark:to-slate-700/80">
        <span className="animate-divider-glint absolute inset-0 origin-right bg-gradient-to-r from-transparent via-[#5b5bd6]/55 to-transparent dark:via-[#818cf8]/60" />
      </span>
      <span className="flex shrink-0 items-center gap-2.5">
        <span className="text-[#5b5bd6]/60 dark:text-[#818cf8]/60">+</span>
        <span>{cleanLabel}</span>
        <span className="text-[#5b5bd6]/60 dark:text-[#818cf8]/60">+</span>
      </span>
      <span className="relative h-px flex-1 overflow-hidden bg-gradient-to-l from-transparent via-slate-300/80 to-slate-300/80 dark:via-slate-700/80 dark:to-slate-700/80">
        <span className="animate-divider-glint absolute inset-0 origin-left bg-gradient-to-l from-transparent via-[#5b5bd6]/55 to-transparent dark:via-[#818cf8]/60" />
      </span>
    </div>
  );
}

export function HeroPixelOrbiters(): ReactElement | null {
  return null;
}
