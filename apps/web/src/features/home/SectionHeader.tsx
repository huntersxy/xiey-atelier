import type { ReactElement, ReactNode } from 'react';
import { type PencilTone, PencilUnderline } from '@/components/PencilDecor';

interface SectionHeaderProps {
  readonly index: string;
  readonly jpTag: string;
  readonly title: string;
  readonly subtitle: string;
  readonly count: number;
  readonly tone: PencilTone;
  readonly stackOnDesktop?: boolean;
  readonly actions?: ReactNode;
}

const INDEX_ACCENTS: Readonly<Record<PencilTone, string>> = {
  pink: 'text-[#be185d] dark:text-[#f472b6]',
  sky: 'text-[#0e7490] dark:text-[#38e8ff]',
  mint: 'text-[#047857] dark:text-[#34d399]',
  amber: 'text-[#5b21b6] dark:text-[#c4b5fd]',
};

export function SectionHeader({
  index,
  jpTag,
  title,
  subtitle,
  count,
  tone,
  stackOnDesktop = false,
  actions,
}: SectionHeaderProps): ReactElement {
  const cleanTag = jpTag.replaceAll('//', '·').trim();

  return (
    <div
      className={`flex flex-col gap-5 border-b border-[#7c4dff]/20 pb-5 md:flex-row md:items-end md:justify-between dark:border-[#a78bfa]/20 ${
        stackOnDesktop ? 'xl:min-h-[164px] xl:flex-col xl:items-start xl:justify-between' : ''
      }`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs tracking-wider text-slate-500 dark:text-slate-400">
          <span className={`font-bold ${INDEX_ACCENTS[tone]}`}>{index}.</span>
          <span>{cleanTag}</span>
          <span aria-hidden="true" className="text-[#7c4dff]/45 dark:text-[#38e8ff]/45">
            ·
          </span>
          <span className="tabular-nums text-slate-600 dark:text-slate-300">
            {String(count).padStart(2, '0')} 项
          </span>
        </div>
        <div className="inline-block">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1a1830] sm:text-3xl dark:text-[#f8f9ff]">
            {title}
          </h2>
          <PencilUnderline tone={tone} className="mt-1" />
        </div>
        {subtitle ? (
          <p className="wrap-anywhere max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions !== undefined ? <div className="flex flex-wrap gap-1.5">{actions}</div> : null}
    </div>
  );
}
