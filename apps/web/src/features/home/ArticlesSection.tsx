import { type HomeFeed } from '@xiey/shared';
import { Link } from '@tanstack/react-router';
import { type ReactElement, type Ref, useMemo, useState } from 'react';
import { NotebookCompensationCard } from '@/features/home/NotebookCompensationCard';
import { SectionHeader } from '@/features/home/SectionHeader';

const MIN_COMPENSATION_HEIGHT = 180;

interface ArticlesSectionProps {
  readonly subtitle: string;
  readonly feed: HomeFeed;
  readonly primaryContentRef?: Ref<HTMLDivElement>;
  readonly compensationHeight?: number;
}

export function ArticlesSection({
  subtitle,
  feed,
  primaryContentRef,
  compensationHeight = 0,
}: ArticlesSectionProps): ReactElement {
  const { articles } = feed;
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [hasFiltered, setHasFiltered] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const article of articles) {
      for (const tag of article.tags) {
        set.add(tag);
      }
    }
    return [...set];
  }, [articles]);

  const visibleArticles = useMemo(() => {
    if (selectedTag === 'ALL') {
      return articles;
    }
    return articles.filter((article) => article.tags.includes(selectedTag));
  }, [articles, selectedTag]);

  return (
    <section id="articles" className="flex h-full scroll-mt-24 flex-col gap-7">
      <div ref={primaryContentRef} className="flex flex-col gap-7">
        <SectionHeader
          index="01"
          jpTag="記事 · ARTICLES"
          title="文章"
          subtitle={subtitle}
          count={visibleArticles.length}
          tone="pink"
          stackOnDesktop
          actions={
            <>
              <button
                type="button"
                onClick={() => {
                  setHasFiltered(true);
                  setSelectedTag('ALL');
                }}
                className={
                  selectedTag === 'ALL'
                    ? 'geek-btn whitespace-nowrap border border-[#11131a] bg-[#11131a] px-3 py-1 font-mono text-xs font-medium text-white dark:border-slate-200/20 dark:bg-[#eceef4] dark:text-[#0a0c12]'
                    : 'geek-btn whitespace-nowrap border border-slate-900/10 bg-white/80 px-3 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#141724]/80 dark:text-slate-400 dark:hover:border-[#818cf8]/45 dark:hover:text-[#eceef4]'
                }
              >
                全部
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setHasFiltered(true);
                    setSelectedTag(tag);
                  }}
                  className={
                    selectedTag === tag
                      ? 'geek-btn whitespace-nowrap border border-[#5b5bd6] bg-[#5b5bd6] px-3 py-1 font-mono text-xs font-medium text-white dark:border-[#818cf8] dark:bg-[#818cf8] dark:text-[#0a0c12]'
                      : 'geek-btn whitespace-nowrap border border-slate-900/10 bg-white/80 px-3 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#141724]/80 dark:text-slate-400 dark:hover:border-[#818cf8]/45 dark:hover:text-[#eceef4]'
                  }
                >
                  {tag}
                </button>
              ))}
            </>
          }
        />

        <div
          key={selectedTag}
          className="geek-panel divide-y divide-slate-900/[0.07] overflow-hidden dark:divide-slate-400/[0.1]"
        >
          {visibleArticles.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs text-[#5b5bd6] dark:text-[#818cf8]">暂无文章</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  当前还没有文章内容，可在后台管理面板中发布第一篇文章。
                </p>
              </div>
              <Link
                to="/admin"
                className="geek-btn shrink-0 whitespace-nowrap border border-slate-900/12 bg-white px-3.5 py-1.5 font-mono text-xs font-medium text-[#11131a] hover:border-[#5b5bd6]/50 hover:text-[#5b5bd6] dark:border-slate-400/20 dark:bg-[#171b2a] dark:text-[#eceef4] dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
              >
                前往后台发布 →
              </Link>
            </div>
          ) : (
            visibleArticles.map((article, idx) => (
              <article
                key={article.id}
                style={
                  hasFiltered ? { animationDelay: `${String(Math.min(idx, 6) * 45)}ms` } : undefined
                }
                className={`${
                  hasFiltered ? 'animate-item-pop ' : ''
                }holo-sheen group relative transition-colors duration-200 hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03]`}
              >
                <Link
                  to="/articles/$slug"
                  params={{ slug: article.slug }}
                  className="flex w-full flex-col gap-3 px-5 py-5 text-left sm:px-6 md:grid md:grid-cols-[150px_1fr_auto] md:items-baseline md:gap-8 xl:flex xl:flex-col xl:gap-2.5"
                >
                  <div className="flex items-center justify-between gap-3 font-mono text-xs text-slate-500 md:flex-col md:items-start md:gap-1 xl:w-full xl:flex-row xl:items-center xl:justify-between dark:text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold text-[#5b5bd6] dark:text-[#818cf8]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <time dateTime={article.publishedAt} className="tabular-nums">
                        {article.publishedAt}
                      </time>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span>{article.readingMinutes} 分钟阅读</span>
                    </div>
                    <span className="hidden font-mono text-xs font-medium text-slate-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#5b5bd6] xl:inline dark:text-slate-500 dark:group-hover:text-[#a5b4fc]">
                      阅读 →
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {article.featured ? (
                        <>
                          <span className="font-medium text-[#5b5bd6] dark:text-[#a5b4fc]">
                            精选
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                            ·
                          </span>
                        </>
                      ) : null}
                      <span>{article.category}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span>{article.tags.join(' / ')}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#11131a] transition-colors duration-200 group-hover:text-[#5b5bd6] sm:text-lg dark:text-[#f4f6fb] dark:group-hover:text-[#a5b4fc]">
                      {article.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {article.excerpt}
                    </p>
                  </div>

                  <span className="hidden font-mono text-xs font-medium text-slate-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#5b5bd6] md:inline xl:hidden dark:text-slate-500 dark:group-hover:text-[#a5b4fc]">
                    阅读 →
                  </span>
                </Link>
              </article>
            ))
          )}
        </div>
      </div>

      {compensationHeight >= MIN_COMPENSATION_HEIGHT ? (
        <NotebookCompensationCard
          feed={feed}
          visibleArticles={visibleArticles.length}
          availableHeight={compensationHeight}
        />
      ) : null}
    </section>
  );
}
