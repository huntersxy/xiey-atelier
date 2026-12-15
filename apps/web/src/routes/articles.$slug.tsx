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
      <div className="h-9 border-b border-[#7c4dff]/20 pb-4 dark:border-[#a78bfa]/20" />
      <div className="geek-panel space-y-5 p-8">
        <div className="h-5 w-40 animate-pulse bg-[#ede9fe] dark:bg-[#1e1f3a]" />
        <div className="h-9 w-3/4 animate-pulse bg-[#ede9fe] dark:bg-[#1e1f3a]" />
        <div className="h-4 w-full animate-pulse bg-[#ede9fe] dark:bg-[#1e1f3a]" />
        <div className="h-4 w-5/6 animate-pulse bg-[#ede9fe] dark:bg-[#1e1f3a]" />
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
          className="h-full origin-left bg-gradient-to-r from-[#7c4dff] via-[#22d3ee] to-[#ec4899] transition-transform duration-100 ease-out"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#7c4dff]/20 pb-4 dark:border-[#a78bfa]/20">
        <Link
          to="/"
          hash="articles"
          className="geek-btn group inline-flex items-center gap-2 whitespace-nowrap border border-[#7c4dff]/35 bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] hover:border-[#7c4dff] hover:text-[#ec4899] dark:border-[#38e8ff]/40 dark:bg-[#14162c] dark:text-[#38e8ff] dark:hover:border-[#f472b6] dark:hover:text-[#f472b6]"
        >
          <span className="transition-transform duration-200 group-hover:-translate-x-1">←</span>
          <span>返回首页文章区</span>
        </Link>

        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          /articles/{slug}
        </span>
      </div>

      {state.status === 'not_found' ? (
        <section className="geek-panel hud-corners relative max-w-xl space-y-4 p-8">
          <CornerMarks />
          <p className="font-mono text-xs tracking-widest text-[#be185d] dark:text-[#f472b6]">
            404 · 未找到文章
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1a1830] dark:text-[#f8f9ff]">
            未找到这篇文章
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            链接{' '}
            <code className="border border-[#7c4dff]/25 bg-[#f5f3ff] px-1.5 py-0.5 text-[#5b21b6] dark:border-[#a78bfa]/30 dark:bg-[#191c38] dark:text-[#c4b5fd]">
              {slug}
            </code>{' '}
            对应的文章不存在或已迁移。
          </p>
          <Link
            to="/"
            hash="articles"
            className="geek-btn inline-flex border border-[#7c4dff] bg-[#7c4dff] px-4 py-2 font-mono text-xs font-semibold text-white shadow-[3px_3px_0_0_rgba(6,182,212,0.4)] hover:bg-[#6d28d9]"
          >
            回到文章列表
          </Link>
        </section>
      ) : null}

      {state.status === 'error' ? (
        <section className="geek-panel hud-corners relative max-w-xl space-y-3 p-8">
          <CornerMarks />
          <p className="font-mono text-xs tracking-widest text-[#be185d] dark:text-[#f472b6]">
            加载失败
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1a1830] dark:text-[#f8f9ff]">
            文章加载失败
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{state.message}</p>
        </section>
      ) : null}

      {state.status === 'ready' ? (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_236px]">
          <article className="geek-panel hud-corners group relative p-6 sm:p-10">
            <CornerMarks />
            <WashiTape tone="pink" className="absolute -top-2.5 left-8 -rotate-2" />
            <PencilSparkle tone="sky" className="absolute right-5 top-5 hidden sm:block" />

            <header className="space-y-4 border-b border-[#7c4dff]/20 pb-7 dark:border-[#a78bfa]/20">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-[#5b21b6] dark:text-[#38e8ff]">
                  {state.article.category}
                </span>
                {state.article.featured ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#be185d] dark:text-[#f472b6]">✦ 精选</span>
                  </>
                ) : null}
                <span aria-hidden="true">·</span>
                <time dateTime={state.article.publishedAt} className="tabular-nums">
                  {state.article.publishedAt}
                </time>
                <span aria-hidden="true">·</span>
                <span>约 {state.article.readingMinutes} 分钟阅读</span>
              </div>

              <h1 className="font-display text-balance text-2xl font-extrabold leading-snug tracking-tight text-[#1a1830] sm:text-4xl sm:leading-tight dark:text-[#f8f9ff]">
                {state.article.title}
              </h1>
              <PencilUnderline tone="pink" className="w-44" />

              <p className="border border-[#7c4dff]/20 bg-[#f7f5ff]/85 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:border-[#a78bfa]/25 dark:bg-[#171932]/85 dark:text-slate-300">
                {state.article.excerpt}
              </p>

              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {state.article.tags.join(' · ')}
              </p>
            </header>

            <div className="space-y-10 pt-8">
              {state.article.sections.map((section, idx) => (
                <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                  <h2 className="font-display flex items-baseline gap-2.5 text-lg font-bold tracking-tight text-[#1a1830] sm:text-xl dark:text-[#f8f9ff]">
                    <span className="font-mono text-xs font-bold text-[#ec4899] dark:text-[#f472b6]">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{section.heading}</span>
                  </h2>
                  <div className="space-y-4 text-[15px] leading-8 text-slate-700 sm:text-base sm:leading-8 dark:text-slate-200">
                    {section.paragraphs.map((paragraph, pIdx) => (
                      <MarkdownBlock key={`${section.id}-${String(pIdx)}`} content={paragraph} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-12 space-y-6">
              <PencilDivider code="END OF ARTICLE · PUNKLORDE ARCHIVE" />

              <nav aria-label="上下篇文章导航" className="grid gap-4 sm:grid-cols-2">
                {state.article.prev !== null ? (
                  <Link
                    to="/articles/$slug"
                    params={{ slug: state.article.prev.slug }}
                    className="geek-card holo-sheen group/nav block p-4"
                  >
                    <span className="inline-block font-mono text-[11px] font-semibold text-[#7c4dff] transition-transform duration-200 group-hover/nav:-translate-x-1 dark:text-[#38e8ff]">
                      ← 上一篇
                    </span>
                    <p className="font-display mt-1.5 text-sm font-bold text-[#1a1830] group-hover/nav:text-[#be185d] dark:text-[#f8f9ff] dark:group-hover/nav:text-[#f472b6]">
                      {state.article.prev.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {state.article.prev.publishedAt}
                    </p>
                  </Link>
                ) : (
                  <div className="border border-dashed border-[#7c4dff]/25 bg-white/50 p-4 font-mono text-xs text-slate-500 dark:border-[#a78bfa]/20 dark:bg-[#14162c]/50 dark:text-slate-400">
                    已是最新一篇
                  </div>
                )}

                {state.article.next !== null ? (
                  <Link
                    to="/articles/$slug"
                    params={{ slug: state.article.next.slug }}
                    className="geek-card holo-sheen group/nav block p-4 sm:text-right"
                  >
                    <span className="inline-block font-mono text-[11px] font-semibold text-[#7c4dff] transition-transform duration-200 group-hover/nav:translate-x-1 dark:text-[#38e8ff]">
                      下一篇 →
                    </span>
                    <p className="font-display mt-1.5 text-sm font-bold text-[#1a1830] group-hover/nav:text-[#be185d] dark:text-[#f8f9ff] dark:group-hover/nav:text-[#f472b6]">
                      {state.article.next.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {state.article.next.publishedAt}
                    </p>
                  </Link>
                ) : (
                  <div className="border border-dashed border-[#7c4dff]/25 bg-white/50 p-4 font-mono text-xs text-slate-500 sm:text-right dark:border-[#a78bfa]/20 dark:bg-[#14162c]/50 dark:text-slate-400">
                    已是最后一篇
                  </div>
                )}
              </nav>
            </div>
          </article>

          <aside className="hidden space-y-5 lg:sticky lg:top-24 lg:block">
            <div className="geek-panel p-4">
              <div className="flex items-center justify-between border-b border-[#7c4dff]/20 pb-2 font-mono text-xs dark:border-[#a78bfa]/20">
                <span className="font-semibold text-[#5b21b6] dark:text-[#c4b5fd]">文章目录</span>
                <span className="tabular-nums text-[#0e7490] dark:text-[#38e8ff]">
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
                            ? 'translate-x-1 font-semibold text-[#5b21b6] dark:text-[#38e8ff]'
                            : 'text-slate-600 hover:translate-x-0.5 hover:text-[#1a1830] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] ${
                            isCurrent
                              ? 'text-[#ec4899] dark:text-[#f472b6]'
                              : 'text-slate-400 group-hover:text-[#7c4dff] dark:text-slate-500 dark:group-hover:text-[#38e8ff]'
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
              <p className="border-b border-[#7c4dff]/20 pb-2 font-mono text-xs font-semibold text-[#5b21b6] dark:border-[#a78bfa]/20 dark:text-[#c4b5fd]">
                文章档案
              </p>
              <dl className="space-y-2 font-mono text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">发布日期</dt>
                  <dd className="tabular-nums text-[#1a1830] dark:text-[#eef0ff]">
                    {state.article.publishedAt}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">阅读时长</dt>
                  <dd className="tabular-nums text-[#1a1830] dark:text-[#eef0ff]">
                    {state.article.readingMinutes} 分钟
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">章节数量</dt>
                  <dd className="tabular-nums text-[#1a1830] dark:text-[#eef0ff]">
                    {String(state.article.sections.length).padStart(2, '0')}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="geek-btn w-full border border-[#7c4dff]/35 bg-white py-1.5 font-mono text-xs font-semibold text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] hover:border-[#7c4dff] hover:bg-[#7c4dff] hover:text-white dark:border-[#38e8ff]/40 dark:bg-[#191c38] dark:text-[#38e8ff] dark:hover:bg-[#38e8ff] dark:hover:text-[#090a16]"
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
