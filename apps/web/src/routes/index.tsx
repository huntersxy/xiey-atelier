import {
  healthResponseSchema,
  type HealthResponse,
  homeFeedSchema,
  type HomeFeed,
} from '@xiey/shared';
import { createFileRoute } from '@tanstack/react-router';
import { type ReactElement, useEffect, useState } from 'react';
import { ArticlesSection } from '@/features/home/ArticlesSection';
import { FriendsSection } from '@/features/home/FriendsSection';
import { GallerySection } from '@/features/home/GallerySection';
import { ProjectsSection } from '@/features/home/ProjectsSection';
import { apiClient } from '@/lib/api';

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly feed: HomeFeed; readonly health: HealthResponse }
  | { readonly status: 'error'; readonly message: string };

function assertHttpOk(response: Response): void {
  if (!response.ok) {
    throw new Error(`API returned HTTP ${String(response.status)}`);
  }
}

function HomePage(): ReactElement {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function load(): Promise<void> {
      try {
        const [homeRes, healthRes] = await Promise.all([
          apiClient.api.v1.home.$get(undefined, { init: { signal: controller.signal } }),
          apiClient.api.v1.health.$get(undefined, { init: { signal: controller.signal } }),
        ]);

        assertHttpOk(homeRes);
        assertHttpOk(healthRes);

        const [homeRaw, healthRaw]: [unknown, unknown] = await Promise.all([
          homeRes.json(),
          healthRes.json(),
        ]);

        const feed = homeFeedSchema.parse(homeRaw);
        const health = healthResponseSchema.parse(healthRaw);

        setState({ status: 'ready', feed, health });
      } catch (error: unknown) {
        if (controller.signal.aborted) {
          return;
        }
        const message = error instanceof Error ? error.message : '无法连接后端 API 服务';
        setState({ status: 'error', message });
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <div className="space-y-12 py-6">
        <div className="space-y-4">
          <div className="h-6 w-44 animate-pulse rounded-full bg-zinc-900" />
          <div className="h-12 w-72 animate-pulse rounded-lg bg-zinc-900" />
          <div className="h-5 w-full max-w-xl animate-pulse rounded bg-zinc-900" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['a', 'b', 'c', 'd'].map((key) => (
            <div
              key={key}
              className="h-24 animate-pulse rounded-xl border border-zinc-900 bg-zinc-900/40"
            />
          ))}
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-8">
        <p className="font-mono text-xs uppercase tracking-widest text-amber-300">API Offline</p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-100">暂未连接到 Hono 后端</h1>
        <p className="mt-2 text-sm text-zinc-400">{state.message}</p>
        <p className="mt-4 font-mono text-xs text-zinc-500">
          请在项目根目录执行 <code className="text-zinc-200">bun run dev</code> 同时启动 API
          与前端。
        </p>
      </section>
    );
  }

  const { feed, health } = state;

  const quickStats: readonly {
    readonly label: string;
    readonly count: number;
    readonly href: '#articles' | '#gallery' | '#projects' | '#friends';
  }[] = [
    { label: '文章', count: feed.articles.length, href: '#articles' },
    { label: '画廊作品', count: feed.gallery.length, href: '#gallery' },
    { label: '项目集', count: feed.projects.length, href: '#projects' },
    { label: '友情链接', count: feed.friends.length, href: '#friends' },
  ];

  return (
    <div className="space-y-24">
      <section className="space-y-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1 font-mono text-xs text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>
              {health.service} · online · {health.uptimeSeconds}s
            </span>
          </span>
          <span className="font-mono text-xs text-zinc-500">{feed.profile.location}</span>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-50 sm:text-5xl">
            {feed.profile.authorName}
            <span className="ml-3 font-mono text-lg font-normal text-zinc-500 sm:text-xl">
              / {feed.profile.siteName}
            </span>
          </h1>
          <p className="text-sm font-medium text-amber-200/90">{feed.profile.role}</p>
          <p className="max-w-2xl text-base leading-relaxed text-zinc-400">
            {feed.profile.tagline}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickStats.map((stat) => (
            <a
              key={stat.href}
              href={stat.href}
              className="group rounded-xl border border-zinc-800/80 bg-zinc-900/35 px-4 py-3.5 transition-colors hover:border-zinc-700 hover:bg-zinc-900/70"
            >
              <p className="font-mono text-2xl font-semibold tabular-nums text-zinc-100 group-hover:text-amber-200">
                {String(stat.count).padStart(2, '0')}
              </p>
              <p className="mt-1 text-xs text-zinc-400">{stat.label}</p>
            </a>
          ))}
        </div>
      </section>

      <ArticlesSection articles={feed.articles} />
      <GallerySection items={feed.gallery} />
      <ProjectsSection projects={feed.projects} />
      <FriendsSection friends={feed.friends} profile={feed.profile} />
    </div>
  );
}

export const Route = createFileRoute('/')({
  component: HomePage,
});
