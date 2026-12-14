import { ProfileContext } from '@/lib/profile';
import { healthResponseSchema, homeFeedSchema, type HomeFeed } from '@xiey/shared';
import { createFileRoute } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/MotionPrimitives';
import { CornerMarks, PencilDivider, PencilSparkle, WashiTape } from '@/components/PencilDecor';
import { ArticlesSection } from '@/features/home/ArticlesSection';
import { FriendsSection } from '@/features/home/FriendsSection';
import { GallerySection } from '@/features/home/GallerySection';
import { ProjectsSection } from '@/features/home/ProjectsSection';
import { apiClient, resolveMediaUrl } from '@/lib/api';

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly feed: HomeFeed }
  | { readonly status: 'error'; readonly message: string };

function assertHttpOk(response: Response): void {
  if (!response.ok) {
    throw new Error(`API returned HTTP ${String(response.status)}`);
  }
}

function HomePage(): ReactElement {
  const { update } = useContext(ProfileContext);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const articlesPrimaryRef = useRef<HTMLDivElement | null>(null);
  const gallerySectionRef = useRef<HTMLElement | null>(null);
  const [compensationHeight, setCompensationHeight] = useState(0);

  useEffect(() => {
    if (state.status !== 'ready') {
      setCompensationHeight(0);
      return;
    }

    const articlesNode = articlesPrimaryRef.current;
    const galleryNode = gallerySectionRef.current;
    if (articlesNode === null || galleryNode === null) {
      return;
    }

    const updateHeightGap = (): void => {
      const articlesRect = articlesNode.getBoundingClientRect();
      const galleryRect = galleryNode.getBoundingClientRect();
      const isSideBySide = Math.abs(galleryRect.left - articlesRect.left) > 40;
      if (!isSideBySide) {
        setCompensationHeight(0);
        return;
      }
      // Subtract gap-7 (28px) between the article list and the compensation card.
      const gap = Math.floor(galleryNode.offsetHeight - articlesNode.offsetHeight - 28);
      setCompensationHeight(gap > 0 ? gap : 0);
    };

    updateHeightGap();

    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateHeightGap);
    observer?.observe(articlesNode);
    observer?.observe(galleryNode);
    window.addEventListener('resize', updateHeightGap);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateHeightGap);
    };
  }, [state]);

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
        healthResponseSchema.parse(healthRaw);

        if (controller.signal.aborted) return;
        update(feed.profile);
        setState({ status: 'ready', feed });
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
  }, [update]);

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

  const { feed } = state;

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
      label: '画廊',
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

        <div
          className={
            feed.profile.display.heroImageUrl !== ''
              ? 'grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.9fr)] xl:gap-14'
              : 'grid items-center gap-8'
          }
        >
          <div className="space-y-6">
            <div className="space-y-4">
              <h1 className="text-4xl font-bold tracking-tight leading-tight text-slate-900 sm:text-5xl xl:text-6xl">
                <span className="pencil-mark-pink px-1">{feed.profile.siteName}</span>
              </h1>
              <p className="max-w-xl text-base leading-7 text-slate-700 sm:text-lg sm:leading-8">
                {feed.profile.tagline}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-slate-600">
                <span className="font-semibold text-slate-800">{feed.profile.authorName}</span>
                <span>{feed.profile.role}</span>
              </div>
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
                  <p className="mt-0.5 text-sm text-slate-700 group-hover/stat:text-slate-900">
                    {stat.label}
                  </p>
                </a>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full bg-[#59b285]" />
              {feed.profile.location}
              <span className="text-slate-400">/</span> ONLINE
            </div>
          </div>
          {feed.profile.display.heroImageUrl !== '' ? (
            <div className="animate-sketch-float relative mx-auto w-full max-w-md lg:max-w-none">
              <WashiTape tone="amber" className="absolute -top-2.5 right-6 z-10 rotate-3" />
              <div className="border border-slate-300 bg-white p-3 shadow-[6px_6px_0_0_#e2e8f0] transition-transform duration-300 hover:-rotate-1 hover:shadow-[8px_8px_0_0_#d5dce7]">
                <div className="overflow-hidden border border-slate-200 bg-white">
                  <img
                    src={resolveMediaUrl(feed.profile.display.heroImageUrl)}
                    alt={feed.profile.siteName}
                    className="sketch-blend aspect-[4/3] w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] tracking-wider text-slate-400">
                  <span>FIG.00 // {feed.profile.siteName}</span>
                  <span>{feed.profile.location}</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <div className="hidden xl:block">
        <PencilDivider code="SECTION 01 & 02 // ARTICLES + GALLERY" />
      </div>
      <div className="xl:hidden">
        <PencilDivider code="SECTION 01 // ARTICLES" />
      </div>

      <div className="relative space-y-16 xl:grid xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] xl:items-stretch xl:gap-12 xl:space-y-0 2xl:grid-cols-[minmax(0,1.38fr)_minmax(0,0.82fr)] 2xl:gap-14">
        <Reveal immediate className="h-full">
          <ArticlesSection
            subtitle={feed.profile.display.articlesIntro}
            feed={feed}
            primaryContentRef={articlesPrimaryRef}
            compensationHeight={compensationHeight}
          />
        </Reveal>

        <div className="xl:hidden">
          <PencilDivider code="SECTION 02 // GALLERY" />
        </div>

        <Reveal immediate delayMs={90} className="h-full">
          <GallerySection
            subtitle={feed.profile.display.galleryIntro}
            items={feed.gallery}
            sectionRef={gallerySectionRef}
          />
        </Reveal>
      </div>

      <PencilDivider code="SECTION 03 // PROJECTS" />
      <Reveal>
        <ProjectsSection subtitle={feed.profile.display.projectsIntro} projects={feed.projects} />
      </Reveal>

      <PencilDivider code="SECTION 04 // FRIENDS" />
      <Reveal>
        <FriendsSection
          subtitle={feed.profile.display.friendsIntro}
          friends={feed.friends}
          profile={feed.profile}
        />
      </Reveal>
    </div>
  );
}

export const Route = createFileRoute('/')({
  component: HomePage,
});
