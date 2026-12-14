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
          jpTag="記事 // ARTICLES"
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
                    ? 'geek-btn border border-slate-900 bg-slate-900 px-3 py-1 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#070a0f]'
                    : 'geek-btn border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] hover:border-slate-800 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100'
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
                      ? 'geek-btn border border-slate-900 bg-slate-900 px-3 py-1 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#070a0f]'
                      : 'geek-btn border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] hover:border-slate-800 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100'
                  }
                >
                  #{tag}
                </button>
              ))}
            </>
          }
        />

        <div
          key={selectedTag}
          className="geek-panel divide-y divide-slate-200/90 overflow-hidden dark:divide-slate-800/90"
        >
          {visibleArticles.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                  EMPTY // ARTICLES
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  当前还没有文章内容，可在后台管理面板中发布第一篇文章。
                </p>
              </div>
              <Link
                to="/admin"
                className="geek-btn shrink-0 border border-slate-800 bg-white px-3 py-1.5 font-mono text-xs font-medium text-slate-900 shadow-[2px_2px_0_0_#cbd5e1] hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:bg-slate-100 dark:hover:text-slate-950"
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
                className={
                  hasFiltered
                    ? 'animate-item-pop group relative transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/50'
                    : 'group relative transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/50'
                }
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-[#ea7c9c] transition-transform duration-200 ease-out group-hover:scale-y-100"
                />
                <Link
                  to="/articles/$slug"
                  params={{ slug: article.slug }}
                  className="flex w-full flex-col gap-3 px-5 py-5 text-left sm:px-6 md:grid md:grid-cols-[150px_1fr_auto] md:items-baseline md:gap-8 xl:flex xl:flex-col xl:gap-2.5"
                >
                  <div className="flex items-center justify-between gap-3 font-mono text-xs text-slate-400 md:flex-col md:items-start md:gap-1 xl:w-full xl:flex-row xl:items-center xl:justify-between dark:text-slate-500">
                    <div className="flex items-center gap-3 md:flex-col md:items-start md:gap-1 xl:flex-row xl:items-center xl:gap-2.5">
                      <span className="text-[10px] tracking-widest text-slate-400 transition-colors group-hover:text-[#b54569] dark:text-slate-500 dark:group-hover:text-[#f29eb6]">
                        LOG.{String(idx + 1).padStart(2, '0')}
                      </span>
                      <time
                        dateTime={article.publishedAt}
                        className="tabular-nums text-slate-600 dark:text-slate-400"
                      >
                        {article.publishedAt}
                      </time>
                      <span>{article.readingMinutes} min read</span>
                    </div>
                    <span className="hidden font-mono text-xs text-slate-400 transition-all duration-200 group-hover:translate-x-1 group-hover:text-slate-900 xl:inline dark:text-slate-500 dark:group-hover:text-slate-100">
                      READ →
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {article.featured ? (
                        <span className="border border-[#ea7c9c]/60 bg-[#fdecf1] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#b54569] dark:border-[#ea7c9c]/45 dark:bg-[#ea7c9c]/15 dark:text-[#f3a0b8]">
                          ★ 精选
                        </span>
                      ) : null}
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        [{article.category}]
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#b54569] sm:text-lg dark:text-slate-100 dark:group-hover:text-[#f29eb6]">
                      {article.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {article.excerpt}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className="border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500 transition-colors group-hover:border-slate-300 group-hover:bg-white dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-400 dark:group-hover:border-slate-600 dark:group-hover:bg-slate-800"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <span className="hidden font-mono text-xs text-slate-400 transition-all duration-200 group-hover:translate-x-1.5 group-hover:text-slate-900 md:inline xl:hidden dark:text-slate-500 dark:group-hover:text-slate-100">
                    READ →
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
