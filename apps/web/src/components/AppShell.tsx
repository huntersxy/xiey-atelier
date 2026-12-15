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
  readonly accentClass: string;
}

const SECTION_ANCHORS: readonly SectionAnchor[] = [
  {
    index: '01',
    label: '文章',
    hash: 'articles',
    accentClass: 'text-[#ec4899] dark:text-[#f472b6]',
  },
  {
    index: '02',
    label: '画廊',
    hash: 'gallery',
    accentClass: 'text-[#06b6d4] dark:text-[#38e8ff]',
  },
  {
    index: '03',
    label: '项目集',
    hash: 'projects',
    accentClass: 'text-[#10b981] dark:text-[#34d399]',
  },
  {
    index: '04',
    label: '友链',
    hash: 'friends',
    accentClass: 'text-[#7c4dff] dark:text-[#a78bfa]',
  },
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

      <div className="relative flex min-h-screen flex-col wrap-anywhere">
        <header className="vt-header sticky top-0 z-30 border-b border-[#7c4dff]/20 bg-white/86 shadow-[0_4px_20px_-10px_rgba(124,77,255,0.22)] backdrop-blur-md dark:border-[#a78bfa]/20 dark:bg-[#0e1022]/88 dark:shadow-[0_6px_26px_-10px_rgba(0,0,0,0.85)]">
          {/* Continuous subtle quantum shimmer hairline along the top edge */}
          <div aria-hidden="true" className="pointer-events-none h-[2px] w-full overflow-hidden">
            <div className="animate-quantum-bar h-full w-[200%] bg-gradient-to-r from-[#7c4dff] via-[#22d3ee] via-[#ec4899] to-[#7c4dff]" />
          </div>

          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden transition-opacity duration-200 ${
              isRouteLoading ? 'opacity-100 delay-100' : 'opacity-0 delay-0'
            }`}
          >
            <div
              className={`h-full w-1/2 bg-gradient-to-r from-transparent via-[#22d3ee] to-[#ec4899] ${
                isRouteLoading ? 'animate-route-progress' : ''
              }`}
            />
          </div>

          <div className="mx-auto flex w-full max-w-[1720px] items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-10 2xl:px-14">
            <Link
              to="/"
              className="group flex min-w-0 shrink-0 items-center gap-2.5 text-[#1a1830] transition-colors dark:text-[#eef0ff]"
            >
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden border border-[#7c4dff] bg-gradient-to-br from-[#ede9fe] via-white to-[#cffafe] font-mono text-xs font-bold text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.35)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-0.5 group-hover:-rotate-6 group-hover:scale-105 dark:border-[#38e8ff] dark:from-[#1f1c42] dark:via-[#14162d] dark:to-[#132b3a] dark:text-[#38e8ff] dark:shadow-[2px_2px_0_0_rgba(124,77,255,0.5)]">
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
              <span className="font-display truncate whitespace-nowrap text-base font-bold tracking-tight text-[#1a1830] transition-colors group-hover:text-[#7c4dff] dark:text-[#eef0ff] dark:group-hover:text-[#38e8ff]">
                {siteName}
              </span>
            </Link>

            <nav aria-label="首页板块导航" className="flex items-center gap-1 sm:gap-2 md:gap-4">
              {SECTION_ANCHORS.map((item) => {
                const isActive = activeSections.includes(item.hash);
                return (
                  <Link
                    key={item.hash}
                    to="/"
                    hash={item.hash}
                    className={`group/nav relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2 py-1.5 text-xs font-semibold transition-colors sm:px-2.5 sm:text-sm ${
                      isActive
                        ? 'text-[#5b21b6] dark:text-[#38e8ff]'
                        : 'text-slate-600 hover:text-[#1a1830] dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    <span
                      className={`hidden font-mono text-[10px] font-bold md:inline ${item.accentClass}`}
                    >
                      {item.index}
                    </span>
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-1.5 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[#7c4dff] via-[#22d3ee] to-[#ec4899] transition-transform duration-200 ${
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
                className="geek-btn group/theme flex h-9 w-9 shrink-0 items-center justify-center border border-[#7c4dff]/35 bg-white text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.22)] hover:border-[#7c4dff] hover:text-[#ec4899] dark:border-[#38e8ff]/40 dark:bg-[#161933] dark:text-[#38e8ff] dark:shadow-[2px_2px_0_0_rgba(124,77,255,0.4)] dark:hover:border-[#f472b6] dark:hover:text-[#f472b6]"
              >
                {theme === 'dark' ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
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
                    strokeWidth="1.9"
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
                className="geek-btn holo-sheen flex h-9 shrink-0 items-center whitespace-nowrap border border-[#7c4dff] bg-[#7c4dff] px-3.5 font-mono text-xs font-semibold text-white shadow-[3px_3px_0_0_rgba(6,182,212,0.45)] hover:bg-[#6d28d9] dark:border-[#38e8ff] dark:bg-[#7c4dff] dark:text-white dark:shadow-[3px_3px_0_0_rgba(56,232,255,0.45)] dark:hover:bg-[#8b5cf6]"
              >
                <span>后台</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="vt-main mx-auto w-full max-w-[1720px] flex-1 px-5 py-10 sm:px-8 sm:py-12 lg:px-10 2xl:px-14">
          {children}
        </main>

        <footer className="vt-footer border-t border-[#7c4dff]/20 bg-white/80 py-7 backdrop-blur-md dark:border-[#a78bfa]/20 dark:bg-[#0e1022]/85">
          <div className="mx-auto flex w-full max-w-[1720px] flex-col items-start justify-between gap-3 px-5 font-mono text-xs text-slate-600 sm:flex-row sm:items-center sm:px-8 lg:px-10 2xl:px-14 dark:text-slate-300">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#5b21b6] dark:text-[#c4b5fd]">{siteName}</span>
              {display?.footerNote ? (
                <>
                  <span aria-hidden="true" className="text-[#06b6d4] dark:text-[#38e8ff]">
                    ✦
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
                className="geek-btn inline-flex items-center gap-1.5 border border-[#7c4dff]/35 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] hover:border-[#ec4899] hover:text-[#be185d] dark:border-[#38e8ff]/40 dark:bg-[#161933] dark:text-[#38e8ff] dark:shadow-[2px_2px_0_0_rgba(124,77,255,0.35)] dark:hover:border-[#f472b6] dark:hover:text-[#f472b6]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-3 w-3 text-[#ec4899] dark:text-[#f472b6]"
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
