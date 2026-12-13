import { Link } from '@tanstack/react-router';
import type { ReactElement, ReactNode } from 'react';

interface NavItem {
  readonly label: string;
  readonly to: '/' | '/writing' | '/projects' | '/notes' | '/lab' | '/about';
}

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Writing', to: '/writing' },
  { label: 'Projects', to: '/projects' },
  { label: 'Notes', to: '/notes' },
  { label: 'Lab', to: '/lab' },
  { label: 'About', to: '/about' },
];

interface AppShellProps {
  readonly children: ReactNode;
}

export function AppShell({ children }: AppShellProps): ReactElement {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <Link
            to="/"
            className="font-mono text-sm font-semibold tracking-tight text-zinc-100 transition-colors hover:text-white"
          >
            xiey.site
          </Link>
          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-1 sm:gap-2"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{
                  className: 'bg-zinc-800 text-zinc-50',
                }}
                inactiveProps={{
                  className: 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100',
                }}
                className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">{children}</main>

      <footer className="border-t border-zinc-900 py-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 text-xs text-zinc-500">
          <span>React + Hono + Bun Strict Monorepo</span>
          <span className="font-mono">v0.1.0</span>
        </div>
      </footer>
    </div>
  );
}
