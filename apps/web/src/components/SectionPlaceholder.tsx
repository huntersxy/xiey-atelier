import type { ReactElement } from 'react';

interface SectionPlaceholderProps {
  readonly title: string;
  readonly description: string;
  readonly plannedScope: readonly string[];
}

export function SectionPlaceholder({
  title,
  description,
  plannedScope,
}: SectionPlaceholderProps): ReactElement {
  return (
    <section className="space-y-8">
      <header className="space-y-3 border-b border-zinc-800/80 pb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">Module Skeleton</p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-50">{title}</h1>
        <p className="max-w-2xl text-zinc-400">{description}</p>
      </header>

      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6">
        <h2 className="text-sm font-medium text-zinc-200">Suggested extension points</h2>
        <ul className="mt-4 space-y-2 text-sm text-zinc-400">
          {plannedScope.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
