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
      className={`flex flex-col gap-5 border-b border-slate-900/[0.08] pb-5 md:flex-row md:items-end md:justify-between dark:border-slate-400/[0.12] ${
        stackOnDesktop ? 'xl:min-h-[164px] xl:flex-col xl:items-start xl:justify-between' : ''
      }`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs tracking-wider text-slate-400 dark:text-slate-500">
          <span className="font-semibold text-[#5b5bd6] dark:text-[#818cf8]">{index}.</span>
          <span>{cleanTag}</span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            /
          </span>
          <span className="tabular-nums text-slate-500 dark:text-slate-400">
            {String(count).padStart(2, '0')} 项
          </span>
        </div>
        <div className="inline-block">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#11131a] sm:text-3xl dark:text-[#f4f6fb]">
            {title}
          </h2>
          <PencilUnderline tone={tone} />
        </div>
        {subtitle ? (
          <p className="wrap-anywhere max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {subtitle}
          </p>
        ) : null}
      </div>
      {actions !== undefined ? <div className="flex flex-wrap gap-1.5">{actions}</div> : null}
    </div>
  );
}
