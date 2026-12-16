import { type HomeFeed } from '@xiey/shared';
import { Link } from '@tanstack/react-router';
import { type ReactElement, useMemo } from 'react';
import { CornerMarks } from '@/components/PencilDecor';
import { resolveMediaUrl } from '@/lib/api';
import { GALLERY_CATEGORY_LABELS } from '@/lib/galleryCategories';

interface DigestItem {
  readonly key: string;
  readonly tag: string;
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
  'border-slate-900/[0.06] bg-slate-100/80 dark:border-slate-400/10 dark:bg-[#171b2b]',
  'border-[#5b5bd6]/25 bg-[#5b5bd6]/20 dark:border-[#818cf8]/30 dark:bg-[#818cf8]/25',
  'border-[#5b5bd6]/45 bg-[#5b5bd6]/45 dark:border-[#818cf8]/55 dark:bg-[#818cf8]/50',
  'border-[#5b5bd6]/70 bg-[#5b5bd6]/80 dark:border-[#a5b4fc]/80 dark:bg-[#818cf8]/85',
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
      label: '最新更新',
      detail: `${latestArticle.title}（${latestArticle.publishedAt}）`,
      articleSlug: latestArticle.slug,
    });
  }

  const latestGallery = feed.gallery[0];
  if (latestGallery !== undefined) {
    const galleryHeading =
      latestGallery.title.trim() !== ''
        ? latestGallery.title.trim()
        : GALLERY_CATEGORY_LABELS[latestGallery.category];
    const galleryDetailParts = [galleryHeading, latestGallery.location.trim()].filter(
      (part) => part !== '',
    );
    items.push({
      key: `gallery-${latestGallery.id}`,
      tag: '画廊',
      label: '最新影像',
      detail: `${galleryDetailParts.join(' · ')}（${latestGallery.takenAt}）`,
    });
  }

  const activeProject =
    feed.projects.find((project) => project.status === 'active') ?? feed.projects[0];
  if (activeProject !== undefined) {
    items.push({
      key: `project-${activeProject.id}`,
      tag: '项目',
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
      label: '写作统计',
      detail: `${String(categories.size)} 个分类 · 累计 ${String(totalMinutes)} 分钟阅读 · ${String(featuredCount)} 篇精选`,
    });
  } else if (feed.gallery.length > 0) {
    const categories = new Set(feed.gallery.map((item) => item.category));
    items.push({
      key: 'gallery-stats',
      tag: '归档',
      label: '画廊统计',
      detail: `共 ${String(feed.gallery.length)} 件作品 · ${String(categories.size)} 个分类`,
    });
  }

  if (items.length < 4 && feed.friends.length > 0) {
    items.push({
      key: 'friends-count',
      tag: '友链',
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

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/[0.08] pb-3 dark:border-slate-400/[0.12]">
          <span className="font-mono text-xs font-semibold tracking-wider text-[#11131a] dark:text-[#eceef4]">
            站点动态摘要 · {feed.profile.siteName}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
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
                  className="flex items-baseline gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400"
                >
                  <span className="shrink-0 font-mono font-semibold text-[#5b5bd6] dark:text-[#818cf8]">
                    {item.tag}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    /
                  </span>
                  <span className="shrink-0 font-medium text-[#11131a] dark:text-[#eceef4]">
                    {item.label}
                  </span>
                  {item.articleSlug !== undefined ? (
                    <Link
                      to="/articles/$slug"
                      params={{ slug: item.articleSlug }}
                      className="truncate text-slate-600 underline decoration-slate-300 underline-offset-2 transition-colors hover:text-[#5b5bd6] hover:decoration-[#5b5bd6] dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-[#a5b4fc]"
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
              <div className="space-y-2 border-t border-slate-900/[0.07] pt-3.5 dark:border-slate-400/[0.1]">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 dark:text-slate-500">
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
                        className={`h-2.5 w-2.5 rounded-[2px] border transition-transform duration-150 hover:scale-125 ${cellClass}`}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {isFullMode && feed.profile.display.notebookImageUrl !== '' ? (
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-full max-w-[240px] overflow-hidden rounded-xl border border-slate-900/10 bg-white/75 p-1.5 shadow-xs dark:border-slate-400/16 dark:bg-[#151828]">
                <img
                  src={resolveMediaUrl(feed.profile.display.notebookImageUrl)}
                  alt={feed.profile.siteName}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full rounded-lg object-cover"
                />
              </div>
              <p className="line-clamp-2 text-center font-mono text-[11px] text-slate-400 dark:text-slate-500">
                {feed.profile.tagline}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.07] pt-3.5 font-mono text-[11px] text-slate-400 dark:border-slate-400/[0.1] dark:text-slate-500">
        <span className="tabular-nums">
          当前展示 {String(visibleArticles).padStart(2, '0')} /{' '}
          {String(feed.articles.length).padStart(2, '0')} 篇文章
        </span>
        <Link
          to="/admin"
          className="font-medium text-slate-600 transition-colors hover:text-[#5b5bd6] dark:text-slate-300 dark:hover:text-[#a5b4fc]"
        >
          后台管理 →
        </Link>
      </div>
    </aside>
  );
}
