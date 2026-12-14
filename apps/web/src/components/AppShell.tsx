import { DEFAULT_SITE_NAME, siteProfileSchema, type SiteProfile } from '@xiey/shared';
import { ProfileContext } from '@/lib/profile';
import { apiClient, resolveMediaUrl } from '@/lib/api';
import { useTheme } from '@/lib/themeContext';
import { Link, useLocation, useRouterState } from '@tanstack/react-router';
import { type ReactElement, type ReactNode, useEffect, useState } from 'react';

type SectionId = 'articles' | 'gallery' | 'projects' | 'friends';

interface SectionAnchor {
  readonly label: string;
  readonly jp: string;
  readonly hash: SectionId;
  readonly index: string;
  readonly dotClass: string;
}

const SECTION_ANCHORS: readonly SectionAnchor[] = [
  { index: '01', jp: '記事', label: '文章', hash: 'articles', dotClass: 'bg-[#ea7c9c]' },
  { index: '02', jp: '画廊', label: '画廊', hash: 'gallery', dotClass: 'bg-[#55a9dc]' },
  { index: '03', jp: '計画', label: '项目集', hash: 'projects', dotClass: 'bg-[#59b285]' },
  { index: '04', jp: '隣人', label: '友链', hash: 'friends', dotClass: 'bg-[#df9f3d]' },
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
  const isArticlePage = pathname.startsWith('/articles/');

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
      <div className="flex min-h-screen flex-col wrap-anywhere">
        <header className="vt-header sticky top-0 z-30 border-b border-slate-300/80 bg-white/90 shadow-[0_3px_0_0_rgba(226,232,240,0.85)] backdrop-blur-md dark:border-slate-800/90 dark:bg-[#111620]/90 dark:shadow-[0_3px_0_0_rgba(5,7,11,0.75)]">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden transition-opacity duration-200 ${
              isRouteLoading ? 'opacity-100 delay-100' : 'opacity-0 delay-0'
            }`}
          >
            <div
              className={`h-full w-1/2 bg-gradient-to-r from-transparent via-[#55a9dc] to-[#ea7c9c] ${
                isRouteLoading ? 'animate-route-progress' : ''
              }`}
            />
          </div>

          <div className="mx-auto flex w-full max-w-[1720px] flex-col items-start gap-2 px-5 py-3.5 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10 2xl:px-14">
            <Link
              to="/"
              className="group flex min-w-0 max-w-full items-center gap-2.5 text-slate-900 transition-colors dark:text-slate-100"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden border border-slate-800 bg-white font-mono text-xs font-bold text-slate-900 shadow-[2px_2px_0_0_#cbd5e1] transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:-rotate-3 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[2px_2px_0_0_#070a0f]">
                {display?.logoUrl !== undefined && display.logoUrl.length > 0 ? (
                  <img
                    src={resolveMediaUrl(display.logoUrl)}
                    alt={`${siteName} logo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  Array.from(siteName)[0]?.toUpperCase()
                )}
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-mono text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {siteName}
                </span>
                {display?.headerNote && (
                  <span className="mt-0.5 truncate font-mono text-[10px] tracking-widest text-slate-400 dark:text-slate-500">
                    {display.headerNote}
                  </span>
                )}
              </span>
            </Link>

            <nav
              aria-label="首页板块导航"
              className="flex w-full shrink-0 items-center justify-between md:w-auto md:gap-2"
            >
              {SECTION_ANCHORS.map((item) => {
                const isActive = activeSections.includes(item.hash);
                return (
                  <Link
                    key={item.hash}
                    to="/"
                    hash={item.hash}
                    className={
                      isActive
                        ? 'geek-btn flex items-center gap-1.5 rounded-sm border border-slate-800 bg-white px-1 py-1.5 text-xs font-semibold text-slate-950 shadow-[2px_2px_0_0_#cbd5e1] sm:px-2.5 sm:text-sm dark:border-slate-500 dark:bg-slate-800/90 dark:text-slate-100 dark:shadow-[2px_2px_0_0_#070a0f]'
                        : 'geek-btn flex items-center gap-1.5 rounded-sm border border-transparent px-1 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-950 hover:shadow-[2px_2px_0_0_#e2e8f0] sm:px-2.5 sm:text-sm dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800/80 dark:hover:text-slate-100 dark:hover:shadow-[2px_2px_0_0_#070a0f]'
                    }
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full transition-transform duration-200 ${item.dotClass} ${
                        isActive ? 'scale-125' : ''
                      }`}
                    />
                    <span className="hidden font-mono text-[10px] text-slate-400 md:inline dark:text-slate-500">
                      {item.index}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="ml-1 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(event) => {
                    toggleTheme(event);
                  }}
                  aria-label={theme === 'dark' ? '切换为日间模式' : '切换为夜间模式'}
                  title={theme === 'dark' ? '切换为日间模式' : '切换为夜间模式'}
                  className="geek-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-slate-300 bg-white text-slate-700 shadow-[2px_2px_0_0_#e2e8f0] hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/90 dark:text-amber-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-amber-200"
                >
                  {theme === 'dark' ? (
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
                      <circle cx="12" cy="12" r="4.2" />
                      <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
                    </svg>
                  ) : (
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
                      <path d="M20.2 14.5A8.2 8.2 0 0 1 9.5 3.8a8.2 8.2 0 1 0 10.7 10.7Z" />
                    </svg>
                  )}
                </button>
                <Link
                  to="/admin"
                  className="geek-btn flex items-center gap-1.5 whitespace-nowrap rounded-sm border border-dashed border-slate-400 bg-slate-50 px-2 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 hover:bg-white hover:text-slate-950 sm:px-2.5 dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <span>后台</span>
                </Link>
              </div>
            </nav>
          </div>
        </header>

        <main className="vt-main mx-auto w-full max-w-[1720px] flex-1 px-5 py-10 sm:px-8 sm:py-14 lg:px-10 2xl:px-14">
          {children}
        </main>

        <footer className="vt-footer border-t border-slate-300/80 bg-white/80 py-7 dark:border-slate-800/90 dark:bg-[#111620]/80">
          <div className="mx-auto flex w-full max-w-[1720px] flex-col items-start justify-between gap-2 px-5 font-mono text-xs text-slate-500 sm:flex-row sm:items-center sm:px-8 lg:px-10 2xl:px-14 dark:text-slate-400">
            <span>
              {siteName}
              {display?.footerNote && ' // ' + display.footerNote}
            </span>
            {display?.footerCredit && <span>{display.footerCredit}</span>}
          </div>
        </footer>
      </div>
    </ProfileContext.Provider>
  );
}
