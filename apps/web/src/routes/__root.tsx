import { createRootRoute, Link, Outlet } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { AppShell } from '@/components/AppShell';

function RootLayout(): ReactElement {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function NotFoundPage(): ReactElement {
  return (
    <section className="space-y-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">404</p>
      <h1 className="text-2xl font-semibold text-zinc-100">Page not found</h1>
      <p className="text-sm text-zinc-400">The requested route does not exist yet.</p>
      <Link
        to="/"
        className="inline-flex rounded-md border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-900"
      >
        Back to Home
      </Link>
    </section>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});
