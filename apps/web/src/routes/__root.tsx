import { createRootRoute, Link, Outlet, useLocation } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { AppShell } from '@/components/AppShell';
import { CornerMarks } from '@/components/PencilDecor';

function supportsNativeViewTransitions(): boolean {
  return typeof document !== 'undefined' && 'startViewTransition' in document;
}

function RootLayout(): ReactElement {
  const pathname = useLocation({ select: (location) => location.pathname });

  if (supportsNativeViewTransitions()) {
    return (
      <AppShell>
        <Outlet />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div key={pathname} className="animate-page-enter">
        <Outlet />
      </div>
    </AppShell>
  );
}

function NotFoundPage(): ReactElement {
  return (
    <section className="geek-panel hud-corners relative max-w-lg space-y-4 p-8">
      <CornerMarks />
      <p className="font-mono text-xs uppercase tracking-widest text-slate-400">ERR // 404</p>
      <h1 className="text-2xl font-bold text-slate-900">页面未找到</h1>
      <p className="text-sm text-slate-600">当前请求的路由尚未绘制，请返回首页继续浏览。</p>
      <Link
        to="/"
        className="geek-btn inline-flex border border-slate-800 bg-white px-4 py-2 font-mono text-xs font-medium text-slate-900 shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-900 hover:text-white"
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
