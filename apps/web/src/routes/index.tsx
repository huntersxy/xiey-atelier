import { ProfileContext } from '@/lib/profile';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useRef, useState } from 'react';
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
  const latestArticle = feed.articles[0];
  const latestGallery = feed.gallery[0];
  const latestProject = feed.projects[0];

  const authorInitial = Array.from(feed.profile.authorName.trim())[0]?.toUpperCase() ?? 'X';
  const hasHeroCover = feed.profile.display.heroImageUrl.trim() !== '';
  const hasAvatar = feed.profile.display.logoUrl.trim() !== '';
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
    <div className="space-y-14 sm:space-y-16">
      <section aria-label="站点首页导语" className="relative">
        {hasHeroCover ? (
          <div className="space-y-0">
            {/* Fuwari-inspired Atmospheric Panoramic Cover */}
            <div className="group/cover relative overflow-hidden rounded-[22px] border border-slate-900/[0.08] bg-[#10131e] shadow-[0_24px_60px_-30px_rgba(15,23,42,0.28)] sm:rounded-[26px] dark:border-slate-400/[0.14] dark:shadow-[0_28px_68px_-26px_rgba(0,0,0,0.85)]">
              <div className="relative h-[200px] w-full overflow-hidden sm:h-[290px] lg:h-[360px] xl:h-[400px]">
                <img
                  src={resolveMediaUrl(feed.profile.display.heroImageUrl)}
                  alt={feed.profile.siteName}
                  referrerPolicy="no-referrer"
                  className="animate-hero-kenburns h-full w-full object-cover object-center transition-opacity duration-500 will-change-transform"
                />
                {/* Soft Japanese translucent veil & horizon scrim */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/20 via-transparent to-slate-950/55 dark:from-[#0a0c12]/30 dark:via-transparent dark:to-[#0a0c12]/72"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#f7f8fb]/30 via-transparent to-transparent dark:from-[#0a0c12]/55"
                />

                {/* Whisper-quiet top-right location coordinate */}
                <div className="pointer-events-none absolute inset-x-5 bottom-3.5 flex items-end justify-end sm:inset-x-8 sm:bottom-5">
                  <span className="font-mono text-[11px] tracking-wide text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
                    {feed.profile.location}
                  </span>
                </div>
              </div>
            </div>

            {/* Shiro-inspired Airy Personal Identity resting across the horizon */}
            <div className="relative z-10 px-2 sm:px-6 lg:px-8">
              <div className="-mt-11 mb-5 flex items-end justify-between gap-4 sm:-mt-14 sm:mb-6">
                <div className="group/avatar relative flex h-[84px] w-[84px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-900/10 bg-white/95 shadow-[0_14px_34px_-14px_rgba(15,23,42,0.28)] ring-[5px] ring-[#f7f8fb] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 sm:h-[104px] sm:w-[104px] sm:ring-[6px] dark:border-slate-400/20 dark:bg-[#151828] dark:shadow-[0_16px_38px_-14px_rgba(0,0,0,0.85)] dark:ring-[#0a0c12]">
                  {hasAvatar ? (
                    <img
                      src={resolveMediaUrl(feed.profile.display.logoUrl)}
                      alt={feed.profile.authorName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover/avatar:scale-105"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#eef0ff] via-white to-[#e0f2fe] font-display text-2xl font-bold text-[#5b5bd6] sm:text-3xl dark:from-[#1c2138] dark:via-[#141726] dark:to-[#132234] dark:text-[#a5b4fc]">
                      {authorInitial}
                    </span>
                  )}
                </div>

                {/* Subtle headerNote whisper on desktop */}
                <p className="hidden pb-1 font-mono text-xs tracking-wide text-slate-400 sm:block dark:text-slate-500">
                  {feed.profile.display.headerNote || 'Personal Space'}
                </p>
              </div>

              <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
                {/* Left: Personal Voice */}
                <div className="min-w-0 max-w-2xl space-y-4">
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

                  <h1 className="font-display text-balance text-3xl font-bold leading-[1.15] tracking-tight text-[#11131a] sm:text-4xl lg:text-[2.85rem] dark:text-[#f4f6fb]">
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
                      href="#gallery"
                      aria-label="前往画廊"
                      title="画廊"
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

                {/* Right: Quiet Shiro Recent Footprint / Atmosphere Card */}
                <div className="w-full min-w-0 lg:max-w-[340px] lg:shrink-0">
                  {latestArticle !== undefined ? (
                    <Link
                      to="/articles/$slug"
                      params={{ slug: latestArticle.slug }}
                      className="group/card block rounded-2xl border border-slate-900/[0.07] bg-white/65 px-5 py-4 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/35 hover:bg-white/85 dark:border-slate-400/[0.12] dark:bg-[#131624]/65 dark:hover:border-[#818cf8]/40 dark:hover:bg-[#171b2d]/85"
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
                      className="group/card flex items-center gap-3.5 rounded-2xl border border-slate-900/[0.07] bg-white/65 p-3.5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/35 hover:bg-white/85 dark:border-slate-400/[0.12] dark:bg-[#131624]/65 dark:hover:border-[#818cf8]/40 dark:hover:bg-[#171b2d]/85"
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
                      className="group/card block rounded-2xl border border-slate-900/[0.07] bg-white/65 px-5 py-4 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5b5bd6]/35 hover:bg-white/85 dark:border-slate-400/[0.12] dark:bg-[#131624]/65 dark:hover:border-[#818cf8]/40 dark:hover:bg-[#171b2d]/85"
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
                    <div className="rounded-2xl border border-slate-900/[0.06] bg-white/55 px-5 py-4 backdrop-blur-md dark:border-slate-400/[0.1] dark:bg-[#131624]/55">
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
          <div className="flex flex-col-reverse items-start justify-between gap-8 px-1 py-4 sm:py-8 lg:flex-row lg:items-center lg:gap-12">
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
                  src={resolveMediaUrl(feed.profile.display.logoUrl)}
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
