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
  return (
    <div
      className={`flex flex-col gap-5 border-b border-slate-300/80 pb-5 md:flex-row md:items-end md:justify-between ${
        stackOnDesktop ? 'xl:min-h-[164px] xl:flex-col xl:items-start xl:justify-between' : ''
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.16em] text-slate-400">
          <span className="border border-slate-300 bg-white px-1.5 py-0.5 font-semibold text-slate-700 shadow-[2px_2px_0_0_#e5e9f0]">
            CH.{index}
          </span>
          <span>{jpTag}</span>
          <span className="h-px w-5 bg-slate-300" />
          <span className="tabular-nums text-slate-500">
            {String(count).padStart(2, '0')} ENTRIES
          </span>
        </div>
        <div className="inline-block">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
          <PencilUnderline tone={tone} className="mt-1" />
        </div>
        {subtitle && (
          <p className="wrap-anywhere max-w-xl text-sm leading-relaxed text-slate-600">
            {subtitle}
          </p>
        )}
      </div>
      {actions !== undefined ? <div className="flex flex-wrap gap-1.5">{actions}</div> : null}
    </div>
  );
}
