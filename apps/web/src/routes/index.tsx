import { ProfileContext } from '@/lib/profile';
import { createFileRoute } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useRef, useState } from 'react';
import { HoloTiltFrame, Reveal } from '@/components/MotionPrimitives';
import { CornerMarks, PencilDivider } from '@/components/PencilDecor';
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
        <p className="font-mono text-xs tracking-widest text-[#5b5bd6] dark:text-[#818cf8]">
          连接中断
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#11131a] dark:text-[#eceef4]">
          暂未连接到 Hono 后端
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{state.message}</p>
        <p className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400">
          请在项目根目录执行{' '}
          <code className="rounded border border-slate-900/10 bg-slate-100 px-1.5 py-0.5 text-[#11131a] dark:border-slate-400/20 dark:bg-[#191d2d] dark:text-[#c7d2fe]">
            bun run dev
          </code>{' '}
          或双击{' '}
          <code className="rounded border border-slate-900/10 bg-slate-100 px-1.5 py-0.5 text-[#11131a] dark:border-slate-400/20 dark:bg-[#191d2d] dark:text-[#c7d2fe]">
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
  }[] = [
    { code: '01', label: '文章', count: feed.articles.length, href: '#articles' },
    { code: '02', label: '画廊', count: feed.gallery.length, href: '#gallery' },
    { code: '03', label: '项目集', count: feed.projects.length, href: '#projects' },
    { code: '04', label: '友情链接', count: feed.friends.length, href: '#friends' },
  ];

  return (
    <div className="space-y-14 sm:space-y-16">
      <section className="geek-panel hud-corners group relative overflow-visible p-6 sm:p-9 xl:p-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-px overflow-hidden"
        >
          <div className="animate-rim-glint h-full w-1/3 bg-gradient-to-r from-transparent via-[#5b5bd6]/60 to-transparent dark:via-[#a5b4fc]/65" />
        </div>
        <CornerMarks />

        <div
          className={
            feed.profile.display.heroImageUrl !== ''
              ? 'relative z-10 grid items-stretch gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.9fr)] xl:gap-14'
              : 'relative z-10 grid items-center gap-8'
          }
        >
          <div className="flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs tracking-wider text-slate-500 dark:text-slate-400">
                <span className="font-medium text-[#5b5bd6] dark:text-[#818cf8]">
                  {feed.profile.display.headerNote || 'PERSONAL SPACE'}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  /
                </span>
                <span>{feed.profile.location}</span>
              </div>

              <h1 className="font-display text-balance text-4xl font-bold leading-tight tracking-tight text-[#11131a] sm:text-5xl xl:text-[3.4rem] dark:text-[#f4f6fb]">
                {feed.profile.siteName}
              </h1>

              <p className="max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8 dark:text-slate-300">
                {feed.profile.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
                <span className="font-medium text-[#11131a] dark:text-[#eceef4]">
                  {feed.profile.authorName}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span>{feed.profile.role}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {quickStats.map((stat, idx) => (
                <a
                  key={stat.href}
                  href={stat.href}
                  style={{ animationDelay: `${String(idx * 55)}ms` }}
                  className="geek-card holo-sheen animate-item-pop group/stat block overflow-hidden p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium text-slate-400 transition-colors group-hover/stat:text-[#5b5bd6] dark:text-slate-500 dark:group-hover/stat:text-[#818cf8]">
                      {stat.code}
                    </span>
                    <span className="h-[1.5px] w-4 bg-slate-200 transition-all duration-300 group-hover/stat:w-6 group-hover/stat:bg-[#5b5bd6] dark:bg-slate-700 dark:group-hover/stat:bg-[#818cf8]" />
                  </div>
                  <p className="mt-2.5 font-mono text-2xl font-semibold tabular-nums text-[#11131a] transition-colors group-hover/stat:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover/stat:text-[#a5b4fc]">
                    {String(stat.count).padStart(2, '0')}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 transition-colors group-hover/stat:text-[#11131a] dark:text-slate-400 dark:group-hover/stat:text-[#eceef4]">
                    {stat.label}
                  </p>
                </a>
              ))}
            </div>
          </div>

          {feed.profile.display.heroImageUrl !== '' ? (
            <div className="relative mx-auto flex w-full max-w-md items-center lg:max-w-none">
              <HoloTiltFrame className="w-full">
                <div className="holo-sheen overflow-hidden rounded-2xl border border-slate-900/10 bg-white/75 p-2 shadow-[0_20px_48px_-24px_rgba(15,23,42,0.2)] backdrop-blur-xl dark:border-slate-400/16 dark:bg-[#131623]/80 dark:shadow-[0_24px_56px_-22px_rgba(0,0,0,0.85)]">
                  <div className="mb-2 flex items-center justify-between px-2 pt-0.5 font-mono text-[10px] tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                      <span className="animate-pulse-gentle h-1.5 w-1.5 rounded-full bg-[#5b5bd6]/85 dark:bg-[#818cf8]" />
                    </span>
                    <span>AETHER · 01</span>
                  </div>
                  <div className="relative overflow-hidden rounded-xl border border-slate-900/[0.08] bg-[#10131e] dark:border-slate-400/15">
                    <img
                      src={resolveMediaUrl(feed.profile.display.heroImageUrl)}
                      alt={feed.profile.siteName}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#0a0c12]/80 via-[#0a0c12]/30 to-transparent px-3.5 pb-2.5 pt-8 font-mono text-[11px] text-white/90">
                      <span className="font-medium text-white">{feed.profile.siteName}</span>
                      <span className="text-white/70">{feed.profile.location}</span>
                    </div>
                  </div>
                </div>
              </HoloTiltFrame>
            </div>
          ) : null}
        </div>
      </section>

      <div className="hidden xl:block">
        <PencilDivider code="01 ARTICLES · 02 GALLERY" />
      </div>
      <div className="xl:hidden">
        <PencilDivider code="01 ARTICLES" />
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
          <PencilDivider code="02 GALLERY" />
        </div>

        <Reveal immediate delayMs={90} className="h-full">
          <GallerySection
            subtitle={feed.profile.display.galleryIntro}
            items={feed.gallery}
            sectionRef={gallerySectionRef}
          />
        </Reveal>
      </div>

      <PencilDivider code="03 PROJECTS" />
      <Reveal>
        <ProjectsSection subtitle={feed.profile.display.projectsIntro} projects={feed.projects} />
      </Reveal>

      <PencilDivider code="04 FRIENDS" />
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
