import { ProfileContext } from '@/lib/profile';
import { createFileRoute } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useRef, useState } from 'react';
import { HoloTiltFrame, Reveal } from '@/components/MotionPrimitives';
import {
  CornerMarks,
  HeroPixelOrbiters,
  PencilDivider,
  PencilSparkle,
} from '@/components/PencilDecor';
import { ArticlesSection } from '@/features/home/ArticlesSection';
import { FriendsSection } from '@/features/home/FriendsSection';
import { GallerySection } from '@/features/home/GallerySection';
import { ProjectsSection } from '@/features/home/ProjectsSection';
import { resolveMediaUrl } from '@/lib/api';
import { loadHomeData } from '@/lib/routeData';

function HomePending(): ReactElement {
  return (
    <div className="space-y-10 py-6">
      <div className="geek-panel h-72 animate-pulse p-8" />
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
        <p className="font-mono text-xs tracking-widest text-[#be185d] dark:text-[#f472b6]">
          连接中断
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#1a1830] dark:text-[#eef0ff]">
          暂未连接到 Hono 后端
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{state.message}</p>
        <p className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400">
          请在项目根目录执行{' '}
          <code className="border border-[#7c4dff]/30 bg-[#f5f3ff] px-1.5 py-0.5 text-[#5b21b6] dark:border-[#a78bfa]/35 dark:bg-[#1d1c38] dark:text-[#c4b5fd]">
            bun run dev
          </code>{' '}
          或双击{' '}
          <code className="border border-[#7c4dff]/30 bg-[#f5f3ff] px-1.5 py-0.5 text-[#5b21b6] dark:border-[#a78bfa]/35 dark:bg-[#1d1c38] dark:text-[#c4b5fd]">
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
    readonly accentText: string;
  }[] = [
    {
      code: '01',
      label: '文章',
      count: feed.articles.length,
      href: '#articles',
      barClass: 'from-[#ec4899] to-[#7c4dff]',
      accentText: 'group-hover/stat:text-[#be185d] dark:group-hover/stat:text-[#f472b6]',
    },
    {
      code: '02',
      label: '画廊',
      count: feed.gallery.length,
      href: '#gallery',
      barClass: 'from-[#06b6d4] to-[#7c4dff]',
      accentText: 'group-hover/stat:text-[#0e7490] dark:group-hover/stat:text-[#38e8ff]',
    },
    {
      code: '03',
      label: '项目集',
      count: feed.projects.length,
      href: '#projects',
      barClass: 'from-[#10b981] to-[#06b6d4]',
      accentText: 'group-hover/stat:text-[#047857] dark:group-hover/stat:text-[#34d399]',
    },
    {
      code: '04',
      label: '友情链接',
      count: feed.friends.length,
      href: '#friends',
      barClass: 'from-[#7c4dff] to-[#ec4899]',
      accentText: 'group-hover/stat:text-[#5b21b6] dark:group-hover/stat:text-[#c4b5fd]',
    },
  ];

  return (
    <div className="space-y-14 sm:space-y-18">
      <section className="geek-panel hud-corners group relative overflow-visible p-6 sm:p-9 xl:p-11">
        <div className="holo-ambient-sweep rounded-2xl" />
        <CornerMarks />
        <PencilSparkle tone="pink" className="absolute right-5 top-5 z-20 hidden sm:block" />
        <PencilSparkle
          tone="sky"
          className="absolute bottom-5 left-5 z-20 hidden h-6 w-6 opacity-80 sm:block"
        />

        <div
          className={
            feed.profile.display.heroImageUrl !== ''
              ? 'relative z-10 grid items-stretch gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.9fr)] xl:gap-14'
              : 'relative z-10 grid items-center gap-8'
          }
        >
          <div className="flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-medium text-[#5b21b6] dark:text-[#38e8ff]">
                <span>{feed.profile.display.headerNote || 'PERSONAL SPACE'}</span>
                <span aria-hidden="true" className="text-[#ec4899] dark:text-[#f472b6]">
                  ✦
                </span>
                <span className="text-slate-600 dark:text-slate-300">{feed.profile.location}</span>
              </div>

              <h1 className="font-display text-balance text-4xl font-extrabold leading-tight tracking-tight text-[#1a1830] sm:text-5xl xl:text-6xl dark:text-[#f8f9ff]">
                <span className="aether-glitch-title pencil-mark-pink px-1">
                  {feed.profile.siteName}
                </span>
              </h1>

              <p className="max-w-xl text-base leading-7 text-slate-700 sm:text-lg sm:leading-8 dark:text-slate-200">
                {feed.profile.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-[#5b21b6] dark:text-[#c4b5fd]">
                  {feed.profile.authorName}
                </span>
                <span aria-hidden="true" className="text-[#06b6d4] dark:text-[#38e8ff]">
                  ·
                </span>
                <span>{feed.profile.role}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 pt-2 sm:grid-cols-4">
              {quickStats.map((stat, idx) => (
                <a
                  key={stat.href}
                  href={stat.href}
                  style={{ animationDelay: `${String(idx * 65)}ms` }}
                  className="geek-card holo-sheen animate-item-pop group/stat block overflow-hidden p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      0{idx + 1}
                    </span>
                    <span
                      className={`h-1.5 w-6 bg-gradient-to-r transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/stat:scale-x-125 ${stat.barClass}`}
                    />
                  </div>
                  <p
                    className={`mt-2.5 font-mono text-2xl font-bold tabular-nums text-[#1a1830] transition-transform duration-200 group-hover/stat:translate-x-1 dark:text-[#f8f9ff] ${stat.accentText}`}
                  >
                    {String(stat.count).padStart(2, '0')}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-600 transition-colors group-hover/stat:text-[#1a1830] dark:text-slate-300 dark:group-hover/stat:text-white">
                    {stat.label}
                  </p>
                </a>
              ))}
            </div>
          </div>

          {feed.profile.display.heroImageUrl !== '' ? (
            <div className="animate-sketch-float relative mx-auto flex w-full max-w-md items-center lg:max-w-none">
              <HeroPixelOrbiters />
              <HoloTiltFrame className="w-full">
                <div className="holo-sheen overflow-hidden rounded-2xl border border-[#7c4dff]/35 bg-white/55 p-2 shadow-[0_22px_48px_-18px_rgba(124,77,255,0.34),0_0_0_1px_rgba(255,255,255,0.72)_inset] backdrop-blur-xl dark:border-[#38e8ff]/40 dark:bg-[#11142c]/72 dark:shadow-[0_24px_54px_-18px_rgba(0,0,0,0.86),0_0_28px_-10px_rgba(56,232,255,0.28)]">
                  <div className="mb-2 flex items-center justify-between px-2 pt-0.5 font-mono text-[10px] tracking-[0.18em] text-[#5b21b6]/75 dark:text-[#38e8ff]/80">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-xs bg-[#ec4899]" />
                      <span className="h-1.5 w-1.5 rounded-xs bg-[#06b6d4]" />
                      <span className="h-1.5 w-1.5 rounded-xs bg-[#7c4dff]" />
                    </span>
                    <span>AETHER.VIEW</span>
                  </div>
                  <div className="relative overflow-hidden rounded-xl border border-[#7c4dff]/20 bg-[#12132a] dark:border-[#38e8ff]/25">
                    <img
                      src={resolveMediaUrl(feed.profile.display.heroImageUrl)}
                      alt={feed.profile.siteName}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#090a16]/85 via-[#090a16]/40 to-transparent px-3.5 pb-2.5 pt-8 font-mono text-[11px] text-white/90">
                      <span className="font-semibold text-[#67e8f9]">{feed.profile.siteName}</span>
                      <span className="text-white/75">{feed.profile.location}</span>
                    </div>
                  </div>
                </div>
              </HoloTiltFrame>
            </div>
          ) : null}
        </div>
      </section>

      <div className="hidden xl:block">
        <PencilDivider code="01 ARTICLES · 02 GALLERY · PUNKLORDE ARCHIVE" />
      </div>
      <div className="xl:hidden">
        <PencilDivider code="01 ARTICLES · PUNKLORDE ARCHIVE" />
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
          <PencilDivider code="02 GALLERY · VISUAL ARCHIVE" />
        </div>

        <Reveal immediate delayMs={90} className="h-full">
          <GallerySection
            subtitle={feed.profile.display.galleryIntro}
            items={feed.gallery}
            sectionRef={gallerySectionRef}
          />
        </Reveal>
      </div>

      <PencilDivider code="03 PROJECTS · INTERACTIVE BUILDS" />
      <Reveal>
        <ProjectsSection subtitle={feed.profile.display.projectsIntro} projects={feed.projects} />
      </Reveal>

      <PencilDivider code="04 FRIENDS · STELLAR NEIGHBORS" />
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
