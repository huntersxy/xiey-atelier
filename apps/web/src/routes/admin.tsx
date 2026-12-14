import { ProfileContext } from '@/lib/profile';
import { invalidateRouteDataCache } from '@/lib/routeData';
import { type ArticleRecord, type HomeFeed } from '@xiey/shared';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useContext, type ReactElement, useCallback, useEffect, useState } from 'react';
import { CornerMarks, WashiTape } from '@/components/PencilDecor';
import {
  adminApi,
  AdminApiError,
  clearStoredAdminToken,
  getStoredAdminToken,
  setStoredAdminToken,
} from '@/features/admin/adminApi';
import { AdminLoginCard } from '@/features/admin/AdminLoginCard';
import { ArticlesTab } from '@/features/admin/ArticlesTab';
import { FriendsTab } from '@/features/admin/FriendsTab';
import { GalleryTab } from '@/features/admin/GalleryTab';
import { ProfileTab } from '@/features/admin/ProfileTab';
import { ProjectsTab } from '@/features/admin/ProjectsTab';

type AdminTab = 'profile' | 'articles' | 'gallery' | 'projects' | 'friends';

type AdminRouteData =
  | { readonly status: 'unauthenticated' }
  | {
      readonly status: 'authenticated';
      readonly token: string;
      readonly feed: HomeFeed;
      readonly articles: readonly ArticleRecord[];
    };

const TAB_ITEMS: readonly { readonly id: AdminTab; readonly label: string }[] = [
  { id: 'profile', label: '00 站点设置' },
  { id: 'articles', label: '01 文章管理' },
  { id: 'gallery', label: '02 画廊管理' },
  { id: 'projects', label: '03 项目管理' },
  { id: 'friends', label: '04 友链管理' },
];

async function loadAdminRouteData(): Promise<AdminRouteData> {
  const storedToken = getStoredAdminToken();
  if (storedToken === null) {
    return { status: 'unauthenticated' };
  }

  try {
    const session = await adminApi.checkSession(storedToken);
    if (!session.authenticated) {
      clearStoredAdminToken();
      return { status: 'unauthenticated' };
    }

    const [homeData, articlesData] = await Promise.all([
      adminApi.getHomeFeed(),
      adminApi.listArticles(storedToken),
    ]);

    return {
      status: 'authenticated',
      token: storedToken,
      feed: homeData,
      articles: articlesData.articles,
    };
  } catch {
    clearStoredAdminToken();
    return { status: 'unauthenticated' };
  }
}

function AdminPage(): ReactElement {
  const loaderData = Route.useLoaderData();
  const { update } = useContext(ProfileContext);
  const [token, setToken] = useState<string | null>(() =>
    loaderData.status === 'authenticated' ? loaderData.token : null,
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
  const [feed, setFeed] = useState<HomeFeed | null>(() =>
    loaderData.status === 'authenticated' ? loaderData.feed : null,
  );
  const [articleRecords, setArticleRecords] = useState<readonly ArticleRecord[]>(() =>
    loaderData.status === 'authenticated' ? loaderData.articles : [],
  );
  const [notice, setNotice] = useState<{
    readonly type: 'success' | 'error';
    readonly message: string;
  } | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string): void => {
    setNotice({ type, message });
  }, []);

  useEffect(() => {
    if (loaderData.status === 'authenticated') {
      setToken(loaderData.token);
      setFeed(loaderData.feed);
      setArticleRecords(loaderData.articles);
      update(loaderData.feed.profile);
    } else {
      setToken(null);
      setFeed(null);
      setArticleRecords([]);
    }
  }, [loaderData, update]);

  const loadAdminData = useCallback(
    async (activeToken: string): Promise<void> => {
      try {
        const [homeData, articlesData] = await Promise.all([
          adminApi.getHomeFeed(),
          adminApi.listArticles(activeToken),
        ]);
        invalidateRouteDataCache();
        setFeed(homeData);
        update(homeData.profile);
        setArticleRecords(articlesData.articles);
      } catch (err: unknown) {
        if (err instanceof AdminApiError && err.status === 401) {
          clearStoredAdminToken();
          setToken(null);
          setFeed(null);
          setArticleRecords([]);
          return;
        }
        notify('error', err instanceof Error ? err.message : '加载后台数据失败');
      }
    },
    [notify, update],
  );

  async function handleLoginSuccess(newToken: string): Promise<void> {
    setStoredAdminToken(newToken);
    const [homeData, articlesData] = await Promise.all([
      adminApi.getHomeFeed(),
      adminApi.listArticles(newToken),
    ]);
    invalidateRouteDataCache();
    setFeed(homeData);
    update(homeData.profile);
    setArticleRecords(articlesData.articles);
    setToken(newToken);
  }

  async function handleLogout(): Promise<void> {
    if (token !== null) {
      try {
        await adminApi.logout(token);
      } catch {
        // ignore logout failure
      }
    }
    clearStoredAdminToken();
    setToken(null);
    setFeed(null);
    setArticleRecords([]);
    setNotice(null);
  }

  if (token === null || feed === null) {
    return (
      <AdminLoginCard
        onSuccess={async (newToken) => {
          await handleLoginSuccess(newToken);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="geek-panel hud-corners relative p-6">
        <CornerMarks />
        <WashiTape tone="mint" className="absolute -top-2.5 left-8 -rotate-2" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs tracking-widest text-[#28754f] dark:text-[#76cc9f]">
              ADMIN // SQLITE CONSOLE
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {feed.profile.siteName} 后台管理
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="geek-btn border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
            >
              ← 返回前台
            </Link>
            <button
              type="button"
              onClick={() => {
                void handleLogout();
              }}
              className="geek-btn border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs text-white hover:bg-slate-800 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              退出登录
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          {TAB_ITEMS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setNotice(null);
              }}
              className={
                activeTab === tab.id
                  ? 'geek-btn border border-slate-900 bg-slate-900 px-3 py-1.5 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#090d14]'
                  : 'geek-btn border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-600 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white'
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {notice !== null ? (
        <div
          className={
            notice.type === 'success'
              ? 'border border-[#59b285] bg-[#eaf7f0] px-4 py-2.5 font-mono text-xs text-[#246b48] dark:border-[#59b285]/50 dark:bg-[#59b285]/15 dark:text-[#7fd3a6]'
              : 'border border-[#ea7c9c] bg-[#fdecf1] px-4 py-2.5 font-mono text-xs text-[#a53b5d] dark:border-[#ea7c9c]/50 dark:bg-[#ea7c9c]/15 dark:text-[#f29bb5]'
          }
        >
          {notice.message}
        </div>
      ) : null}

      {activeTab === 'profile' ? (
        <ProfileTab
          token={token}
          profile={feed.profile}
          onUpdated={(updatedProfile) => {
            invalidateRouteDataCache();
            update(updatedProfile);
            setFeed({ ...feed, profile: updatedProfile });
          }}
          onNotify={notify}
        />
      ) : null}

      {activeTab === 'articles' ? (
        <ArticlesTab
          token={token}
          articles={articleRecords}
          onReload={() => loadAdminData(token)}
          onNotify={notify}
        />
      ) : null}

      {activeTab === 'gallery' ? (
        <GalleryTab
          token={token}
          items={feed.gallery}
          onReload={() => loadAdminData(token)}
          onNotify={notify}
        />
      ) : null}

      {activeTab === 'projects' ? (
        <ProjectsTab
          token={token}
          projects={feed.projects}
          onReload={() => loadAdminData(token)}
          onNotify={notify}
        />
      ) : null}

      {activeTab === 'friends' ? (
        <FriendsTab
          token={token}
          friends={feed.friends}
          onReload={() => loadAdminData(token)}
          onNotify={notify}
        />
      ) : null}
    </div>
  );
}

export const Route = createFileRoute('/admin')({
  loader: () => loadAdminRouteData(),
  staleTime: 0,
  preloadStaleTime: 10_000,
  component: AdminPage,
});
