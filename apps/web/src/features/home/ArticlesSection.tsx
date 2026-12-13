import { articleDetailSchema, type ArticleDetail, type ArticleSummary } from '@xiey/shared';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { PencilUnderline } from '@/components/PencilDecor';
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
    <section id="articles" className="scroll-mt-24 space-y-7">
      <SectionHeader
        index="01"
        jpTag="記事 // ARTICLES"
        title="文章"
        subtitle="技术工程笔记、设计观察与日常随笔。点击条目在当前页拉出白纸阅读抽屉。"
        count={visibleArticles.length}
        tone="pink"
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setSelectedTag('ALL');
              }}
              className={
                selectedTag === 'ALL'
                  ? 'border border-slate-900 bg-slate-900 px-3 py-1 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] transition-colors'
                  : 'border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] transition-colors hover:border-slate-800 hover:text-slate-950'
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
                    ? 'border border-slate-900 bg-slate-900 px-3 py-1 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] transition-colors'
                    : 'border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] transition-colors hover:border-slate-800 hover:text-slate-950'
                }
              >
                #{tag}
              </button>
            ))}
          </>
        }
      />

      <div className="geek-panel divide-y divide-slate-200/90">
        {visibleArticles.map((article, idx) => (
          <article key={article.id} className="group transition-colors hover:bg-slate-50/90">
            <button
              type="button"
              onClick={() => {
                openArticle(article);
              }}
              className="flex w-full flex-col gap-3 px-5 py-5 text-left sm:px-6 md:grid md:grid-cols-[150px_1fr_auto] md:items-baseline md:gap-8"
            >
              <div className="flex items-center gap-3 font-mono text-xs text-slate-400 md:flex-col md:items-start md:gap-1">
                <span className="text-[10px] tracking-widest text-slate-400">
                  LOG.{String(idx + 1).padStart(2, '0')}
                </span>
                <time dateTime={article.publishedAt} className="tabular-nums text-slate-600">
                  {article.publishedAt}
                </time>
                <span>{article.readingMinutes} min read</span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {article.featured ? (
                    <span className="border border-[#ea7c9c]/60 bg-[#fdecf1] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#b54569]">
                      ★ 精选
                    </span>
                  ) : null}
                  <span className="font-mono text-xs text-slate-500">[{article.category}]</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 transition-colors group-hover:text-[#b54569] sm:text-lg">
                  {article.title}
                </h3>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                  {article.excerpt}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {article.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-500"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <span className="hidden font-mono text-xs text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-slate-900 md:inline">
                OPEN →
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
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-xs"
          onClick={() => {
            setReader({ status: 'closed' });
          }}
        >
          <div
            className="drafting-grid flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-slate-300 bg-[#fcfcfd] p-6 shadow-[-8px_0_0_0_rgba(203,213,225,0.65)] sm:p-10"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-300 pb-4">
              <span className="font-mono text-xs text-slate-500">
                READER //{' '}
                {reader.status === 'ready' ? reader.detail.category : reader.summary.category}
              </span>
              <button
                type="button"
                onClick={() => {
                  setReader({ status: 'closed' });
                }}
                className="border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e2e8f0] transition-colors hover:border-slate-900 hover:text-slate-950"
              >
                ESC 关闭
              </button>
            </div>

            {reader.status === 'loading' ? (
              <div className="space-y-4 py-10">
                <h3 className="text-2xl font-bold text-slate-900">{reader.summary.title}</h3>
                <p className="font-mono text-xs text-slate-500">LOADING VIA HONO RPC...</p>
              </div>
            ) : null}

            {reader.status === 'error' ? (
              <div className="space-y-4 py-10">
                <h3 className="text-2xl font-bold text-slate-900">{reader.summary.title}</h3>
                <p className="border border-[#ea7c9c] bg-[#fdecf1] p-4 text-sm text-[#9c3255]">
                  {reader.message}
                </p>
              </div>
            ) : null}

            {reader.status === 'ready' ? (
              <div className="space-y-6 py-8">
                <header className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-500">
                    <time dateTime={reader.detail.publishedAt} className="tabular-nums">
                      {reader.detail.publishedAt}
                    </time>
                    <span>·</span>
                    <span>约 {reader.detail.readingMinutes} 分钟阅读</span>
                  </div>
                  <h3 className="text-2xl font-bold leading-snug tracking-tight text-slate-900 sm:text-3xl">
                    {reader.detail.title}
                  </h3>
                  <PencilUnderline tone="pink" />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {reader.detail.tags.map((tag) => (
                      <span
                        key={tag}
                        className="border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </header>

                <div className="space-y-5 border-t border-slate-200 bg-white/90 p-6 text-base leading-8 text-slate-700 shadow-[4px_4px_0_0_#e5e9f0] ring-1 ring-slate-200">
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
