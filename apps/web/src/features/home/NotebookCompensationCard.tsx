import { type HomeFeed } from '@xiey/shared';
import { Link } from '@tanstack/react-router';
import { type ReactElement, useMemo } from 'react';
import { CornerMarks, PencilSparkle, WashiTape } from '@/components/PencilDecor';
import { resolveMediaUrl } from '@/lib/api';

interface DigestItem {
  readonly key: string;
  readonly tag: string;
  readonly tagClass: string;
  readonly label: string;
  readonly detail: string;
  readonly articleSlug?: string;
}

interface CadenceCell {
  readonly date: string;
  readonly count: number;
  readonly level: number;
}

const CADENCE_DAYS = 56;
const FULL_MODE_MIN_HEIGHT = 360;

const LEVEL_CLASSES: readonly string[] = [
  'border-[#7c4dff]/15 bg-[#f5f3ff] dark:border-[#a78bfa]/15 dark:bg-[#171932]',
  'border-[#c4b5fd] bg-[#ddd6fe] dark:border-[#7c4dff]/55 dark:bg-[#7c4dff]/35',
  'border-[#22d3ee] bg-[#a5f3fc] dark:border-[#38e8ff]/65 dark:bg-[#06b6d4]/45',
  'border-[#ec4899] bg-[#f472b6] dark:border-[#f472b6]/85 dark:bg-[#ec4899]/75',
];

function formatSyncDate(iso: string): string {
  const datePart = iso.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart.replaceAll('-', '.') : datePart;
}

function buildCadenceGrid(feed: HomeFeed): {
  readonly cells: readonly CadenceCell[];
  readonly totalInWindow: number;
} {
  const countsByDate = new Map<string, number>();

  for (const article of feed.articles) {
    countsByDate.set(article.publishedAt, (countsByDate.get(article.publishedAt) ?? 0) + 1);
  }
  for (const item of feed.gallery) {
    countsByDate.set(item.takenAt, (countsByDate.get(item.takenAt) ?? 0) + 1);
  }

  const endDate = new Date(`${feed.updatedAt.slice(0, 10)}T00:00:00Z`);
  const anchorMs = Number.isNaN(endDate.getTime()) ? Date.now() : endDate.getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const cells: CadenceCell[] = [];
  let totalInWindow = 0;

  for (let offset = CADENCE_DAYS - 1; offset >= 0; offset -= 1) {
    const isoDate = new Date(anchorMs - offset * dayMs).toISOString().slice(0, 10);
    const count = countsByDate.get(isoDate) ?? 0;
    totalInWindow += count;
    cells.push({
      date: isoDate,
      count,
      level: Math.min(count, 3),
    });
  }

  return { cells, totalInWindow };
}

function buildDigestItems(feed: HomeFeed): readonly DigestItem[] {
  const items: DigestItem[] = [];

  const latestArticle = feed.articles[0];
  if (latestArticle !== undefined) {
    items.push({
      key: `article-${latestArticle.id}`,
      tag: '文章',
      tagClass: 'text-[#be185d] dark:text-[#f472b6]',
      label: '最新更新',
      detail: `${latestArticle.title}（${latestArticle.publishedAt}）`,
      articleSlug: latestArticle.slug,
    });
  }

  const latestGallery = feed.gallery[0];
  if (latestGallery !== undefined) {
    items.push({
      key: `gallery-${latestGallery.id}`,
      tag: '画廊',
      tagClass: 'text-[#0e7490] dark:text-[#38e8ff]',
      label: '最新影像',
      detail: `${latestGallery.title} · ${latestGallery.location}（${latestGallery.takenAt}）`,
    });
  }

  const activeProject =
    feed.projects.find((project) => project.status === 'active') ?? feed.projects[0];
  if (activeProject !== undefined) {
    items.push({
      key: `project-${activeProject.id}`,
      tag: '项目',
      tagClass: 'text-[#047857] dark:text-[#34d399]',
      label: activeProject.status === 'active' ? '进行中' : '近期作品',
      detail: `${activeProject.name} — ${activeProject.tagline}`,
    });
  }

  if (feed.articles.length > 0) {
    const categories = new Set(feed.articles.map((article) => article.category));
    const totalMinutes = feed.articles.reduce((sum, article) => sum + article.readingMinutes, 0);
    const featuredCount = feed.articles.filter((article) => article.featured).length;
    items.push({
      key: 'archive-stats',
      tag: '归档',
      tagClass: 'text-[#5b21b6] dark:text-[#c4b5fd]',
      label: '写作统计',
      detail: `${String(categories.size)} 个分类 · 累计 ${String(totalMinutes)} 分钟阅读 · ${String(featuredCount)} 篇精选`,
    });
  } else if (feed.gallery.length > 0) {
    const locations = new Set(feed.gallery.map((item) => item.location));
    items.push({
      key: 'gallery-stats',
      tag: '归档',
      tagClass: 'text-[#5b21b6] dark:text-[#c4b5fd]',
      label: '画廊统计',
      detail: `共 ${String(feed.gallery.length)} 件作品 · 覆盖 ${String(locations.size)} 处地点`,
    });
  }

  if (items.length < 4 && feed.friends.length > 0) {
    items.push({
      key: 'friends-count',
      tag: '友链',
      tagClass: 'text-slate-600 dark:text-slate-300',
      label: '邻居站点',
      detail: `已收录 ${String(feed.friends.length)} 个站点`,
    });
  }

  return items.slice(0, 4);
}

interface NotebookCompensationCardProps {
  readonly feed: HomeFeed;
  readonly visibleArticles: number;
  readonly availableHeight: number;
}

export function NotebookCompensationCard({
  feed,
  visibleArticles,
  availableHeight,
}: NotebookCompensationCardProps): ReactElement {
  const isFullMode = availableHeight >= FULL_MODE_MIN_HEIGHT;
  const syncDate = useMemo(() => formatSyncDate(feed.updatedAt), [feed.updatedAt]);
  const digestItems = useMemo(() => buildDigestItems(feed), [feed]);
  const cadence = useMemo(() => buildCadenceGrid(feed), [feed]);
  const displayedItems = isFullMode ? digestItems : digestItems.slice(0, 3);

  return (
    <aside className="geek-panel hud-corners holo-sheen group relative flex flex-1 flex-col justify-between p-6">
      <CornerMarks />
      <WashiTape tone="amber" className="absolute -top-2.5 right-10 rotate-2" />
      <PencilSparkle tone="sky" className="absolute bottom-4 right-4 hidden sm:block" />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7c4dff]/20 pb-3 dark:border-[#a78bfa]/20">
          <span className="font-mono text-xs font-semibold tracking-wider text-[#5b21b6] dark:text-[#c4b5fd]">
            站点动态摘要 · {feed.profile.siteName}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            更新于 {syncDate}
          </span>
        </div>

        <div
          className={
            isFullMode && feed.profile.display.notebookImageUrl !== ''
              ? 'grid items-center gap-6 md:grid-cols-[1.25fr_0.85fr]'
              : 'space-y-4'
          }
        >
          <div className="space-y-4">
            <ul className="space-y-2.5">
              {displayedItems.map((item) => (
                <li
                  key={item.key}
                  className="flex items-baseline gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                >
                  <span className={`shrink-0 font-mono font-bold ${item.tagClass}`}>
                    {item.tag}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="shrink-0 font-medium text-[#1a1830] dark:text-[#eef0ff]">
                    {item.label}
                  </span>
                  {item.articleSlug !== undefined ? (
                    <Link
                      to="/articles/$slug"
                      params={{ slug: item.articleSlug }}
                      className="truncate text-slate-600 underline decoration-[#7c4dff]/35 underline-offset-2 transition-colors hover:text-[#be185d] hover:decoration-[#ec4899] dark:text-slate-300 dark:hover:text-[#f472b6]"
                    >
                      {item.detail}
                    </Link>
                  ) : (
                    <span className="truncate text-slate-500 dark:text-slate-400">
                      {item.detail}
                    </span>
                  )}
                </li>
              ))}
            </ul>

            {isFullMode ? (
              <div className="space-y-2 border-t border-[#7c4dff]/15 pt-3.5 dark:border-[#a78bfa]/15">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  <span>近 56 天更新节律</span>
                  <span className="tabular-nums">{cadence.totalInWindow} 条记录</span>
                </div>
                <div className="inline-grid grid-cols-14 gap-1.5">
                  {cadence.cells.map((cell) => {
                    const cellClass = LEVEL_CLASSES[cell.level] ?? LEVEL_CLASSES[0] ?? '';
                    return (
                      <span
                        key={cell.date}
                        title={`${cell.date}: ${String(cell.count)} 条记录`}
                        className={`h-2.5 w-2.5 border transition-transform duration-150 hover:scale-125 ${cellClass}`}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {isFullMode && feed.profile.display.notebookImageUrl !== '' ? (
            <div className="animate-sketch-float flex flex-col items-center gap-2.5">
              <div className="w-full max-w-[240px] overflow-hidden rounded-xl border border-[#7c4dff]/30 bg-white/60 p-1.5 shadow-[0_14px_30px_-14px_rgba(124,77,255,0.34)] backdrop-blur-md transition-transform duration-300 group-hover:-rotate-1 dark:border-[#38e8ff]/35 dark:bg-[#141730]/75 dark:shadow-[0_14px_30px_-14px_rgba(56,232,255,0.26)]">
                <img
                  src={resolveMediaUrl(feed.profile.display.notebookImageUrl)}
                  alt={feed.profile.siteName}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full rounded-lg object-cover"
                />
              </div>
              <p className="line-clamp-2 text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {feed.profile.tagline}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#7c4dff]/20 pt-3 font-mono text-[11px] text-slate-500 dark:border-[#a78bfa]/20 dark:text-slate-400">
        <span className="tabular-nums">
          当前展示 {String(visibleArticles).padStart(2, '0')} /{' '}
          {String(feed.articles.length).padStart(2, '0')} 篇文章
        </span>
        {feed.articles.length > 0 ? (
          <span>点击任意文章标题进入阅读 →</span>
        ) : (
          <Link
            to="/admin"
            className="font-semibold text-[#5b21b6] transition-colors hover:text-[#ec4899] dark:text-[#38e8ff] dark:hover:text-[#f472b6]"
          >
            前往后台管理 →
          </Link>
        )}
      </div>
    </aside>
  );
}
