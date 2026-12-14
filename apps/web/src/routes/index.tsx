import { ProfileContext } from '@/lib/profile';
import { createFileRoute } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/MotionPrimitives';
import { CornerMarks, PencilDivider, PencilSparkle, WashiTape } from '@/components/PencilDecor';
import { ArticlesSection } from '@/features/home/ArticlesSection';
import { FriendsSection } from '@/features/home/FriendsSection';
import { GallerySection } from '@/features/home/GallerySection';
import { ProjectsSection } from '@/features/home/ProjectsSection';
import { resolveMediaUrl } from '@/lib/api';
import { loadHomeData } from '@/lib/routeData';

function HomePending(): ReactElement {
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

function HomePage(): ReactElement {
  const { update } = useContext(ProfileContext);
  const state = Route.useLoaderData();
  const articlesPrimaryRef = useRef<HTMLDivElement | null>(null);
  const gallerySectionRef = useRef<HTMLElement | null>(null);
  const [compensationHeight, setCompensationHeight] = useState(0);

  useEffect(() => {
    if (state.status === 'ready') {
      update(state.feed.profile);
    }
  }, [state, update]);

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

  if (state.status === 'error') {
    return (
      <section className="geek-panel hud-corners relative p-8">
        <CornerMarks />
        <p className="font-mono text-xs uppercase tracking-widest text-[#b54569] dark:text-[#f093ae]">
          API OFFLINE
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
          暂未连接到 Hono 后端
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{state.message}</p>
        <p className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400">
          请在项目根目录执行{' '}
          <code className="border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            bun run dev
          </code>{' '}
          或双击{' '}
          <code className="border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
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
              <h1 className="text-4xl font-bold tracking-tight leading-tight text-slate-900 sm:text-5xl xl:text-6xl dark:text-slate-100">
                <span className="pencil-mark-pink px-1">{feed.profile.siteName}</span>
              </h1>
              <p className="max-w-xl text-base leading-7 text-slate-700 sm:text-lg sm:leading-8 dark:text-slate-300">
                {feed.profile.tagline}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {feed.profile.authorName}
                </span>
                <span>{feed.profile.role}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
              {quickStats.map((stat) => (
                <a key={stat.href} href={stat.href} className="geek-card group/stat block p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                      CH.{stat.code}
                    </span>
                    <span
                      className={`h-1.5 w-4 rounded-full transition-all duration-300 group-hover/stat:w-7 ${stat.barClass}`}
                    />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 transition-transform duration-200 group-hover/stat:translate-x-0.5 dark:text-slate-100">
                    {String(stat.count).padStart(2, '0')}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-700 group-hover/stat:text-slate-900 dark:text-slate-400 dark:group-hover/stat:text-slate-100">
                    {stat.label}
                  </p>
                </a>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-[#59b285]" />
              {feed.profile.location}
              <span className="text-slate-400 dark:text-slate-600">/</span> ONLINE
            </div>
          </div>
          {feed.profile.display.heroImageUrl !== '' ? (
            <div className="animate-sketch-float relative mx-auto w-full max-w-md lg:max-w-none">
              <WashiTape tone="amber" className="absolute -top-2.5 right-6 z-10 rotate-3" />
              <div className="border border-slate-300 bg-white p-3 shadow-[6px_6px_0_0_#e2e8f0] transition-transform duration-300 hover:-rotate-1 hover:shadow-[8px_8px_0_0_#d5dce7] dark:border-slate-700/90 dark:bg-[#19212f] dark:shadow-[6px_6px_0_0_rgba(5,8,14,0.72)] dark:hover:shadow-[8px_8px_0_0_rgba(5,8,14,0.88)]">
                <div className="overflow-hidden border border-slate-200 bg-white dark:border-slate-700/80 dark:bg-[#dce2ec]">
                  <img
                    src={resolveMediaUrl(feed.profile.display.heroImageUrl)}
                    alt={feed.profile.siteName}
                    className="sketch-blend aspect-[4/3] w-full object-cover transition-transform duration-500 hover:scale-[1.03] dark:brightness-[0.92] dark:contrast-[1.03]"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between font-mono text-[10px] tracking-wider text-slate-400 dark:text-slate-500">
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
  loader: ({ abortController }) => loadHomeData(abortController.signal),
  staleTime: 15_000,
  preloadStaleTime: 30_000,
  pendingComponent: HomePending,
  component: HomePage,
});
