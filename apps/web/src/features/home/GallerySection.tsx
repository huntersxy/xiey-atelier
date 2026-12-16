import { type GalleryAspect, type GalleryCategory, type GalleryItem } from '@xiey/shared';
import { type ReactElement, type Ref, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SectionHeader } from '@/features/home/SectionHeader';
import { resolveMediaUrl } from '@/lib/api';
import {
  formatGalleryFallbackTitle,
  GALLERY_CATEGORY_LABELS,
  GALLERY_CATEGORY_ORDER,
} from '@/lib/galleryCategories';

interface GallerySectionProps {
  readonly subtitle: string;
  readonly items: readonly GalleryItem[];
  readonly sectionRef?: Ref<HTMLElement>;
}

type FilterCategory = 'all' | GalleryCategory;

const PAGE_SIZE = 12;

const ASPECT_CONTAINER_CLASS: Record<GalleryAspect, string> = {
  landscape: 'aspect-[4/3]',
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
};

function getFilterLabel(key: FilterCategory): string {
  return key === 'all' ? '全部' : GALLERY_CATEGORY_LABELS[key];
}

export function GallerySection({ subtitle, items, sectionRef }: GallerySectionProps): ReactElement {
  const [category, setCategory] = useState<FilterCategory>('all');
  const [hasFiltered, setHasFiltered] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(() => new Set());
  const touchStartXRef = useRef<number | null>(null);

  const availableCategories = useMemo<readonly FilterCategory[]>(() => {
    const present = new Set(items.map((item) => item.category));
    const ordered = GALLERY_CATEGORY_ORDER.filter((cat) => present.has(cat));
    return ordered.length > 1 ? ['all', ...ordered] : [];
  }, [items]);

  const effectiveCategory: FilterCategory =
    category !== 'all' && !availableCategories.includes(category) ? 'all' : category;

  const visibleItems = useMemo(() => {
    if (effectiveCategory === 'all') {
      return items;
    }
    return items.filter((item) => item.category === effectiveCategory);
  }, [items, effectiveCategory]);

  const renderedItems = useMemo(
    () => visibleItems.slice(0, visibleLimit),
    [visibleItems, visibleLimit],
  );

  const remainingCount = Math.max(0, visibleItems.length - renderedItems.length);

  const safeActiveIndex =
    activeIndex !== null && activeIndex >= 0 && activeIndex < visibleItems.length
      ? activeIndex
      : null;

  const activeItem = safeActiveIndex === null ? undefined : visibleItems[safeActiveIndex];
  const canNavigate = visibleItems.length > 1;

  const stepActive = (delta: 1 | -1): void => {
    setActiveIndex((prev) => {
      if (prev === null || visibleItems.length <= 1) {
        return prev;
      }
      return (prev + delta + visibleItems.length) % visibleItems.length;
    });
  };

  useEffect(() => {
    if (safeActiveIndex === null) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
      } else if (event.key === 'ArrowRight' && visibleItems.length > 1) {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % visibleItems.length));
      } else if (event.key === 'ArrowLeft' && visibleItems.length > 1) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + visibleItems.length) % visibleItems.length,
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [safeActiveIndex, visibleItems.length]);

  const markImageFailed = (id: string): void => {
    setFailedIds((prev) => {
      if (prev.has(id)) {
        return prev;
      }
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const activeMetaParts =
    activeItem !== undefined
      ? [
          GALLERY_CATEGORY_LABELS[activeItem.category],
          activeItem.location.trim(),
          activeItem.takenAt,
        ].filter((part) => part !== '')
      : [];

  const lightbox =
    activeItem !== undefined && safeActiveIndex !== null ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={formatGalleryFallbackTitle(activeItem)}
        className="animate-modal-backdrop fixed inset-0 z-[80] flex h-[100dvh] w-screen items-center justify-center overflow-hidden bg-[#0a0c12]/72 p-3 backdrop-blur-md sm:p-6 dark:bg-[#05060a]/88"
        onClick={() => {
          setActiveIndex(null);
        }}
      >
        <div
          className="animate-modal-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-900/12 bg-white shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] sm:max-h-[calc(100dvh-3rem)] dark:border-slate-400/18 dark:bg-[#111420] dark:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.9)]"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {/* Top bar */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-900/[0.08] bg-slate-50/85 px-4 py-2.5 sm:px-5 sm:py-3 dark:border-slate-400/[0.12] dark:bg-[#0d1019]">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold tabular-nums text-[#5b5bd6] dark:text-[#a5b4fc]">
                {String(safeActiveIndex + 1).padStart(2, '0')} /{' '}
                {String(visibleItems.length).padStart(2, '0')}
              </span>
              {activeMetaParts.map((part, partIdx) => (
                <span key={`${part}-${String(partIdx)}`} className="flex items-center gap-2">
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="truncate tabular-nums">{part}</span>
                </span>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={resolveMediaUrl(activeItem.imageUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="geek-btn whitespace-nowrap border border-slate-900/10 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
              >
                原图 ↗
              </a>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                }}
                aria-label="关闭大图预览"
                className="geek-btn whitespace-nowrap border border-slate-900/10 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
              >
                ESC 关闭
              </button>
            </div>
          </div>

          {/* Responsive viewport-locked image stage */}
          <div
            className="drafting-grid relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-5"
            onTouchStart={(event) => {
              touchStartXRef.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const startX = touchStartXRef.current;
              touchStartXRef.current = null;
              const endX = event.changedTouches[0]?.clientX;
              if (!canNavigate || startX === null || endX === undefined) {
                return;
              }
              const deltaX = startX - endX;
              if (deltaX > 48) {
                stepActive(1);
              } else if (deltaX < -48) {
                stepActive(-1);
              }
            }}
          >
            {canNavigate ? (
              <button
                type="button"
                aria-label="上一张"
                onClick={() => {
                  stepActive(-1);
                }}
                className="absolute left-3 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-slate-900/12 bg-white/85 font-mono text-sm text-slate-700 shadow-sm backdrop-blur-md transition-all hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] sm:flex dark:border-slate-400/20 dark:bg-[#141726]/85 dark:text-slate-200 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
              >
                ←
              </button>
            ) : null}

            {failedIds.has(activeItem.id) ? (
              <div className="flex h-48 w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl border border-slate-900/10 bg-slate-100/80 p-6 text-center dark:border-slate-400/15 dark:bg-[#141726]/80">
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">图片加载失败</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {formatGalleryFallbackTitle(activeItem)}
                </p>
              </div>
            ) : (
              <img
                key={activeItem.id}
                src={resolveMediaUrl(activeItem.imageUrl)}
                alt={formatGalleryFallbackTitle(activeItem)}
                referrerPolicy="no-referrer"
                onError={() => {
                  markImageFailed(activeItem.id);
                }}
                className="animate-lightbox-swap max-h-[calc(100dvh-13rem)] max-w-full rounded-xl border border-slate-900/10 bg-white object-contain p-1 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.3)] sm:max-h-[calc(100dvh-15rem)] dark:border-slate-400/16 dark:bg-[#171b2b] dark:shadow-[0_22px_54px_-16px_rgba(0,0,0,0.8)]"
              />
            )}

            {canNavigate ? (
              <button
                type="button"
                aria-label="下一张"
                onClick={() => {
                  stepActive(1);
                }}
                className="absolute right-3 z-10 hidden h-10 w-10 items-center justify-center rounded-full border border-slate-900/12 bg-white/85 font-mono text-sm text-slate-700 shadow-sm backdrop-blur-md transition-all hover:border-[#5b5bd6]/45 hover:text-[#5b5bd6] sm:flex dark:border-slate-400/20 dark:bg-[#141726]/85 dark:text-slate-200 dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
              >
                →
              </button>
            ) : null}
          </div>

          {/* Bottom info + navigation */}
          <div className="flex shrink-0 flex-col gap-3 border-t border-slate-900/[0.08] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4 dark:border-slate-400/[0.12] dark:bg-[#111420]">
            <div
              key={`${activeItem.id}-meta`}
              className="animate-lightbox-swap min-w-0 flex-1 space-y-1"
            >
              {activeItem.title.trim() !== '' ? (
                <h3 className="font-display truncate text-base font-semibold text-[#11131a] sm:text-lg dark:text-[#f4f6fb]">
                  {activeItem.title}
                </h3>
              ) : null}
              {activeItem.caption.trim() !== '' ? (
                <p className="line-clamp-2 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
                  {activeItem.caption}
                </p>
              ) : null}
              {activeItem.cameraNote.trim() !== '' ? (
                <p className="truncate font-mono text-xs text-slate-400 dark:text-slate-500">
                  {activeItem.cameraNote}
                </p>
              ) : null}
              {activeItem.title.trim() === '' &&
              activeItem.caption.trim() === '' &&
              activeItem.cameraNote.trim() === '' ? (
                <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                  {GALLERY_CATEGORY_LABELS[activeItem.category]} · {activeItem.takenAt}
                </p>
              ) : null}
            </div>

            {canNavigate ? (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stepActive(-1);
                  }}
                  className="geek-btn whitespace-nowrap border border-slate-900/10 bg-white px-3 py-1.5 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
                >
                  ← 上一张
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stepActive(1);
                  }}
                  className="geek-btn whitespace-nowrap border border-slate-900/10 bg-white px-3 py-1.5 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
                >
                  下一张 →
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    ) : null;

  return (
    <section ref={sectionRef} id="gallery" className="scroll-mt-24 space-y-8">
      <SectionHeader
        index="02"
        jpTag="画廊 · GALLERY"
        title="画廊"
        subtitle={subtitle}
        count={visibleItems.length}
        tone="sky"
        stackOnDesktop
        actions={
          availableCategories.length > 0 ? (
            <>
              {availableCategories.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setHasFiltered(true);
                    setCategory(key);
                    setVisibleLimit(PAGE_SIZE);
                    setActiveIndex(null);
                  }}
                  className={
                    effectiveCategory === key
                      ? 'geek-btn whitespace-nowrap border border-[#11131a] bg-[#11131a] px-3 py-1 font-mono text-xs font-medium text-white dark:border-slate-200/20 dark:bg-[#eceef4] dark:text-[#0a0c12]'
                      : 'geek-btn whitespace-nowrap border border-slate-900/10 bg-white/80 px-3 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#141724]/80 dark:text-slate-400 dark:hover:border-[#818cf8]/45 dark:hover:text-[#eceef4]'
                  }
                >
                  {getFilterLabel(key)}
                </button>
              ))}
            </>
          ) : undefined
        }
      />

      {visibleItems.length === 0 ? (
        <div className="geek-panel p-6">
          <p className="font-mono text-xs text-[#5b5bd6] dark:text-[#818cf8]">暂无作品</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            画廊暂无作品，前往后台管理面板即可直接上传图片。
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div
            key={effectiveCategory}
            className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-2"
          >
            {renderedItems.map((item, idx) => {
              const titleText = item.title.trim();
              const captionText = item.caption.trim();
              const locationText = item.location.trim();
              const hasRichText = titleText !== '' || captionText !== '';
              const isBroken = failedIds.has(item.id);
              const aspectClass = ASPECT_CONTAINER_CLASS[item.aspect];
              const objectAlignClass = item.aspect === 'portrait' ? 'object-top' : 'object-center';

              return (
                <figure
                  key={item.id}
                  style={
                    hasFiltered && idx < 8 ? { animationDelay: `${String(idx * 35)}ms` } : undefined
                  }
                  className={`${
                    hasFiltered && idx < 8 ? 'animate-item-pop ' : ''
                  }geek-card holo-sheen group relative mb-5 inline-block w-full break-inside-avoid overflow-hidden`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveIndex(idx);
                    }}
                    className="block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5b5bd6]"
                  >
                    <div className="p-2.5 pb-0">
                      <div
                        className={`relative ${aspectClass} overflow-hidden rounded-lg border border-slate-900/[0.06] bg-slate-100 dark:border-slate-400/12 dark:bg-[#0f121d]`}
                      >
                        {isBroken ? (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-100 px-4 text-center dark:bg-[#131726]">
                            <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                              图片暂不可用
                            </span>
                            <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {formatGalleryFallbackTitle(item)}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={resolveMediaUrl(item.imageUrl)}
                            alt={formatGalleryFallbackTitle(item)}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => {
                              markImageFailed(item.id);
                            }}
                            className={`h-full w-full object-cover ${objectAlignClass} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]`}
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0a0c12]/70 via-[#0a0c12]/20 to-transparent"
                        />
                        <span className="absolute bottom-2 left-2.5 font-mono text-[11px] font-medium text-white/90">
                          {String(idx + 1).padStart(2, '0')} ·{' '}
                          {GALLERY_CATEGORY_LABELS[item.category]}
                        </span>
                      </div>
                    </div>

                    {hasRichText ? (
                      <figcaption className="space-y-1.5 p-4">
                        {titleText !== '' ? (
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display min-w-0 truncate text-base font-semibold text-[#11131a] transition-colors group-hover:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover:text-[#a5b4fc]">
                              {titleText}
                            </h3>
                            <time
                              dateTime={item.takenAt}
                              className="shrink-0 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500"
                            >
                              {item.takenAt}
                            </time>
                          </div>
                        ) : null}
                        {captionText !== '' ? (
                          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {captionText}
                          </p>
                        ) : null}
                        <div className="flex items-center justify-between gap-2 pt-1.5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                          <span className="truncate">
                            {locationText !== ''
                              ? locationText
                              : titleText === ''
                                ? item.takenAt
                                : GALLERY_CATEGORY_LABELS[item.category]}
                          </span>
                          <span className="shrink-0 font-medium text-slate-500 transition-colors group-hover:text-[#5b5bd6] dark:text-slate-400 dark:group-hover:text-[#a5b4fc]">
                            查看 ↗
                          </span>
                        </div>
                      </figcaption>
                    ) : (
                      <figcaption className="flex items-center justify-between gap-2 px-3.5 py-2.5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        <span className="truncate tabular-nums">
                          {locationText !== '' ? `${locationText} · ${item.takenAt}` : item.takenAt}
                        </span>
                        <span className="shrink-0 font-medium text-slate-500 transition-colors group-hover:text-[#5b5bd6] dark:text-slate-400 dark:group-hover:text-[#a5b4fc]">
                          查看 ↗
                        </span>
                      </figcaption>
                    )}
                  </button>
                </figure>
              );
            })}
          </div>

          {remainingCount > 0 || visibleLimit > PAGE_SIZE ? (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {remainingCount > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setVisibleLimit((prev) => prev + PAGE_SIZE);
                    }}
                    className="geek-btn whitespace-nowrap border border-slate-900/12 bg-white/85 px-4 py-2 font-mono text-xs font-medium text-[#11131a] hover:border-[#5b5bd6]/50 hover:text-[#5b5bd6] dark:border-slate-400/18 dark:bg-[#141724]/85 dark:text-[#eceef4] dark:hover:border-[#818cf8]/50 dark:hover:text-[#a5b4fc]"
                  >
                    加载更多（剩余 {String(remainingCount)} 项）
                  </button>
                  {remainingCount > PAGE_SIZE ? (
                    <button
                      type="button"
                      onClick={() => {
                        setVisibleLimit(visibleItems.length);
                      }}
                      className="geek-btn whitespace-nowrap border border-slate-900/10 bg-transparent px-3.5 py-2 font-mono text-xs text-slate-500 hover:border-slate-900/25 hover:text-[#11131a] dark:border-slate-400/14 dark:text-slate-400 dark:hover:border-slate-400/30 dark:hover:text-white"
                    >
                      展开全部
                    </button>
                  ) : null}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className="geek-btn whitespace-nowrap border border-slate-900/10 bg-transparent px-3.5 py-2 font-mono text-xs text-slate-500 hover:border-slate-900/25 hover:text-[#11131a] dark:border-slate-400/14 dark:text-slate-400 dark:hover:border-slate-400/30 dark:hover:text-white"
                >
                  收起部分画廊
                </button>
              )}
            </div>
          ) : null}
        </div>
      )}

      {lightbox !== null && typeof document !== 'undefined'
        ? createPortal(lightbox, document.body)
        : null}
    </section>
  );
}
