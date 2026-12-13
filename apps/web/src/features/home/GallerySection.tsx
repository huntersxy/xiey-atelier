import { type GalleryCategory, type GalleryItem } from '@xiey/shared';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';

interface GallerySectionProps {
  readonly items: readonly GalleryItem[];
}

type FilterCategory = 'all' | GalleryCategory;

const CATEGORY_LABELS: Readonly<Record<FilterCategory, string>> = {
  all: '全部',
  landscape: '风光',
  street: '街拍',
  minimal: '极简',
  studio: '器物',
};

const CATEGORY_ORDER: readonly FilterCategory[] = [
  'all',
  'landscape',
  'street',
  'minimal',
  'studio',
];

export function GallerySection({ items }: GallerySectionProps): ReactElement {
  const [category, setCategory] = useState<FilterCategory>('all');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visibleItems = useMemo(() => {
    if (category === 'all') {
      return items;
    }
    return items.filter((item) => item.category === category);
  }, [items, category]);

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

  return (
    <section id="gallery" className="scroll-mt-24 space-y-8">
      <SectionHeader
        index="02"
        title="画廊"
        subtitle="城市光影、旅途切片与桌面静物。点击作品可开启灯箱浏览与 EXIF 参数查看。"
        count={visibleItems.length}
        actions={
          <>
            {CATEGORY_ORDER.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setCategory(key);
                  setActiveIndex(null);
                }}
                className={
                  category === key
                    ? 'rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-950 transition-colors'
                    : 'rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100'
                }
              >
                {CATEGORY_LABELS[key]}
              </button>
            ))}
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item, idx) => (
          <figure
            key={item.id}
            className="group overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-900/40 transition-colors hover:border-zinc-700"
          >
            <button
              type="button"
              onClick={() => {
                setActiveIndex(idx);
              }}
              className="block w-full text-left"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute right-3 top-3 rounded-full border border-zinc-700/80 bg-zinc-950/75 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300 backdrop-blur-xs">
                  {CATEGORY_LABELS[item.category]}
                </span>
              </div>

              <figcaption className="space-y-1.5 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-medium text-zinc-100 group-hover:text-amber-200">
                    {item.title}
                  </h3>
                  <time
                    dateTime={item.takenAt}
                    className="font-mono text-[11px] tabular-nums text-zinc-500"
                  >
                    {item.takenAt}
                  </time>
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">{item.caption}</p>
                <p className="pt-1 font-mono text-[11px] text-zinc-500">{item.location}</p>
              </figcaption>
            </button>
          </figure>
        ))}
      </div>

      {activeItem !== undefined ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs sm:p-8"
          onClick={() => {
            setActiveIndex(null);
          }}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-3.5">
              <div className="flex items-center gap-3 font-mono text-xs text-zinc-400">
                <span>{CATEGORY_LABELS[activeItem.category]}</span>
                <span>·</span>
                <span>{activeItem.location}</span>
                <span>·</span>
                <time dateTime={activeItem.takenAt} className="tabular-nums">
                  {activeItem.takenAt}
                </time>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                }}
                className="rounded-md border border-zinc-800 px-2.5 py-1 font-mono text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
              >
                ESC 关闭
              </button>
            </div>

            <div className="flex max-h-[65vh] items-center justify-center bg-zinc-900/60 p-4">
              <img
                src={activeItem.imageUrl}
                alt={activeItem.title}
                className="max-h-[58vh] w-auto rounded-lg object-contain"
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-zinc-800/80 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h3 className="text-lg font-medium text-zinc-100">{activeItem.title}</h3>
                <p className="text-sm text-zinc-400">{activeItem.caption}</p>
                <p className="font-mono text-xs text-zinc-500">{activeItem.cameraNote}</p>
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
                  className="rounded-md border border-zinc-800 px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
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
                  className="rounded-md border border-zinc-800 px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900"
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
