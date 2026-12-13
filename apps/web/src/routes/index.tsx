import {
  healthResponseSchema,
  type HealthResponse,
  homeFeedSchema,
  type HomeFeed,
} from '@xiey/shared';
import { createFileRoute } from '@tanstack/react-router';
import { type ReactElement, useEffect, useState } from 'react';
import { Reveal } from '@/components/MotionPrimitives';
import { CornerMarks, PencilDivider, PencilSparkle, WashiTape } from '@/components/PencilDecor';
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
      <div className="space-y-10 py-6">
        <div className="geek-panel h-64 animate-pulse p-8" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['a', 'b', 'c', 'd'].map((key) => (
            <div key={key} className="geek-card h-24 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="geek-panel hud-corners relative p-8">
        <CornerMarks />
        <p className="font-mono text-xs uppercase tracking-widest text-[#b54569]">API OFFLINE</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">暂未连接到 Hono 后端</h1>
        <p className="mt-2 text-sm text-slate-600">{state.message}</p>
        <p className="mt-4 font-mono text-xs text-slate-500">
          请在项目根目录执行{' '}
          <code className="border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-slate-900">
            bun run dev
          </code>{' '}
          或双击{' '}
          <code className="border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-slate-900">
            start.bat
          </code>
          。
        </p>
      </section>
    );
  }

  const { feed, health } = state;

  const quickStats: readonly {
    readonly code: string;
    readonly label: string;
    readonly count: number;
    readonly href: '#articles' | '#gallery' | '#projects' | '#friends';
    readonly barClass: string;
  }[] = [
    {
      code: '01',
      label: '文章',
      count: feed.articles.length,
      href: '#articles',
      barClass: 'bg-[#ea7c9c]',
    },
    {
      code: '02',
      label: '画廊作品',
      count: feed.gallery.length,
      href: '#gallery',
      barClass: 'bg-[#55a9dc]',
    },
    {
      code: '03',
      label: '项目集',
      count: feed.projects.length,
      href: '#projects',
      barClass: 'bg-[#59b285]',
    },
    {
      code: '04',
      label: '友情链接',
      count: feed.friends.length,
      href: '#friends',
      barClass: 'bg-[#df9f3d]',
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-20">
      <section className="geek-panel hud-corners group relative p-6 sm:p-9 xl:p-11">
        <CornerMarks />
        <WashiTape tone="sky" className="absolute -top-2.5 left-8 -rotate-2" />
        <PencilSparkle tone="pink" className="absolute right-5 top-5 hidden sm:block" />

        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.9fr] xl:gap-14">
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px]">
              <span className="inline-flex items-center gap-2 border border-slate-300 bg-white px-2.5 py-1 text-slate-700 shadow-[2px_2px_0_0_#e5e9f0]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#59b285] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#59b285]" />
                </span>
                <span>
                  SYS::ONLINE · {health.service} · {health.uptimeSeconds}s
                  <span className="animate-cursor-blink ml-0.5 inline-block text-slate-900">_</span>
                </span>
              </span>
              <span className="border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-500">
                LOC // {feed.profile.location}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                <span className="pencil-mark-pink px-1">{feed.profile.authorName}</span>
                <span className="ml-3 font-mono text-base font-normal text-slate-400 sm:text-lg">
                  / {feed.profile.siteName}
                </span>
              </h1>
              <p className="font-mono text-xs font-medium tracking-wide text-slate-600 sm:text-sm">
                {feed.profile.role}
              </p>
              <p className="max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                {feed.profile.tagline}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
              {quickStats.map((stat, idx) => (
                <a
                  key={stat.href}
                  href={stat.href}
                  style={{ animationDelay: `${String(idx * 65)}ms` }}
                  className="geek-card animate-item-pop group/stat block p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-slate-400">CH.{stat.code}</span>
                    <span
                      className={`h-1.5 w-4 rounded-full transition-all duration-300 group-hover/stat:w-7 ${stat.barClass}`}
                    />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 transition-transform duration-200 group-hover/stat:translate-x-0.5">
                    {String(stat.count).padStart(2, '0')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 group-hover/stat:text-slate-900">
                    {stat.label}
                  </p>
                </a>
              ))}
            </div>
          </div>

          <div className="animate-sketch-float relative mx-auto w-full max-w-md lg:max-w-none">
            <WashiTape tone="amber" className="absolute -top-2.5 right-6 z-10 rotate-3" />
            <div className="border border-slate-300 bg-white p-3 shadow-[6px_6px_0_0_#e2e8f0] transition-transform duration-300 hover:-rotate-1 hover:shadow-[8px_8px_0_0_#d5dce7]">
              <div className="overflow-hidden border border-slate-200 bg-white">
                <img
                  src="/art/hero-desk.jpg"
                  alt="二次元铅笔彩绘极客书桌主视觉"
                  className="sketch-blend aspect-[4/3] w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] tracking-wider text-slate-400">
                <span>FIG.00 // DESK SKETCH</span>
                <span>GRAPHITE + COLORED PENCIL</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="hidden xl:block">
        <PencilDivider code="SECTION 01 & 02 // ARTICLES + GALLERY" />
      </div>
      <div className="xl:hidden">
        <PencilDivider code="SECTION 01 // ARTICLES" />
      </div>

      <div className="relative space-y-16 xl:grid xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] xl:items-stretch xl:gap-12 xl:space-y-0 2xl:grid-cols-[minmax(0,1.38fr)_minmax(0,0.82fr)] 2xl:gap-14">
        <Reveal className="h-full">
          <ArticlesSection articles={feed.articles} />
        </Reveal>

        <div className="xl:hidden">
          <PencilDivider code="SECTION 02 // GALLERY" />
        </div>

        <Reveal delayMs={90} className="h-full">
          <GallerySection items={feed.gallery} />
        </Reveal>
      </div>

      <PencilDivider code="SECTION 03 // PROJECTS" />
      <Reveal>
        <ProjectsSection projects={feed.projects} />
      </Reveal>

      <PencilDivider code="SECTION 04 // FRIENDS" />
      <Reveal>
        <FriendsSection friends={feed.friends} profile={feed.profile} />
      </Reveal>
    </div>
  );
}

export const Route = createFileRoute('/')({
  component: HomePage,
});
