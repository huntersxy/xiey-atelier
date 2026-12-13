import type { ReactElement, ReactNode } from 'react';

interface SectionHeaderProps {
  readonly index: string;
  readonly title: string;
  readonly subtitle: string;
  readonly count: number;
  readonly actions?: ReactNode;
}

export function SectionHeader({
  index,
  title,
  subtitle,
  count,
  actions,
}: SectionHeaderProps): ReactElement {
  return (
    <div className="flex flex-col gap-5 border-b border-zinc-800/80 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5 font-mono text-xs tracking-widest text-zinc-500">
          <span>{index}</span>
          <span className="h-px w-6 bg-zinc-800" />
          <span className="tabular-nums">{String(count).padStart(2, '0')} ITEMS</span>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">{title}</h2>
        <p className="max-w-xl text-sm leading-relaxed text-zinc-400">{subtitle}</p>
      </div>
      {actions !== undefined ? <div className="flex flex-wrap gap-1.5">{actions}</div> : null}
    </div>
  );
}
