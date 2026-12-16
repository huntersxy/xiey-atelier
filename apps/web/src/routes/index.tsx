import { ProfileContext } from '@/lib/profile';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useRef, useState } from 'react';
import { HeroCoverStage } from '@/components/HeroCoverStage';
import { Reveal } from '@/components/MotionPrimitives';
import { CornerMarks, PencilDivider } from '@/components/PencilDecor';
import { ArticlesSection } from '@/features/home/ArticlesSection';
import { FriendsSection } from '@/features/home/FriendsSection';
import { GallerySection } from '@/features/home/GallerySection';
import { ProjectsSection } from '@/features/home/ProjectsSection';
import { resolveMediaUrl } from '@/lib/api';
import { GALLERY_CATEGORY_LABELS } from '@/lib/galleryCategories';
import { loadHomeData } from '@/lib/routeData';

function HomePending(): ReactElement {
  return (
    <div className="mx-auto w-full max-w-[1720px] space-y-10 px-5 pt-28 pb-10 sm:px-8 lg:px-10 2xl:px-14">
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
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroIntroRef = useRef<HTMLDivElement | null>(null);
  const articlesPrimaryRef = useRef<HTMLDivElement | null>(null);
  const gallerySectionRef = useRef<HTMLElement | null>(null);
  const [compensationHeight, setCompensationHeight] = useState(0);
  const [maxCoverHeight, setMaxCoverHeight] = useState<number | null>(null);

  const hasHeroCoverReady =
    state.status === 'ready' && state.feed.profile.display.heroImageUrl.trim() !== '';

  useEffect(() => {
    if (state.status === 'ready') {
      update(state.feed.profile);
    }
  }, [state, update]);

  useEffect(() => {
    if (!hasHeroCoverReady) {
      setMaxCoverHeight(null);
      return;
    }

    const introNode = heroIntroRef.current;
    if (introNode === null) {
      return;
    }

    const updateHeroBudget = (): void => {
      const viewportHeight = window.innerHeight;
      const overlapPx = window.innerWidth >= 640 ? 80 : 56;
      const introHeight = Math.round(introNode.getBoundingClientRect().height);
      const belowCover = Math.max(0, introHeight - overlapPx);
      const nextMax = Math.max(180, viewportHeight - belowCover);
      setMaxCoverHeight((prev) => (prev === nextMax ? prev : nextMax));
    };

    updateHeroBudget();

    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateHeroBudget);
    observer?.observe(introNode);
    window.addEventListener('resize', updateHeroBudget, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateHeroBudget);
    };
  }, [hasHeroCoverReady]);

  useEffect(() => {
    if (!hasHeroCoverReady) {
      return;
    }

    let snapActive = false;
    let snapTargetY = 0;
    let snapUntil = 0;
    let boundaryGateUntil = 0;
    let lastUpWheelAt = 0;
    let lastScrollY = window.scrollY;
    let lastDirection: 'down' | 'up' | null = null;
    let gestureStartedBelowBoundary = false;
    let isTouching = false;
    let settleTimer: number | null = null;

    const prefersReducedMotion = (): boolean =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getSnapBoundary = (): number => {
      const heroEl = heroSectionRef.current;
      if (heroEl === null) {
        return 0;
      }
      const heroHeight = Math.round(heroEl.getBoundingClientRect().height);
      const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(heroHeight, maxScrollY);
    };

    const smoothScrollTo = (targetY: number): void => {
      snapActive = true;
      snapTargetY = targetY;
      snapUntil = Date.now() + 700;
      window.scrollTo({
        top: targetY,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    };

    const scheduleSettle = (): void => {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        if (isTouching || snapActive || document.body.style.overflow === 'hidden') {
          return;
        }
        const boundary = getSnapBoundary();
        const currentY = window.scrollY;
        if (boundary < 80 || currentY <= 10 || currentY >= boundary - 10) {
          return;
        }
        if (lastDirection === 'down') {
          // Only after user stops scrolling down, finish clearing partially visible Hero
          smoothScrollTo(boundary);
        } else if (lastDirection === 'up') {
          if (gestureStartedBelowBoundary) {
            gestureStartedBelowBoundary = false;
            boundaryGateUntil = Date.now() + 260;
            smoothScrollTo(boundary);
          } else {
            smoothScrollTo(0);
          }
        }
      }, 160);
    };

    const handleWheel = (event: WheelEvent): void => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        Math.abs(event.deltaY) < 1 ||
        document.body.style.overflow === 'hidden'
      ) {
        return;
      }
      if (event.target instanceof Element && event.target.closest('[role="dialog"]') !== null) {
        return;
      }

      const boundary = getSnapBoundary();
      if (boundary < 80) {
        return;
      }

      // Downward scrolling: never hijack or block; let native speed flow freely.
      if (event.deltaY > 0) {
        snapActive = false;
        boundaryGateUntil = 0;
        return;
      }

      const now = Date.now();
      const y = window.scrollY;
      const prevUpGap = now - lastUpWheelAt;
      lastUpWheelAt = now;

      if (snapActive) {
        if (Math.abs(y - snapTargetY) <= 4 || now > snapUntil) {
          snapActive = false;
        } else {
          if (snapTargetY > 0 && prevUpGap < 180) {
            boundaryGateUntil = now + 240;
          }
          event.preventDefault();
          return;
        }
      }

      // Scrolling up from below Articles across the boundary -> first catch & park at Articles.
      if (y > boundary + 4 && y + event.deltaY <= boundary + 4) {
        event.preventDefault();
        boundaryGateUntil = now + 260;
        smoothScrollTo(boundary);
        return;
      }

      // Already parked at Articles boundary:
      if (Math.abs(y - boundary) <= 12) {
        if (now < boundaryGateUntil) {
          if (prevUpGap < 180) {
            boundaryGateUntil = now + 220;
          }
          event.preventDefault();
          return;
        }
        // Second deliberate upward scroll -> return straight to Hero top.
        event.preventDefault();
        smoothScrollTo(0);
        return;
      }

      // Inside Hero while scrolling up: respect active boundary gate, otherwise return to top.
      if (y > 4 && y < boundary - 12) {
        event.preventDefault();
        if (now < boundaryGateUntil) {
          if (prevUpGap < 180) {
            boundaryGateUntil = now + 220;
          }
          smoothScrollTo(boundary);
        } else {
          smoothScrollTo(0);
        }
      }
    };

    const handleTouchStart = (): void => {
      isTouching = true;
      snapActive = false;
      const boundary = getSnapBoundary();
      gestureStartedBelowBoundary = window.scrollY > boundary + 12;
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
    };

    const handleTouchEnd = (): void => {
      isTouching = false;
      scheduleSettle();
    };

    const handleScroll = (): void => {
      if (document.body.style.overflow === 'hidden') {
        return;
      }
      const y = window.scrollY;
      const delta = y - lastScrollY;
      lastScrollY = y;

      if (delta > 0) {
        lastDirection = 'down';
        gestureStartedBelowBoundary = false;
      } else if (delta < 0) {
        lastDirection = 'up';
      }

      if (snapActive) {
        if (Math.abs(y - snapTargetY) <= 4 || Date.now() > snapUntil) {
          snapActive = false;
        }
        return;
      }

      if (isTouching) {
        return;
      }

      const boundary = getSnapBoundary();
      if (delta < 0 && y > boundary + 12) {
        gestureStartedBelowBoundary = true;
      }

      if (boundary >= 80 && y > 10 && y < boundary - 10) {
        scheduleSettle();
      } else if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [hasHeroCoverReady]);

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
      setCompensationHeight(gap > 0 ? Math.min(gap, 520) : 0);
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
      <div className="mx-auto w-full max-w-[1720px] px-5 pt-28 pb-10 sm:px-8 lg:px-10 2xl:px-14">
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
      </div>
    );
  }

  const { feed } = state;
  const latestArticle = feed.articles[0];
  const latestGallery = feed.gallery[0];
  const latestProject = feed.projects[0];

  const authorInitial = Array.from(feed.profile.authorName.trim())[0]?.toUpperCase() ?? 'X';
  const hasHeroCover = feed.profile.display.heroImageUrl.trim() !== '';
  const avatarUrl = feed.profile.display.avatarUrl.trim();
  const hasAvatar = avatarUrl !== '';
  const latestGalleryTitle =
    latestGallery !== undefined
      ? latestGallery.title.trim() !== ''
        ? latestGallery.title.trim()
        : GALLERY_CATEGORY_LABELS[latestGallery.category]
      : '';
  const quietNote =
    feed.profile.display.footerNote.trim() !== ''
      ? feed.profile.display.footerNote.trim()
      : '光影、文字与日常，在此静静沉淀。';
  const todayLabel = new Date().toISOString().slice(0, 10).replaceAll('-', '.');

  return (
    <div className="w-full">
      <section ref={heroSectionRef} aria-label="站点首页导语" className="relative w-full">
        {hasHeroCover ? (
          <div className="w-full">
            {/* Full-Width Edge-Pinned Atmospheric Cover */}
            <HeroCoverStage
              src={resolveMediaUrl(feed.profile.display.heroImageUrl)}
              alt={feed.profile.siteName}
              headerNote={feed.profile.display.headerNote}
              location={feed.profile.location}
              offsetY={feed.profile.display.heroImageOffsetY}
              maxCoverHeight={maxCoverHeight}
            />

            {/* Overlapping Fuwari x Shiro Personal Horizon */}
            <div
              ref={heroIntroRef}
              className="relative z-10 mx-auto -mt-14 w-full max-w-[1720px] px-5 pb-6 sm:-mt-20 sm:px-8 sm:pb-8 lg:px-10 2xl:px-14"
            >
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
                {/* Left: Overlapping Portrait Avatar + Airy Shiro Intro */}
                <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
                  <div className="group/avatar relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-900/10 bg-white/95 shadow-[0_18px_42px_-16px_rgba(15,23,42,0.3)] ring-[5px] ring-[#f7f8fb] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 sm:h-28 sm:w-28 sm:ring-[6px] dark:border-slate-400/20 dark:bg-[#151828] dark:shadow-[0_20px_46px_-14px_rgba(0,0,0,0.88)] dark:ring-[#0a0c12]">
                    {hasAvatar ? (
                      <img
                        src={resolveMediaUrl(avatarUrl)}
                        alt={feed.profile.authorName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover/avatar:scale-105"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef0ff] via-white to-[#e0f2fe] font-display text-3xl font-bold text-[#5b5bd6] sm:text-4xl dark:from-[#1c2138] dark:via-[#141726] dark:to-[#132234] dark:text-[#a5b4fc]">
                        {authorInitial}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 max-w-2xl space-y-3 sm:pb-0.5">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-xs text-[#5b5bd6] dark:text-[#818cf8]">
                        Hi, I&apos;m
                      </span>
                      <span className="font-medium text-[#11131a] dark:text-[#eceef4]">
                        {feed.profile.authorName}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span>{feed.profile.role}</span>
                    </p>

                    <h1 className="font-display text-balance text-3xl font-bold leading-[1.15] tracking-tight text-[#11131a] sm:text-4xl lg:text-[2.75rem] dark:text-[#f4f6fb]">
                      <span className="pencil-mark-sky px-0.5">{feed.profile.siteName}</span>
                    </h1>

                    <p className="max-w-xl text-[15px] leading-7 text-slate-600 sm:text-base sm:leading-8 dark:text-slate-300">
                      {feed.profile.tagline}
                    </p>

                    {/* Shiro Tactile Circular Icon Dock */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <a
                        href={`mailto:${feed.profile.email}`}
                        aria-label={`发送邮件至 ${feed.profile.email}`}
                        title={feed.profile.email}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/[0.09] bg-white/85 text-slate-600 shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/[0.15] dark:bg-[#141726]/85 dark:text-slate-300 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="h-4 w-4"
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2.5" />
                          <path d="m4 7 8 6 8-6" />
                        </svg>
                      </a>

                      <a
                        href={resolveMediaUrl('/api/v1/rss.xml')}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="RSS 订阅"
                        title="RSS 订阅"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/[0.09] bg-white/85 text-slate-600 shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/[0.15] dark:bg-[#141726]/85 dark:text-slate-300 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="h-4 w-4"
                        >
                          <path d="M4 11a9 9 0 0 1 9 9" />
                          <path d="M4 4a16 16 0 0 1 16 16" />
                          <circle cx="5" cy="19" r="1.2" fill="currentColor" stroke="none" />
                        </svg>
                      </a>

                      <a
                        href="#gallery"
                        aria-label="前往画廊"
                        title="画廊"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/[0.09] bg-white/85 text-slate-600 shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/[0.15] dark:bg-[#141726]/85 dark:text-slate-300 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="h-4 w-4"
                        >
                          <rect x="3" y="4" width="18" height="16" rx="2.5" />
                          <circle cx="8.5" cy="9.5" r="1.4" />
                          <path d="m21 15-4.5-4.5a1.5 1.5 0 0 0-2.1 0L7 18" />
                        </svg>
                      </a>

                      <a
                        href="#articles"
                        className="group/explore ml-1 inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap px-2 text-xs font-medium text-slate-500 transition-colors hover:text-[#5b5bd6] dark:text-slate-400 dark:hover:text-[#a5b4fc]"
                      >
                        <span>继续往下逛逛</span>
                        <span
                          aria-hidden="true"
                          className="transition-transform duration-200 group-hover/explore:translate-y-0.5"
                        >
                          ↓
                        </span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right: Quiet Shiro Recent Footprint / Atmosphere Card */}
                <div className="w-full min-w-0 lg:max-w-[340px] lg:shrink-0">
                  {latestArticle !== undefined ? (
                    <Link
                      to="/articles/$slug"
                      params={{ slug: latestArticle.slug }}
                      className="group/card block rounded-2xl border border-slate-900/[0.07] bg-white/78 px-5 py-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.16)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/35 hover:bg-white/92 dark:border-slate-400/[0.13] dark:bg-[#131624]/78 dark:hover:border-[#818cf8]/40 dark:hover:bg-[#171b2d]/92"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
                        <span className="font-medium text-[#5b5bd6] dark:text-[#818cf8]">
                          最近写下
                        </span>
                        <span className="font-mono text-[11px] tabular-nums">
                          {latestArticle.publishedAt}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-1 font-display text-[15px] font-semibold text-[#11131a] transition-colors group-hover/card:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover/card:text-[#a5b4fc]">
                        {latestArticle.title}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                        {latestArticle.excerpt}
                      </p>
                    </Link>
                  ) : latestGallery !== undefined ? (
                    <a
                      href="#gallery"
                      className="group/card flex items-center gap-3.5 rounded-2xl border border-slate-900/[0.07] bg-white/78 p-3.5 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.16)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/35 hover:bg-white/92 dark:border-slate-400/[0.13] dark:bg-[#131624]/78 dark:hover:border-[#818cf8]/40 dark:hover:bg-[#171b2d]/92"
                    >
                      <img
                        src={resolveMediaUrl(latestGallery.imageUrl)}
                        alt={latestGalleryTitle}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 shrink-0 rounded-xl border border-slate-900/[0.06] object-cover dark:border-slate-400/15"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                          <span className="font-medium text-[#5b5bd6] dark:text-[#818cf8]">
                            最近收录
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px] tabular-nums">
                            {latestGallery.takenAt}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-display text-sm font-semibold text-[#11131a] transition-colors group-hover/card:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover/card:text-[#a5b4fc]">
                          {latestGalleryTitle}
                        </p>
                      </div>
                    </a>
                  ) : latestProject !== undefined ? (
                    <a
                      href="#projects"
                      className="group/card block rounded-2xl border border-slate-900/[0.07] bg-white/78 px-5 py-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.16)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/35 hover:bg-white/92 dark:border-slate-400/[0.13] dark:bg-[#131624]/78 dark:hover:border-[#818cf8]/40 dark:hover:bg-[#171b2d]/92"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
                        <span className="font-medium text-[#5b5bd6] dark:text-[#818cf8]">
                          近期作品
                        </span>
                        <span className="font-mono text-[11px] tabular-nums">
                          {String(latestProject.year)}
                        </span>
                      </div>
                      <p className="mt-2 truncate font-display text-[15px] font-semibold text-[#11131a] transition-colors group-hover/card:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover/card:text-[#a5b4fc]">
                        {latestProject.name}
                      </p>
                      <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                        {latestProject.tagline}
                      </p>
                    </a>
                  ) : (
                    <div className="rounded-2xl border border-slate-900/[0.07] bg-white/72 px-5 py-4 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.12)] backdrop-blur-xl dark:border-slate-400/[0.12] dark:bg-[#131624]/72">
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        <span>{feed.profile.location}</span>
                        <span className="tabular-nums">{todayLabel}</span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                        “{quietNote}”
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Pure Shiro Airy Minimalist Split when no Hero Cover Image is set */
          <div className="mx-auto flex w-full max-w-[1720px] flex-col-reverse items-start justify-between gap-8 px-5 pt-10 pb-2 sm:px-8 sm:pt-14 lg:flex-row lg:items-center lg:gap-12 lg:px-10 2xl:px-14">
            <div className="min-w-0 max-w-2xl space-y-5">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
                <span className="font-mono text-xs text-[#5b5bd6] dark:text-[#818cf8]">
                  Hi, I&apos;m
                </span>
                <span className="font-medium text-[#11131a] dark:text-[#eceef4]">
                  {feed.profile.authorName}
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span>{feed.profile.role}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  ·
                </span>
                <span className="font-mono text-xs text-slate-400 dark:text-slate-500">
                  {feed.profile.location}
                </span>
              </p>

              <h1 className="font-display text-balance text-4xl font-bold leading-[1.14] tracking-tight text-[#11131a] sm:text-5xl dark:text-[#f4f6fb]">
                <span className="pencil-mark-sky px-0.5">{feed.profile.siteName}</span>
              </h1>

              <p className="max-w-xl text-base leading-8 text-slate-600 dark:text-slate-300">
                {feed.profile.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={`mailto:${feed.profile.email}`}
                  aria-label={`发送邮件至 ${feed.profile.email}`}
                  title={feed.profile.email}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/[0.09] bg-white/80 text-slate-600 shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/[0.15] dark:bg-[#141726]/80 dark:text-slate-300 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                </a>
                <a
                  href={resolveMediaUrl('/api/v1/rss.xml')}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="RSS 订阅"
                  title="RSS 订阅"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-900/[0.09] bg-white/80 text-slate-600 shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/[0.15] dark:bg-[#141726]/80 dark:text-slate-300 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4"
                  >
                    <path d="M4 11a9 9 0 0 1 9 9" />
                    <path d="M4 4a16 16 0 0 1 16 16" />
                    <circle cx="5" cy="19" r="1.2" fill="currentColor" stroke="none" />
                  </svg>
                </a>
                <a
                  href="#articles"
                  className="group/explore ml-1 inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap px-2 text-xs font-medium text-slate-500 transition-colors hover:text-[#5b5bd6] dark:text-slate-400 dark:hover:text-[#a5b4fc]"
                >
                  <span>继续往下逛逛</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover/explore:translate-y-0.5"
                  >
                    ↓
                  </span>
                </a>
              </div>
            </div>

            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-900/10 bg-white/90 shadow-[0_18px_42px_-16px_rgba(91,91,214,0.22)] sm:h-36 sm:w-36 dark:border-slate-400/20 dark:bg-[#151828] dark:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.85)]">
              {hasAvatar ? (
                <img
                  src={resolveMediaUrl(avatarUrl)}
                  alt={feed.profile.authorName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef0ff] via-white to-[#e0f2fe] font-display text-4xl font-bold text-[#5b5bd6] dark:from-[#1c2138] dark:via-[#141726] dark:to-[#132234] dark:text-[#a5b4fc]">
                  {authorInitial}
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      <div
        className={`mx-auto w-full max-w-[1720px] space-y-14 px-5 sm:space-y-16 sm:px-8 lg:px-10 2xl:px-14 ${
          hasHeroCover ? 'pt-14 sm:pt-16' : 'mt-14 sm:mt-16'
        }`}
      >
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
