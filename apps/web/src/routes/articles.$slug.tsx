import { ProfileContext } from '@/lib/profile';
import { DEFAULT_SITE_NAME } from '@xiey/shared';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useContext, type ReactElement, useEffect, useState } from 'react';
import { CornerMarks, PencilDivider, PencilUnderline } from '@/components/PencilDecor';
import { MarkdownBlock } from '@/features/articles/MarkdownContent';
import { loadArticleData } from '@/lib/routeData';

function ArticlePending(): ReactElement {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="h-9 border-b border-slate-900/[0.08] pb-4 dark:border-slate-400/[0.12]" />
      <div className="geek-panel space-y-5 p-8">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
        <div className="h-9 w-3/4 animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
        <div className="h-4 w-full animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200/70 dark:bg-slate-800" />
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
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] bg-transparent"
      >
        <div
          style={{ transform: `scaleX(${String(readProgress)})` }}
          className="h-full origin-left bg-[#5b5bd6] transition-transform duration-100 ease-out dark:bg-[#818cf8]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/[0.08] pb-4 dark:border-slate-400/[0.12]">
        <Link
          to="/"
          hash="articles"
          className="geek-btn group inline-flex items-center gap-2 whitespace-nowrap border border-slate-900/10 bg-white/85 px-3.5 py-1.5 font-mono text-xs font-medium text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#141724] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
        >
          <span className="transition-transform duration-200 group-hover:-translate-x-0.5">←</span>
          <span>返回首页文章区</span>
        </Link>

        <span className="font-mono text-xs text-slate-400 dark:text-slate-500">
          /articles/{slug}
        </span>
      </div>

      {state.status === 'not_found' ? (
        <section className="geek-panel hud-corners relative max-w-xl space-y-4 p-8">
          <CornerMarks />
          <p className="font-mono text-xs tracking-widest text-[#5b5bd6] dark:text-[#818cf8]">
            404 · 未找到文章
          </p>
          <h1 className="font-display text-2xl font-bold text-[#11131a] dark:text-[#f4f6fb]">
            未找到这篇文章
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            链接{' '}
            <code className="rounded border border-slate-900/10 bg-slate-100 px-1.5 py-0.5 text-[#11131a] dark:border-slate-400/20 dark:bg-[#191d2d] dark:text-[#c7d2fe]">
              {slug}
            </code>{' '}
            对应的文章不存在或已迁移。
          </p>
          <Link
            to="/"
            hash="articles"
            className="geek-btn inline-flex border border-[#11131a] bg-[#11131a] px-4 py-2 font-mono text-xs font-medium text-white hover:border-[#5b5bd6] hover:bg-[#5b5bd6] dark:border-slate-200/15 dark:bg-[#eceef4] dark:text-[#0a0c12]"
          >
            回到文章列表
          </Link>
        </section>
      ) : null}

      {state.status === 'error' ? (
        <section className="geek-panel hud-corners relative max-w-xl space-y-3 p-8">
          <CornerMarks />
          <p className="font-mono text-xs tracking-widest text-[#5b5bd6] dark:text-[#818cf8]">
            加载失败
          </p>
          <h1 className="font-display text-2xl font-bold text-[#11131a] dark:text-[#f4f6fb]">
            文章加载失败
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{state.message}</p>
        </section>
      ) : null}

      {state.status === 'ready' ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_236px]">
          <article className="geek-panel hud-corners group relative p-6 sm:p-10">
            <CornerMarks />

            <header className="space-y-4 border-b border-slate-900/[0.08] pb-7 dark:border-slate-400/[0.12]">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400 dark:text-slate-500">
                <span className="font-semibold text-[#5b5bd6] dark:text-[#a5b4fc]">
                  {state.article.category}
                </span>
                {state.article.featured ? (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="font-medium text-[#11131a] dark:text-[#eceef4]">精选</span>
                  </>
                ) : null}
                <span aria-hidden="true">/</span>
                <time dateTime={state.article.publishedAt} className="tabular-nums">
                  {state.article.publishedAt}
                </time>
                <span aria-hidden="true">/</span>
                <span>约 {state.article.readingMinutes} 分钟阅读</span>
              </div>

              <h1 className="font-display text-balance text-2xl font-bold leading-snug tracking-tight text-[#11131a] sm:text-4xl sm:leading-tight dark:text-[#f4f6fb]">
                {state.article.title}
              </h1>
              <PencilUnderline tone="pink" />

              <p className="rounded-xl border border-slate-900/[0.07] bg-slate-50/80 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:border-slate-400/12 dark:bg-[#151828]/80 dark:text-slate-300">
                {state.article.excerpt}
              </p>

              <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                {state.article.tags.join(' · ')}
              </p>
            </header>

            <div className="space-y-10 pt-8">
              {state.article.sections.map((section, idx) => (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                  <h2 className="font-display flex items-baseline gap-2.5 text-lg font-semibold tracking-tight text-[#11131a] sm:text-xl dark:text-[#f4f6fb]">
                    <span className="font-mono text-xs font-semibold text-[#5b5bd6] dark:text-[#818cf8]">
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
              <PencilDivider code="END OF ARTICLE" />

              <nav aria-label="上下篇文章导航" className="grid gap-4 sm:grid-cols-2">
                {state.article.prev !== null ? (
                  <Link
                    to="/articles/$slug"
                    params={{ slug: state.article.prev.slug }}
                    className="geek-card holo-sheen group/nav block p-4"
                  >
                    <span className="inline-block font-mono text-[11px] font-medium text-[#5b5bd6] transition-transform duration-200 group-hover/nav:-translate-x-0.5 dark:text-[#818cf8]">
                      ← 上一篇
                    </span>
                    <p className="font-display mt-1.5 text-sm font-semibold text-[#11131a] group-hover/nav:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover/nav:text-[#a5b4fc]">
                      {state.article.prev.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      {state.article.prev.publishedAt}
                    </p>
                  </Link>
                ) : (
                  <div className="rounded-xl border border-slate-900/[0.07] bg-slate-50/50 p-4 font-mono text-xs text-slate-400 dark:border-slate-400/10 dark:bg-[#131623]/50 dark:text-slate-500">
                    已是最新一篇
                  </div>
                )}

                {state.article.next !== null ? (
                  <Link
                    to="/articles/$slug"
                    params={{ slug: state.article.next.slug }}
                    className="geek-card holo-sheen group/nav block p-4 sm:text-right"
                  >
                    <span className="inline-block font-mono text-[11px] font-medium text-[#5b5bd6] transition-transform duration-200 group-hover/nav:translate-x-0.5 dark:text-[#818cf8]">
                      下一篇 →
                    </span>
                    <p className="font-display mt-1.5 text-sm font-semibold text-[#11131a] group-hover/nav:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover/nav:text-[#a5b4fc]">
                      {state.article.next.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      {state.article.next.publishedAt}
                    </p>
                  </Link>
                ) : (
                  <div className="rounded-xl border border-slate-900/[0.07] bg-slate-50/50 p-4 font-mono text-xs text-slate-400 sm:text-right dark:border-slate-400/10 dark:bg-[#131623]/50 dark:text-slate-500">
                    已是最后一篇
                  </div>
                )}
              </nav>
            </div>
          </article>

          <aside className="hidden space-y-5 lg:sticky lg:top-24 lg:block">
            <div className="geek-panel p-4">
              <div className="flex items-center justify-between border-b border-slate-900/[0.08] pb-2 font-mono text-xs dark:border-slate-400/[0.12]">
                <span className="font-semibold text-[#11131a] dark:text-[#eceef4]">文章目录</span>
                <span className="tabular-nums text-[#5b5bd6] dark:text-[#a5b4fc]">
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
                        className={`group flex items-baseline gap-2 py-0.5 transition-all duration-200 ${
                          isCurrent
                            ? 'translate-x-0.5 font-semibold text-[#11131a] dark:text-white'
                            : 'text-slate-500 hover:text-[#11131a] dark:text-slate-400 dark:hover:text-[#eceef4]'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] ${
                            isCurrent
                              ? 'text-[#5b5bd6] dark:text-[#818cf8]'
                              : 'text-slate-400 group-hover:text-[#5b5bd6] dark:text-slate-500 dark:group-hover:text-[#818cf8]'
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
              <p className="border-b border-slate-900/[0.08] pb-2 font-mono text-xs font-semibold text-[#11131a] dark:border-slate-400/[0.12] dark:text-[#eceef4]">
                文章档案
              </p>
              <dl className="space-y-2 font-mono text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400 dark:text-slate-500">发布日期</dt>
                  <dd className="tabular-nums text-[#11131a] dark:text-[#eceef4]">
                    {state.article.publishedAt}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400 dark:text-slate-500">阅读时长</dt>
                  <dd className="tabular-nums text-[#11131a] dark:text-[#eceef4]">
                    {state.article.readingMinutes} 分钟
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400 dark:text-slate-500">章节数量</dt>
                  <dd className="tabular-nums text-[#11131a] dark:text-[#eceef4]">
                    {String(state.article.sections.length).padStart(2, '0')}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="geek-btn w-full border border-slate-900/10 bg-white py-1.5 font-mono text-xs font-medium text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-[#a5b4fc]"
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
