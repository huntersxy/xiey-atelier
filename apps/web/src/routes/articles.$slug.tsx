import { ProfileContext } from '@/lib/profile';
import { DEFAULT_SITE_NAME } from '@xiey/shared';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useState } from 'react';
import {
  CornerMarks,
  PencilDivider,
  PencilSparkle,
  PencilUnderline,
  WashiTape,
} from '@/components/PencilDecor';
import { MarkdownBlock } from '@/features/articles/MarkdownContent';
import { loadArticleData } from '@/lib/routeData';

function ArticlePending(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="h-9 border-b border-slate-300/80 pb-4 dark:border-slate-800" />
      <div className="geek-panel space-y-5 p-8">
        <div className="h-5 w-40 animate-pulse bg-slate-100 dark:bg-slate-800" />
        <div className="h-9 w-3/4 animate-pulse bg-slate-100 dark:bg-slate-800" />
        <div className="h-4 w-full animate-pulse bg-slate-100 dark:bg-slate-800" />
        <div className="h-4 w-5/6 animate-pulse bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}

function ArticleDetailPage(): ReactElement {
  const { slug } = Route.useParams();
  const { profile } = useContext(ProfileContext);
  const state = Route.useLoaderData();
  const [readProgress, setReadProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(() =>
    state.status === 'ready' ? (state.article.sections[0]?.id ?? null) : null,
  );

  useEffect(() => {
    if (state.status !== 'ready') {
      setReadProgress(0);
      setActiveSectionId(null);
      return;
    }

    const sections = state.article.sections;

    const handleScroll = (): void => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 1;
      setReadProgress(ratio);

      let currentId = sections[0]?.id ?? null;
      for (const section of sections) {
        const el = document.getElementById(section.id);
        if (el !== null && el.getBoundingClientRect().top <= 160) {
          currentId = section.id;
        }
      }
      setActiveSectionId(currentId);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [state]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <title>
        {(state.status === 'ready' ? state.article.title : '文章') +
          ' — ' +
          (profile?.siteName ?? DEFAULT_SITE_NAME)}
      </title>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[3px] bg-transparent"
      >
        <div
          style={{ transform: `scaleX(${String(readProgress)})` }}
          className="h-full origin-left bg-gradient-to-r from-[#ea7c9c] via-[#55a9dc] to-[#59b285] transition-transform duration-100 ease-out"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/80 pb-4 dark:border-slate-800">
        <Link
          to="/"
          hash="articles"
          className="geek-btn group inline-flex items-center gap-2 border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-medium text-slate-700 shadow-[2px_2px_0_0_#e5e9f0] hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100"
        >
          <span className="transition-transform duration-200 group-hover:-translate-x-1">←</span>
          <span>返回首页文章区</span>
        </Link>

        <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
          PATH // /articles/{slug}
        </span>
      </div>

      {state.status === 'not_found' ? (
        <section className="geek-panel hud-corners relative max-w-xl space-y-4 p-8">
          <CornerMarks />
          <p className="font-mono text-xs tracking-widest text-[#b54569] dark:text-[#f093ae]">
            ERR // ARTICLE_NOT_FOUND
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">未找到这篇文章</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            链接{' '}
            <code className="border border-slate-200 bg-slate-50 px-1.5 py-0.5 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {slug}
            </code>{' '}
            对应的文章不存在或已迁移。
          </p>
          <Link
            to="/"
            hash="articles"
            className="geek-btn inline-flex border border-slate-800 bg-white px-4 py-2 font-mono text-xs font-medium text-slate-900 shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[3px_3px_0_0_#070a0f] dark:hover:bg-slate-100 dark:hover:text-slate-950"
          >
            回到文章列表
          </Link>
        </section>
      ) : null}

      {state.status === 'error' ? (
        <section className="geek-panel hud-corners relative max-w-xl space-y-3 p-8">
          <CornerMarks />
          <p className="font-mono text-xs tracking-widest text-[#b54569] dark:text-[#f093ae]">
            ERR // FETCH_FAILED
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">文章加载失败</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{state.message}</p>
        </section>
      ) : null}

      {state.status === 'ready' ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_236px]">
          <article className="geek-panel hud-corners group relative p-6 sm:p-10">
            <CornerMarks />
            <WashiTape tone="pink" className="absolute -top-2.5 left-8 -rotate-2" />
            <PencilSparkle tone="sky" className="absolute right-5 top-5 hidden sm:block" />

            <header className="space-y-4 border-b border-slate-200 pb-7 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                <span className="border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-800 shadow-[2px_2px_0_0_#e5e9f0] dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:shadow-[2px_2px_0_0_#070a0f]">
                  {state.article.category}
                </span>
                {state.article.featured ? (
                  <span className="border border-[#ea7c9c]/60 bg-[#fdecf1] px-2 py-0.5 text-[#b54569] dark:border-[#ea7c9c]/45 dark:bg-[#ea7c9c]/15 dark:text-[#f3a0b8]">
                    ★ 精选
                  </span>
                ) : null}
                <time dateTime={state.article.publishedAt} className="tabular-nums">
                  {state.article.publishedAt}
                </time>
                <span>·</span>
                <span>约 {state.article.readingMinutes} 分钟阅读</span>
              </div>

              <h1 className="text-2xl font-bold leading-snug tracking-tight text-slate-900 sm:text-4xl sm:leading-tight dark:text-slate-100">
                {state.article.title}
              </h1>
              <PencilUnderline tone="pink" className="w-44" />

              <p className="border-l-2 border-[#ea7c9c] bg-slate-50/90 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:border-[#ea7c9c]/80 dark:bg-slate-800/55 dark:text-slate-300">
                {state.article.excerpt}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {state.article.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </header>

            <div className="space-y-10 pt-8">
              {state.article.sections.map((section, idx) => (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                  <h2 className="flex items-baseline gap-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
                    <span className="font-mono text-xs font-semibold text-[#ea7c9c]">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{section.heading}</span>
                  </h2>
                  <div className="space-y-4 text-[15px] leading-8 text-slate-700 sm:text-base sm:leading-8 dark:text-slate-300">
                    {section.paragraphs.map((paragraph, pIdx) => (
                      <MarkdownBlock key={`${section.id}-${String(pIdx)}`} content={paragraph} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-12 space-y-6">
              <PencilDivider code="END OF LOG" />

              <nav aria-label="上下篇文章导航" className="grid gap-4 sm:grid-cols-2">
                {state.article.prev !== null ? (
                  <Link
                    to="/articles/$slug"
                    params={{ slug: state.article.prev.slug }}
                    className="geek-card group/nav block p-4"
                  >
                    <span className="inline-block font-mono text-[10px] tracking-widest text-slate-400 transition-transform duration-200 group-hover/nav:-translate-x-1 dark:text-slate-500">
                      ← PREV ARTICLE
                    </span>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900 group-hover/nav:text-[#b54569] dark:text-slate-100 dark:group-hover/nav:text-[#f29eb6]">
                      {state.article.prev.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      {state.article.prev.publishedAt}
                    </p>
                  </Link>
                ) : (
                  <div className="border border-dashed border-slate-200 bg-slate-50/50 p-4 font-mono text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500">
                    已是最新一篇
                  </div>
                )}

                {state.article.next !== null ? (
                  <Link
                    to="/articles/$slug"
                    params={{ slug: state.article.next.slug }}
                    className="geek-card group/nav block p-4 sm:text-right"
                  >
                    <span className="inline-block font-mono text-[10px] tracking-widest text-slate-400 transition-transform duration-200 group-hover/nav:translate-x-1 dark:text-slate-500">
                      NEXT ARTICLE →
                    </span>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900 group-hover/nav:text-[#b54569] dark:text-slate-100 dark:group-hover/nav:text-[#f29eb6]">
                      {state.article.next.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      {state.article.next.publishedAt}
                    </p>
                  </Link>
                ) : (
                  <div className="border border-dashed border-slate-200 bg-slate-50/50 p-4 font-mono text-xs text-slate-400 sm:text-right dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500">
                    已是最后一篇
                  </div>
                )}
              </nav>
            </div>
          </article>

          <aside className="hidden space-y-5 lg:sticky lg:top-24 lg:block">
            <div className="geek-panel p-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 font-mono text-[11px] dark:border-slate-800">
                <span className="font-semibold tracking-widest text-slate-500 dark:text-slate-400">
                  OUTLINE // 目录
                </span>
                <span className="tabular-nums text-slate-400 dark:text-slate-500">
                  {String(Math.round(readProgress * 100))}%
                </span>
              </div>
              <ol className="mt-3 space-y-2 text-xs">
                {state.article.sections.map((section, idx) => {
                  const isCurrent = activeSectionId === section.id;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className={`group flex items-baseline gap-2 border-l-2 py-0.5 pl-2.5 transition-all duration-200 ${
                          isCurrent
                            ? 'border-[#ea7c9c] font-semibold text-slate-950 dark:text-slate-100'
                            : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-100'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] ${
                            isCurrent
                              ? 'text-[#ea7c9c]'
                              : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="leading-snug">{section.heading}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="geek-panel space-y-3 p-4">
              <p className="border-b border-slate-200 pb-2 font-mono text-[11px] font-semibold tracking-widest text-slate-500 dark:border-slate-800 dark:text-slate-400">
                META // 档案
              </p>
              <dl className="space-y-2 font-mono text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400 dark:text-slate-500">DATE</dt>
                  <dd className="tabular-nums text-slate-700 dark:text-slate-300">
                    {state.article.publishedAt}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400 dark:text-slate-500">READ</dt>
                  <dd className="text-slate-700 dark:text-slate-300">
                    {state.article.readingMinutes} MIN
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400 dark:text-slate-500">SECTIONS</dt>
                  <dd className="tabular-nums text-slate-700 dark:text-slate-300">
                    {String(state.article.sections.length).padStart(2, '0')}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="geek-btn w-full border border-slate-300 bg-white py-1.5 font-mono text-[11px] text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100"
              >
                ↑ 回到顶部
              </button>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

export const Route = createFileRoute('/articles/$slug')({
  loader: ({ params, abortController }) => loadArticleData(params.slug, abortController.signal),
  staleTime: 30_000,
  preloadStaleTime: 60_000,
  pendingComponent: ArticlePending,
  component: ArticleDetailPage,
});
