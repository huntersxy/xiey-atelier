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

      <AetherBackdrop />

      <div className="relative flex min-h-screen flex-col overflow-x-clip wrap-anywhere">
        <header className="vt-header sticky top-0 z-30 border-b border-slate-900/[0.08] bg-white/80 backdrop-blur-xl dark:border-slate-400/[0.12] dark:bg-[#0c0e16]/82">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-px h-px overflow-hidden"
          >
            <div className="animate-rim-glint-slow h-full w-1/4 bg-gradient-to-r from-transparent via-[#5b5bd6]/55 to-transparent dark:via-[#818cf8]/60" />
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden transition-opacity duration-200 ${
              isRouteLoading ? 'opacity-100 delay-100' : 'opacity-0 delay-0'
            }`}
          >
            <div
              className={`h-full w-1/2 bg-gradient-to-r from-transparent via-[#5b5bd6] to-transparent dark:via-[#818cf8] ${
                isRouteLoading ? 'animate-route-progress' : ''
              }`}
            />
          </div>

          <div className="mx-auto flex w-full max-w-[1720px] items-center justify-between gap-3 px-4 py-2.5 sm:px-8 sm:py-3.5 lg:px-10 2xl:px-14">
            <Link
              to="/"
              className="group flex min-w-0 shrink items-center gap-2.5 text-[#11131a] transition-colors dark:text-[#eceef4]"
            >
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-900/12 bg-white font-mono text-xs font-semibold text-[#11131a] shadow-xs transition-colors group-hover:border-[#5b5bd6]/50 group-hover:text-[#5b5bd6] dark:border-slate-400/20 dark:bg-[#141724] dark:text-[#eceef4] dark:group-hover:border-[#818cf8]/50 dark:group-hover:text-[#a5b4fc]">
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
              <span className="font-display truncate whitespace-nowrap text-[15px] font-semibold tracking-tight text-[#11131a] transition-colors group-hover:text-[#5b5bd6] dark:text-[#eceef4] dark:group-hover:text-[#a5b4fc]">
                {siteName}
              </span>
            </Link>

            <nav aria-label="首页板块导航" className="hidden items-center gap-2 md:flex lg:gap-4">
              {SECTION_ANCHORS.map((item) => {
                const isActive = activeSections.includes(item.hash);
                return (
                  <Link
                    key={item.hash}
                    to="/"
                    hash={item.hash}
                    className={`group/nav relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-[#11131a] dark:text-white'
                        : 'text-slate-600 hover:text-[#11131a] dark:text-slate-400 dark:hover:text-[#eceef4]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] ${
                        isActive
                          ? 'text-[#5b5bd6] dark:text-[#818cf8]'
                          : 'text-slate-400 transition-colors group-hover/nav:text-[#5b5bd6] dark:text-slate-500 dark:group-hover/nav:text-[#818cf8]'
                      }`}
                    >
                      {item.index}
                    </span>
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-2.5 bottom-0 h-[1.5px] origin-left bg-[#5b5bd6] transition-transform duration-200 dark:bg-[#818cf8] ${
                        isActive ? 'scale-x-100' : 'scale-x-0 group-hover/nav:scale-x-100'
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={(event) => {
                  toggleTheme(event);
                }}
                aria-label={theme === 'dark' ? '切换为日间模式' : '切换为夜间模式'}
                title={theme === 'dark' ? '切换为日间模式' : '切换为夜间模式'}
                className="geek-btn group/theme flex h-9 w-9 shrink-0 items-center justify-center border border-slate-900/10 bg-white/80 text-slate-600 shadow-xs hover:border-[#5b5bd6]/40 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#141724]/85 dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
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
                className="geek-btn flex h-9 shrink-0 items-center whitespace-nowrap border border-[#11131a] bg-[#11131a] px-3.5 font-mono text-xs font-medium text-white shadow-xs hover:border-[#5b5bd6] hover:bg-[#5b5bd6] dark:border-slate-200/15 dark:bg-[#eceef4] dark:text-[#0a0c12] dark:hover:border-[#818cf8] dark:hover:bg-[#818cf8] dark:hover:text-white"
              >
                <span>后台</span>
              </Link>
            </div>
          </div>

          <nav
            aria-label="移动端首页板块导航"
            className="grid grid-cols-4 border-t border-slate-900/[0.06] px-2 md:hidden dark:border-slate-400/[0.08]"
          >
            {SECTION_ANCHORS.map((item) => {
              const isActive = activeSections.includes(item.hash);
              return (
                <Link
                  key={item.hash}
                  to="/"
                  hash={item.hash}
                  className={`relative flex min-w-0 items-center justify-center whitespace-nowrap py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'text-[#11131a] dark:text-white'
                      : 'text-slate-600 hover:text-[#11131a] dark:text-slate-400 dark:hover:text-[#eceef4]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-4 bottom-0 h-[1.5px] origin-left bg-[#5b5bd6] transition-transform duration-200 dark:bg-[#818cf8] ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="vt-main mx-auto w-full max-w-[1720px] flex-1 px-5 py-10 sm:px-8 sm:py-12 lg:px-10 2xl:px-14">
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
