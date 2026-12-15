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
                    ? 'geek-btn whitespace-nowrap border border-[#7c4dff] bg-[#7c4dff] px-3 py-1 font-mono text-xs font-semibold text-white shadow-[2px_2px_0_0_rgba(6,182,212,0.4)] dark:border-[#38e8ff] dark:bg-[#7c4dff] dark:text-white'
                    : 'geek-btn whitespace-nowrap border border-[#7c4dff]/25 bg-white/90 px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_rgba(124,77,255,0.12)] hover:border-[#7c4dff] hover:text-[#5b21b6] dark:border-[#a78bfa]/25 dark:bg-[#14162c]/90 dark:text-slate-300 dark:hover:border-[#38e8ff] dark:hover:text-[#38e8ff]'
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
                      ? 'geek-btn whitespace-nowrap border border-[#ec4899] bg-[#ec4899] px-3 py-1 font-mono text-xs font-semibold text-white shadow-[2px_2px_0_0_rgba(124,77,255,0.4)] dark:border-[#f472b6] dark:bg-[#ec4899] dark:text-white'
                      : 'geek-btn whitespace-nowrap border border-[#7c4dff]/25 bg-white/90 px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_rgba(124,77,255,0.12)] hover:border-[#ec4899] hover:text-[#be185d] dark:border-[#a78bfa]/25 dark:bg-[#14162c]/90 dark:text-slate-300 dark:hover:border-[#f472b6] dark:hover:text-[#f472b6]'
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
          className="geek-panel divide-y divide-[#7c4dff]/14 overflow-hidden dark:divide-[#a78bfa]/14"
        >
          {visibleArticles.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs text-[#5b21b6] dark:text-[#c4b5fd]">暂无文章</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  当前还没有文章内容，可在后台管理面板中发布第一篇文章。
                </p>
              </div>
              <Link
                to="/admin"
                className="geek-btn shrink-0 whitespace-nowrap border border-[#7c4dff] bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.28)] hover:bg-[#7c4dff] hover:text-white dark:border-[#38e8ff] dark:bg-[#161933] dark:text-[#38e8ff] dark:hover:bg-[#38e8ff] dark:hover:text-[#090a16]"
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
                }holo-sheen group relative transition-colors duration-200 hover:bg-[#f5f3ff]/75 dark:hover:bg-[#1c1f3d]/75`}
              >
                <Link
                  to="/articles/$slug"
                  params={{ slug: article.slug }}
                  className="flex w-full flex-col gap-3 px-5 py-5 text-left sm:px-6 md:grid md:grid-cols-[150px_1fr_auto] md:items-baseline md:gap-8 xl:flex xl:flex-col xl:gap-2.5"
                >
                  <div className="flex items-center justify-between gap-3 font-mono text-xs text-slate-500 md:flex-col md:items-start md:gap-1 xl:w-full xl:flex-row xl:items-center xl:justify-between dark:text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold text-[#7c4dff] transition-colors group-hover:text-[#ec4899] dark:text-[#38e8ff] dark:group-hover:text-[#f472b6]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <time dateTime={article.publishedAt} className="tabular-nums">
                        {article.publishedAt}
                      </time>
                      <span aria-hidden="true">·</span>
                      <span>{article.readingMinutes} 分钟阅读</span>
                    </div>
                    <span className="hidden font-mono text-xs font-semibold text-[#7c4dff] transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-[#ec4899] xl:inline dark:text-[#38e8ff] dark:group-hover:text-[#f472b6]">
                      阅读 →
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {article.featured ? (
                        <>
                          <span className="font-semibold text-[#be185d] dark:text-[#f472b6]">
                            ✦ 精选
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      ) : null}
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {article.tags.join(' / ')}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#1a1830] transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#7c4dff] sm:text-lg dark:text-[#f8f9ff] dark:group-hover:text-[#38e8ff]">
                      {article.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {article.excerpt}
                    </p>
                  </div>

                  <span className="hidden font-mono text-xs font-semibold text-[#7c4dff] transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-[#ec4899] md:inline xl:hidden dark:text-[#38e8ff] dark:group-hover:text-[#f472b6]">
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
