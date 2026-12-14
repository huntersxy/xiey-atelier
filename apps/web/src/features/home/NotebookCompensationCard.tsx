import { type HomeFeed } from '@xiey/shared';
import { Link } from '@tanstack/react-router';
import { type ReactElement, useMemo } from 'react';
import { CornerMarks, PencilSparkle, WashiTape } from '@/components/PencilDecor';
import { resolveMediaUrl } from '@/lib/api';

interface DigestItem {
  readonly key: string;
  readonly badge: string;
  readonly badgeClass: string;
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
  'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50',
  'border-[#f4b6c8] bg-[#fdecf1] dark:border-[#ea7c9c]/45 dark:bg-[#ea7c9c]/25',
  'border-[#8bc8ec] bg-[#dcf0fb] dark:border-[#55a9dc]/55 dark:bg-[#55a9dc]/35',
  'border-[#ea7c9c] bg-[#f6a5be] dark:border-[#ea7c9c]/80 dark:bg-[#ea7c9c]/65',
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
      badge: 'POST',
      badgeClass:
        'border-[#ea7c9c]/60 bg-[#fdecf1] text-[#b54569] dark:border-[#ea7c9c]/45 dark:bg-[#ea7c9c]/15 dark:text-[#f3a0b8]',
      label: '最新文章',
      detail: `${latestArticle.title}（${latestArticle.publishedAt}）`,
      articleSlug: latestArticle.slug,
    });
  }

  const latestGallery = feed.gallery[0];
  if (latestGallery !== undefined) {
    items.push({
      key: `gallery-${latestGallery.id}`,
      badge: 'SHOT',
      badgeClass:
        'border-[#55a9dc]/60 bg-[#eaf6fd] text-[#236996] dark:border-[#55a9dc]/45 dark:bg-[#55a9dc]/15 dark:text-[#84c8f0]',
      label: '最新画廊',
      detail: `${latestGallery.title} · ${latestGallery.location}（${latestGallery.takenAt}）`,
    });
  }

  const activeProject =
    feed.projects.find((project) => project.status === 'active') ?? feed.projects[0];
  if (activeProject !== undefined) {
    items.push({
      key: `project-${activeProject.id}`,
      badge: 'PROJ',
      badgeClass:
        'border-[#59b285]/60 bg-[#eaf7f0] text-[#28754f] dark:border-[#59b285]/45 dark:bg-[#59b285]/15 dark:text-[#7ed3a6]',
      label: activeProject.status === 'active' ? '进行中项目' : '近期项目',
      detail: `${activeProject.name} — ${activeProject.tagline}`,
    });
  }

  if (feed.articles.length > 0) {
    const categories = new Set(feed.articles.map((article) => article.category));
    const totalMinutes = feed.articles.reduce((sum, article) => sum + article.readingMinutes, 0);
    const featuredCount = feed.articles.filter((article) => article.featured).length;
    items.push({
      key: 'archive-stats',
      badge: 'STAT',
      badgeClass:
        'border-[#df9f3d]/60 bg-[#fdf5e6] text-[#946218] dark:border-[#df9f3d]/45 dark:bg-[#df9f3d]/15 dark:text-[#efc173]',
      label: '写作归档',
      detail: `${String(categories.size)} 个分类 · 累计 ${String(totalMinutes)} 分钟阅读 · ${String(featuredCount)} 篇精选`,
    });
  } else if (feed.gallery.length > 0) {
    const locations = new Set(feed.gallery.map((item) => item.location));
    items.push({
      key: 'gallery-stats',
      badge: 'STAT',
      badgeClass:
        'border-[#df9f3d]/60 bg-[#fdf5e6] text-[#946218] dark:border-[#df9f3d]/45 dark:bg-[#df9f3d]/15 dark:text-[#efc173]',
      label: '画廊归档',
      detail: `共 ${String(feed.gallery.length)} 件作品 · 覆盖 ${String(locations.size)} 处地点`,
    });
  }

  if (items.length < 4 && feed.friends.length > 0) {
    items.push({
      key: 'friends-count',
      badge: 'LINK',
      badgeClass:
        'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
      label: '友情链接',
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
    <aside className="geek-panel hud-corners group relative flex flex-1 flex-col justify-between p-6">
      <CornerMarks />
      <WashiTape tone="mint" className="absolute -top-2.5 right-10 rotate-2" />
      <PencilSparkle tone="amber" className="absolute bottom-4 right-4 hidden sm:block" />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-slate-500 dark:text-slate-400">
            <span className="h-2 w-2 rounded-full bg-[#59b285]" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              SITE DIGEST // {feed.profile.siteName}
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-widest text-slate-400 dark:text-slate-500">
            SYNC · {syncDate}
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
                  <span
                    className={`w-14 shrink-0 border px-1.5 py-0.5 text-center font-mono text-[10px] font-semibold ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                  <span className="shrink-0 font-medium text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                  {item.articleSlug !== undefined ? (
                    <Link
                      to="/articles/$slug"
                      params={{ slug: item.articleSlug }}
                      className="truncate text-slate-600 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-[#b54569] hover:decoration-[#ea7c9c] dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-[#f29eb6]"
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
              <div className="space-y-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  <span>ACTIVITY CADENCE // 近 56 天更新记录</span>
                  <span>{cadence.totalInWindow} ENTRIES</span>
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
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-full max-w-[240px] overflow-hidden border border-slate-200 bg-white p-2 shadow-[3px_3px_0_0_#e5e9f0] transition-transform duration-300 group-hover:-rotate-1 dark:border-slate-700/80 dark:bg-[#dce2ec] dark:shadow-[3px_3px_0_0_#070a0f]">
                <img
                  src={resolveMediaUrl(feed.profile.display.notebookImageUrl)}
                  alt={feed.profile.siteName}
                  className="sketch-blend aspect-[4/3] w-full object-cover dark:brightness-[0.92]"
                />
              </div>
              <p className="line-clamp-2 text-center font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {feed.profile.tagline}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3 font-mono text-[10px] tracking-wider text-slate-400 dark:border-slate-800 dark:text-slate-500">
        <span>
          SHOWING {String(visibleArticles).padStart(2, '0')} /{' '}
          {String(feed.articles.length).padStart(2, '0')} ARTICLES
        </span>
        {feed.articles.length > 0 ? (
          <span>CLICK ANY LOG TO OPEN READER →</span>
        ) : (
          <Link
            to="/admin"
            className="text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
          >
            OPEN ADMIN PANEL →
          </Link>
        )}
      </div>
    </aside>
  );
}
