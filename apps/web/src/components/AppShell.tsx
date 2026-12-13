import { Link } from '@tanstack/react-router';
import type { ReactElement, ReactNode } from 'react';

interface SectionAnchor {
  readonly label: string;
  readonly href: '#articles' | '#gallery' | '#projects' | '#friends';
  readonly index: string;
}

const SECTION_ANCHORS: readonly SectionAnchor[] = [
  { index: '01', label: '文章', href: '#articles' },
  { index: '02', label: '画廊', href: '#gallery' },
  { index: '03', label: '项目集', href: '#projects' },
  { index: '04', label: '友情链接', href: '#friends' },
];

interface AppShellProps {
  readonly children: ReactNode;
}

export function AppShell({ children }: AppShellProps): ReactElement {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <Link
            to="/"
            className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-zinc-100 transition-colors hover:text-white"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
            <span>xiey.site</span>
          </Link>

          <nav aria-label="首页板块导航" className="flex flex-wrap items-center gap-1 sm:gap-2">
            {SECTION_ANCHORS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="flex items-baseline gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100"
              >
                <span className="hidden font-mono text-[11px] text-zinc-600 sm:inline">
                  {item.index}
                </span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12 sm:py-16">{children}</main>

      <footer className="border-t border-zinc-900 py-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-start justify-between gap-2 px-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <span>xiey.site · 文章 · 画廊 · 项目集 · 友情链接</span>
          <span className="font-mono">React 19 · Hono RPC · Bun</span>
        </div>
      </footer>
    </div>
  );
}
