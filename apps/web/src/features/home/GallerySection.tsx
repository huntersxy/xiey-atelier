import { type GalleryCategory, type GalleryItem } from '@xiey/shared';
import { type ReactElement, type Ref, useEffect, useMemo, useState } from 'react';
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

function getFilterLabel(key: FilterCategory): string {
  return key === 'all' ? '全部' : GALLERY_CATEGORY_LABELS[key];
}

export function GallerySection({ subtitle, items, sectionRef }: GallerySectionProps): ReactElement {
  const [category, setCategory] = useState<FilterCategory>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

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

  const activeItem = activeIndex === null ? undefined : visibleItems[activeIndex];

  useEffect(() => {
    if (activeIndex === null) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setActiveIndex(null);
      } else if (event.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null || visibleItems.length === 0 ? null : (prev + 1) % visibleItems.length,
        );
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null || visibleItems.length === 0
            ? null
            : (prev - 1 + visibleItems.length) % visibleItems.length,
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, visibleItems.length]);

  const activeMetaParts =
    activeItem !== undefined
      ? [
          GALLERY_CATEGORY_LABELS[activeItem.category],
          activeItem.location.trim(),
          activeItem.takenAt,
        ].filter((part) => part !== '')
      : [];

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
                    setCategory(key);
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
        <div
          key={effectiveCategory}
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2"
        >
          {visibleItems.map((item, idx) => {
            const titleText = item.title.trim();
            const captionText = item.caption.trim();
            const locationText = item.location.trim();
            const hasRichText = titleText !== '' || captionText !== '';
            return (
              <figure
                key={item.id}
                style={{ animationDelay: `${String(idx * 55)}ms` }}
                className="geek-card holo-sheen animate-item-pop group relative overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                  }}
                  className="block w-full text-left"
                >
                  <div className="p-2.5 pb-0">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-slate-900/[0.06] bg-slate-100 dark:border-slate-400/12 dark:bg-[#0f121d]">
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={formatGalleryFallbackTitle(item)}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      />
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
                          <h3 className="font-display text-base font-semibold text-[#11131a] transition-colors group-hover:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover:text-[#a5b4fc]">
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
                      <div className="flex items-center justify-between pt-1.5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        <span>
                          {locationText !== ''
                            ? locationText
                            : titleText === ''
                              ? item.takenAt
                              : GALLERY_CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="font-medium text-slate-500 transition-colors group-hover:text-[#5b5bd6] dark:text-slate-400 dark:group-hover:text-[#a5b4fc]">
                          查看 ↗
                        </span>
                      </div>
                    </figcaption>
                  ) : (
                    <figcaption className="flex items-center justify-between px-3.5 py-2.5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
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
      )}

      {activeItem !== undefined ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={formatGalleryFallbackTitle(activeItem)}
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#0a0c12]/65 p-4 backdrop-blur-md sm:p-8 dark:bg-[#05060a]/85"
          onClick={() => {
            setActiveIndex(null);
          }}
        >
          <div
            className="animate-modal-sheet w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-900/12 bg-white shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] dark:border-slate-400/18 dark:bg-[#111420] dark:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.9)]"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-900/[0.08] bg-slate-50/80 px-5 py-3 dark:border-slate-400/[0.12] dark:bg-[#0d1019]">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                {activeMetaParts.map((part, partIdx) => (
                  <span key={`${part}-${String(partIdx)}`} className="flex items-center gap-2">
                    {partIdx > 0 ? <span aria-hidden="true">/</span> : null}
                    <span
                      className={
                        partIdx === 0
                          ? 'font-semibold text-[#5b5bd6] dark:text-[#a5b4fc]'
                          : 'tabular-nums'
                      }
                    >
                      {part}
                    </span>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                }}
                className="geek-btn border border-slate-900/10 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
              >
                ESC 关闭
              </button>
            </div>

            <div className="drafting-grid flex max-h-[65vh] items-center justify-center p-5">
              <img
                key={activeItem.id}
                src={resolveMediaUrl(activeItem.imageUrl)}
                alt={formatGalleryFallbackTitle(activeItem)}
                referrerPolicy="no-referrer"
                className="animate-lightbox-swap max-h-[56vh] w-auto rounded-xl border border-slate-900/10 bg-white p-1.5 shadow-[0_18px_44px_-18px_rgba(15,23,42,0.3)] dark:border-slate-400/16 dark:bg-[#171b2b] dark:shadow-[0_22px_54px_-16px_rgba(0,0,0,0.8)]"
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-slate-900/[0.08] bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-400/[0.12] dark:bg-[#111420]">
              <div key={`${activeItem.id}-meta`} className="animate-lightbox-swap space-y-1">
                {activeItem.title.trim() !== '' ? (
                  <h3 className="font-display text-lg font-semibold text-[#11131a] dark:text-[#f4f6fb]">
                    {activeItem.title}
                  </h3>
                ) : null}
                {activeItem.caption.trim() !== '' ? (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{activeItem.caption}</p>
                ) : null}
                {activeItem.cameraNote.trim() !== '' ? (
                  <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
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

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex((prev) =>
                      prev === null || visibleItems.length === 0
                        ? null
                        : (prev - 1 + visibleItems.length) % visibleItems.length,
                    );
                  }}
                  className="geek-btn border border-slate-900/10 bg-white px-3 py-1.5 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
                >
                  ← 上一张
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex((prev) =>
                      prev === null || visibleItems.length === 0
                        ? null
                        : (prev + 1) % visibleItems.length,
                    );
                  }}
                  className="geek-btn border border-slate-900/10 bg-white px-3 py-1.5 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-slate-300 dark:hover:border-[#818cf8]/45 dark:hover:text-white"
                >
                  下一张 →
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
