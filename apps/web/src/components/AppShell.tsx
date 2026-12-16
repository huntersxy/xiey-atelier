import { DEFAULT_SITE_NAME, siteProfileSchema, type SiteProfile } from '@xiey/shared';
import { AetherBackdrop } from '@/components/AetherBackdrop';
import { apiClient, resolveMediaUrl } from '@/lib/api';
import { ProfileContext } from '@/lib/profile';
import { useTheme } from '@/lib/themeContext';
import { Link, useLocation, useRouterState } from '@tanstack/react-router';
import { type ReactElement, type ReactNode, useEffect, useState } from 'react';

type SectionId = 'articles' | 'gallery' | 'projects' | 'friends';

interface SectionAnchor {
  readonly label: string;
  readonly hash: SectionId;
  readonly index: string;
}

const SECTION_ANCHORS: readonly SectionAnchor[] = [
  { index: '01', label: '文章', hash: 'articles' },
  { index: '02', label: '画廊', hash: 'gallery' },
  { index: '03', label: '项目集', hash: 'projects' },
  { index: '04', label: '友链', hash: 'friends' },
];

interface AppShellProps {
  readonly children: ReactNode;
}

export function AppShell({ children }: AppShellProps): ReactElement {
  const pathname = useLocation({ select: (location) => location.pathname });
  const isRouteLoading = useRouterState({ select: (state) => state.isLoading });
  const { theme, toggleTheme } = useTheme();
  const [activeSections, setActiveSections] = useState<readonly SectionId[]>([]);

  const [profile, update] = useState<SiteProfile | null>(null);
  const siteName = profile?.siteName ?? DEFAULT_SITE_NAME;
  const display = profile?.display;

  useEffect(() => {
    if (pathname === '/' || profile !== null) return;
    const controller = new AbortController();
    void apiClient.api.v1.home.profile
      .$get(undefined, { init: { signal: controller.signal } })
      .then(async (res) => {
        const data = siteProfileSchema.parse(await res.json());
        if (!controller.signal.aborted) update((current) => current ?? data);
      })
      .catch(() => {
        /* Keep the fallback brand when the profile is unavailable. */
      });
    return () => {
      controller.abort();
    };
  }, [pathname, profile]);

  const [isOverHero, setIsOverHero] = useState(true);

  const isHome = pathname === '/';
  const isArticlePage = pathname.startsWith('/articles/');
  const isFullBleedHome = isHome && profile?.display.heroImageUrl.trim() !== '';

  useEffect(() => {
    if (!isFullBleedHome) {
      setIsOverHero(false);
      return;
    }

    const updateHeroState = (): void => {
      const heroEl = document.getElementById('hero-cover');
      if (heroEl !== null) {
        setIsOverHero(heroEl.getBoundingClientRect().bottom > 64);
        return;
      }
      const threshold = window.innerWidth >= 1024 ? 420 : window.innerWidth >= 640 ? 330 : 210;
      setIsOverHero(window.scrollY < threshold);
    };

    updateHeroState();
    window.addEventListener('scroll', updateHeroState, { passive: true });
    window.addEventListener('resize', updateHeroState, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateHeroState);
      window.removeEventListener('resize', updateHeroState);
    };
  }, [isFullBleedHome]);

  useEffect(() => {
    if (pathname !== '/') {
      setActiveSections(isArticlePage ? ['articles'] : []);
      return;
    }

    const sectionIds: readonly SectionId[] = ['articles', 'gallery', 'projects', 'friends'];

    const updateActive = (): void => {
      const offset = 180;
      const passed: { readonly id: SectionId; readonly top: number }[] = [];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el !== null) {
          const top = el.getBoundingClientRect().top;
          if (top <= offset) {
            passed.push({ id, top });
          }
        }
      }
      const latest = passed[passed.length - 1];
      if (latest === undefined) {
        setActiveSections([]);
        return;
      }
      const activeBand = passed
        .filter((item) => Math.abs(item.top - latest.top) < 40)
        .map((item) => item.id);
      setActiveSections(activeBand);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActive);
    };
  }, [pathname, isArticlePage]);

  const overCover = isFullBleedHome && isOverHero;

  const capsuleSurface = overCover
    ? 'border border-white/25 bg-slate-950/24 text-white shadow-[0_8px_24px_-10px_rgba(0,0,0,0.42)] backdrop-blur-md'
    : 'border border-slate-900/[0.11] bg-slate-900/[0.06] text-[#11131a] shadow-[0_8px_24px_-12px_rgba(15,23,42,0.16)] backdrop-blur-xl dark:border-white/[0.14] dark:bg-white/[0.08] dark:text-[#f4f6fb] dark:shadow-[0_10px_28px_-12px_rgba(0,0,0,0.68)]';

  const capsuleHover = overCover
    ? 'hover:border-white/45 hover:bg-slate-950/38'
    : 'hover:border-[#5b5bd6]/40 hover:bg-slate-900/[0.1] dark:hover:border-[#818cf8]/45 dark:hover:bg-white/[0.13]';

  const navItemClass = (isActive: boolean): string =>
    overCover
      ? isActive
        ? 'bg-white/22 text-white'
        : 'text-white/85 hover:bg-white/12 hover:text-white'
      : isActive
        ? 'bg-[#5b5bd6]/14 text-[#5b5bd6] dark:bg-[#818cf8]/22 dark:text-[#c7d2fe]'
        : 'text-slate-700 hover:bg-slate-900/[0.06] hover:text-[#11131a] dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white';

  return (
    <ProfileContext.Provider value={{ profile, update }}>
      {!isArticlePage && (
        <title>
          {pathname === '/admin'
            ? '后台管理 — ' + siteName
            : display?.tabTitle !== undefined && display.tabTitle.length > 0
              ? display.tabTitle
              : siteName}
        </title>
      )}
      {display?.logoUrl !== undefined && display.logoUrl.length > 0 ? (
        <link rel="icon" href={resolveMediaUrl(display.logoUrl)} />
      ) : null}

      <AetherBackdrop />

      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] overflow-hidden transition-opacity duration-200 ${
          isRouteLoading ? 'opacity-100 delay-100' : 'opacity-0 delay-0'
        }`}
      >
        <div
          className={`h-full w-1/2 bg-gradient-to-r from-transparent via-[#5b5bd6] to-transparent dark:via-[#818cf8] ${
            isRouteLoading ? 'animate-route-progress' : ''
          }`}
        />
      </div>

      <div className="relative flex min-h-screen flex-col overflow-x-clip wrap-anywhere">
        <header
          className={`vt-header pointer-events-none z-30 w-full ${
            isFullBleedHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'
          }`}
        >
          <div className="mx-auto flex w-full max-w-[1720px] items-center justify-between gap-2 px-3 pt-3 sm:px-8 sm:pt-4 lg:px-10 2xl:px-14">
            {/* Brand Capsule (Desktop only) */}
            <Link
              to="/"
              className={`pointer-events-auto group hidden h-10 min-w-0 shrink items-center gap-2 rounded-full pl-1.5 pr-3.5 transition-all duration-200 md:flex ${capsuleSurface} ${capsuleHover}`}
            >
              <span
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full font-mono text-xs font-semibold transition-colors ${
                  overCover
                    ? 'border border-white/25 bg-white/15 text-white'
                    : 'border border-slate-900/10 bg-slate-900/[0.06] text-[#11131a] dark:border-white/15 dark:bg-white/10 dark:text-[#f4f6fb]'
                }`}
              >
                {display?.logoUrl !== undefined && display.logoUrl.length > 0 ? (
                  <img
                    src={resolveMediaUrl(display.logoUrl)}
                    alt={`${siteName} logo`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  Array.from(siteName)[0]?.toUpperCase()
                )}
              </span>
              <span className="font-display truncate whitespace-nowrap text-sm font-semibold tracking-tight">
                {siteName}
              </span>
            </Link>

            {/* Navigation Capsule */}
            <nav
              aria-label="首页板块导航"
              className={`pointer-events-auto flex h-9 min-w-0 items-center gap-0.5 rounded-full p-1 transition-all duration-200 md:h-10 ${capsuleSurface}`}
            >
              {SECTION_ANCHORS.map((item) => {
                const isActive = activeSections.includes(item.hash);
                return (
                  <Link
                    key={item.hash}
                    to="/"
                    hash={item.hash}
                    className={`flex h-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium transition-colors duration-200 sm:px-3.5 md:text-sm ${navItemClass(isActive)}`}
                  >
                    <span
                      className={`hidden font-mono text-[10px] md:inline ${
                        overCover
                          ? isActive
                            ? 'text-white'
                            : 'text-white/60'
                          : isActive
                            ? 'text-[#5b5bd6] dark:text-[#a5b4fc]'
                            : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {item.index}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Action Capsules */}
            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={(event) => {
                  toggleTheme(event);
                }}
                aria-label={theme === 'dark' ? '切换为日间模式' : '切换为夜间模式'}
                title={theme === 'dark' ? '切换为日间模式' : '切换为夜间模式'}
                className={`group/theme flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 hover:-translate-y-0.5 md:h-10 md:w-10 ${capsuleSurface} ${capsuleHover}`}
              >
                {theme === 'dark' ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover/theme:rotate-45"
                  >
                    <circle cx="12" cy="12" r="4.2" />
                    <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-300 group-hover/theme:-rotate-12"
                  >
                    <path d="M20.2 14.5A8.2 8.2 0 0 1 9.5 3.8a8.2 8.2 0 1 0 10.7 10.7Z" />
                  </svg>
                )}
              </button>
              <Link
                to="/admin"
                className={`flex h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3 font-mono text-xs font-medium transition-all duration-200 hover:-translate-y-0.5 md:h-10 md:px-4 ${capsuleSurface} ${capsuleHover}`}
              >
                <span>后台</span>
              </Link>
            </div>
          </div>
        </header>

        <main
          className={
            isHome
              ? 'vt-main w-full flex-1 pb-12 sm:pb-14'
              : 'vt-main mx-auto w-full max-w-[1720px] flex-1 px-5 pt-6 pb-10 sm:px-8 sm:pt-8 sm:pb-12 lg:px-10 2xl:px-14'
          }
        >
          {children}
        </main>

        <footer className="vt-footer border-t border-slate-900/[0.08] bg-white/75 py-7 backdrop-blur-md dark:border-slate-400/[0.12] dark:bg-[#0c0e16]/80">
          <div className="mx-auto flex w-full max-w-[1720px] flex-col items-start justify-between gap-3 px-5 font-mono text-xs text-slate-500 sm:flex-row sm:items-center sm:px-8 lg:px-10 2xl:px-14 dark:text-slate-400">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#11131a] dark:text-[#eceef4]">{siteName}</span>
              {display?.footerNote ? (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    /
                  </span>
                  <span>{display.footerNote}</span>
                </>
              ) : null}
            </span>
            <div className="flex items-center gap-3">
              {display?.footerCredit ? <span>{display.footerCredit}</span> : null}
              <a
                href={resolveMediaUrl('/api/v1/rss.xml')}
                target="_blank"
                rel="noopener noreferrer"
                className="geek-btn inline-flex items-center gap-1.5 border border-slate-900/10 bg-white/85 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-xs hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/16 dark:bg-[#141724]/85 dark:text-slate-300 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-3 w-3 text-[#5b5bd6] dark:text-[#818cf8]"
                >
                  <path d="M4 11a9 9 0 0 1 9 9" />
                  <path d="M4 4a16 16 0 0 1 16 16" />
                  <circle cx="5" cy="19" r="1" fill="currentColor" />
                </svg>
                <span>RSS</span>
              </a>
            </div>
          </div>
        </footer>
      </div>
    </ProfileContext.Provider>
  );
}
