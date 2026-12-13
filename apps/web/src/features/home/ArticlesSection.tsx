import { articleDetailSchema, type ArticleDetail, type ArticleSummary } from '@xiey/shared';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';
import { apiClient } from '@/lib/api';

interface ArticlesSectionProps {
  readonly articles: readonly ArticleSummary[];
}

type ReaderState =
  | { readonly status: 'closed' }
  | { readonly status: 'loading'; readonly summary: ArticleSummary }
  | { readonly status: 'ready'; readonly detail: ArticleDetail }
  | { readonly status: 'error'; readonly summary: ArticleSummary; readonly message: string };

function assertHttpOk(response: Response): void {
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)}`);
  }
}

export function ArticlesSection({ articles }: ArticlesSectionProps): ReactElement {
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [reader, setReader] = useState<ReaderState>({ status: 'closed' });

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

  useEffect(() => {
    if (reader.status === 'closed') {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setReader({ status: 'closed' });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reader.status]);

  function openArticle(summary: ArticleSummary): void {
    setReader({ status: 'loading', summary });

    async function fetchDetail(): Promise<void> {
      try {
        const res = await apiClient.api.v1.articles[':slug'].$get({
          param: { slug: summary.slug },
        });
        assertHttpOk(res);
        const raw: unknown = await res.json();
        const detail = articleDetailSchema.parse(raw);
        setReader({ status: 'ready', detail });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : '加载文章正文失败';
        setReader({ status: 'error', summary, message });
      }
    }

    void fetchDetail();
  }

  return (
    <section id="articles" className="scroll-mt-24 space-y-8">
      <SectionHeader
        index="01"
        title="文章"
        subtitle="技术工程笔记、设计观察与日常随笔。点击任意条目即可在首页展开完整阅读。"
        count={visibleArticles.length}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setSelectedTag('ALL');
              }}
              className={
                selectedTag === 'ALL'
                  ? 'rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-950 transition-colors'
                  : 'rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100'
              }
            >
              全部
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setSelectedTag(tag);
                }}
                className={
                  selectedTag === tag
                    ? 'rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-950 transition-colors'
                    : 'rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100'
                }
              >
                {tag}
              </button>
            ))}
          </>
        }
      />

      <div className="divide-y divide-zinc-800/80 border-b border-zinc-800/80">
        {visibleArticles.map((article) => (
          <article key={article.id} className="group py-6 transition-colors first:pt-2">
            <button
              type="button"
              onClick={() => {
                openArticle(article);
              }}
              className="flex w-full flex-col gap-3 text-left md:grid md:grid-cols-[140px_1fr_auto] md:items-baseline md:gap-8"
            >
              <div className="flex items-center gap-3 font-mono text-xs text-zinc-500 md:flex-col md:items-start md:gap-1">
                <time dateTime={article.publishedAt} className="tabular-nums">
                  {article.publishedAt}
                </time>
                <span>{article.readingMinutes} min read</span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {article.featured ? (
                    <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
                      精选
                    </span>
                  ) : null}
                  <span className="text-xs text-zinc-500">{article.category}</span>
                </div>
                <h3 className="text-lg font-medium text-zinc-100 transition-colors group-hover:text-amber-200">
                  {article.title}
                </h3>
                <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">{article.excerpt}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400 ring-1 ring-zinc-800"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <span className="hidden font-mono text-xs text-zinc-500 transition-transform group-hover:translate-x-1 group-hover:text-zinc-200 md:inline">
                阅读 →
              </span>
            </button>
          </article>
        ))}
      </div>

      {reader.status !== 'closed' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="文章阅读"
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          onClick={() => {
            setReader({ status: 'closed' });
          }}
        >
          <div
            className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-zinc-800 bg-zinc-950 p-6 sm:p-10"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/80 pb-4">
              <span className="font-mono text-xs text-zinc-500">
                {reader.status === 'ready' ? reader.detail.category : reader.summary.category}
              </span>
              <button
                type="button"
                onClick={() => {
                  setReader({ status: 'closed' });
                }}
                className="rounded-md border border-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
              >
                ESC 关闭
              </button>
            </div>

            {reader.status === 'loading' ? (
              <div className="space-y-4 py-10">
                <h3 className="text-2xl font-semibold text-zinc-100">{reader.summary.title}</h3>
                <p className="text-sm text-zinc-500">正在通过 Hono RPC 加载正文...</p>
              </div>
            ) : null}

            {reader.status === 'error' ? (
              <div className="space-y-4 py-10">
                <h3 className="text-2xl font-semibold text-zinc-100">{reader.summary.title}</h3>
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  {reader.message}
                </p>
              </div>
            ) : null}

            {reader.status === 'ready' ? (
              <div className="space-y-6 py-8">
                <header className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-500">
                    <time dateTime={reader.detail.publishedAt} className="tabular-nums">
                      {reader.detail.publishedAt}
                    </time>
                    <span>·</span>
                    <span>约 {reader.detail.readingMinutes} 分钟阅读</span>
                  </div>
                  <h3 className="text-2xl font-semibold leading-snug tracking-tight text-zinc-50 sm:text-3xl">
                    {reader.detail.title}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {reader.detail.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-xs text-zinc-400 ring-1 ring-zinc-800"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </header>

                <div className="space-y-5 border-t border-zinc-800/80 pt-6 text-base leading-8 text-zinc-300">
                  {reader.detail.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
