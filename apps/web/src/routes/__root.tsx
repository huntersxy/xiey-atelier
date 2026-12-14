import { createRootRoute, Link, Outlet, useLocation } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { AppShell } from '@/components/AppShell';
import { CornerMarks } from '@/components/PencilDecor';
import { ThemeProvider } from '@/lib/theme';

function supportsNativeViewTransitions(): boolean {
  return typeof document !== 'undefined' && 'startViewTransition' in document;
}

function RootLayout(): ReactElement {
  const pathname = useLocation({ select: (location) => location.pathname });

  return (
    <ThemeProvider>
      <AppShell>
        {supportsNativeViewTransitions() ? (
          <Outlet />
        ) : (
          <div key={pathname} className="animate-page-enter">
            <Outlet />
          </div>
        )}
      </AppShell>
    </ThemeProvider>
  );
}

function NotFoundPage(): ReactElement {
  return (
    <section className="geek-panel hud-corners relative max-w-lg space-y-4 p-8">
      <CornerMarks />
      <p className="font-mono text-xs uppercase tracking-widest text-slate-400 dark:text-slate-500">
        ERR // 404
      </p>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">页面未找到</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        当前请求的路由尚未绘制，请返回首页继续浏览。
      </p>
      <Link
        to="/"
        className="geek-btn inline-flex border border-slate-800 bg-white px-4 py-2 font-mono text-xs font-medium text-slate-900 shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[3px_3px_0_0_#070a0f] dark:hover:bg-slate-100 dark:hover:text-slate-950"
      >
        返回首页
      </Link>
    </section>
  );
}

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});
