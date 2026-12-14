import { type GalleryCategory, type GalleryItem } from '@xiey/shared';
import { type ReactElement, type Ref, useEffect, useMemo, useState } from 'react';
import { type PencilTone, WashiTape } from '@/components/PencilDecor';
import { SectionHeader } from '@/features/home/SectionHeader';
import { resolveMediaUrl } from '@/lib/api';

interface GallerySectionProps {
  readonly subtitle: string;
  readonly items: readonly GalleryItem[];
  readonly sectionRef?: Ref<HTMLElement>;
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
const TAPE_TONES: readonly PencilTone[] = ['sky', 'pink', 'mint', 'amber'];

export function GallerySection({ subtitle, items, sectionRef }: GallerySectionProps): ReactElement {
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
    <section ref={sectionRef} id="gallery" className="scroll-mt-24 space-y-8">
      <SectionHeader
        index="02"
        jpTag="画廊 // GALLERY"
        title="画廊"
        subtitle={subtitle}
        count={visibleItems.length}
        tone="sky"
        stackOnDesktop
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
                    ? 'geek-btn border border-slate-900 bg-slate-900 px-3 py-1 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#070a0f]'
                    : 'geek-btn border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] hover:border-slate-800 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100'
                }
              >
                {CATEGORY_LABELS[key]}
              </button>
            ))}
          </>
        }
      />

      {visibleItems.length === 0 ? (
        <div className="geek-panel p-6">
          <p className="font-mono text-xs text-slate-400 dark:text-slate-500">EMPTY // GALLERY</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            画廊暂无作品，前往后台管理面板即可添加图片与拍摄手记。
          </p>
        </div>
      ) : (
        <div key={category} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-2">
          {visibleItems.map((item, idx) => {
            const tapeTone = TAPE_TONES[idx % TAPE_TONES.length] ?? 'sky';
            const tiltClass = idx % 2 === 0 ? '-rotate-2' : 'rotate-2';
            return (
              <figure
                key={item.id}
                style={{ animationDelay: `${String(idx * 65)}ms` }}
                className="geek-card animate-item-pop group relative pt-2"
              >
                <WashiTape
                  tone={tapeTone}
                  className={`absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 ${tiltClass}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                  }}
                  className="block w-full text-left"
                >
                  <div className="mx-3 mt-2 overflow-hidden border border-slate-200 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                      />
                      <span className="absolute bottom-2 left-2 border border-slate-300/90 bg-white/92 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 shadow-[2px_2px_0_0_rgba(148,163,184,0.35)] transition-transform duration-200 group-hover:-translate-y-0.5 dark:border-slate-600/90 dark:bg-[#111620]/90 dark:text-slate-200 dark:shadow-[2px_2px_0_0_rgba(0,0,0,0.6)]">
                        FIG.{String(idx + 1).padStart(2, '0')} · {CATEGORY_LABELS[item.category]}
                      </span>
                    </div>
                  </div>

                  <figcaption className="space-y-1.5 p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900 transition-colors group-hover:text-[#2a7bb3] dark:text-slate-100 dark:group-hover:text-[#7cc4f0]">
                        {item.title}
                      </h3>
                      <time
                        dateTime={item.takenAt}
                        className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500"
                      >
                        {item.takenAt}
                      </time>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.caption}
                    </p>
                    <div className="flex items-center justify-between pt-1.5 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                      <span>{item.location}</span>
                      <span className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-slate-900 dark:group-hover:text-slate-100">
                        VIEW ↗
                      </span>
                    </div>
                  </figcaption>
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
          aria-label={activeItem.title}
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs sm:p-8 dark:bg-black/75"
          onClick={() => {
            setActiveIndex(null);
          }}
        >
          <div
            className="animate-modal-sheet w-full max-w-4xl overflow-hidden border border-slate-400 bg-white shadow-[8px_8px_0_0_rgba(148,163,184,0.65)] dark:border-slate-700 dark:bg-[#131822] dark:shadow-[8px_8px_0_0_rgba(5,7,11,0.85)]"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-[#0f141d]">
              <div className="flex items-center gap-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {CATEGORY_LABELS[activeItem.category]}
                </span>
                <span>//</span>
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
                className="geek-btn border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e2e8f0] hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100"
              >
                ESC 关闭
              </button>
            </div>

            <div className="drafting-grid flex max-h-[65vh] items-center justify-center p-5">
              <img
                key={activeItem.id}
                src={resolveMediaUrl(activeItem.imageUrl)}
                alt={activeItem.title}
                className="animate-lightbox-swap max-h-[56vh] w-auto border border-slate-300 bg-white p-1.5 shadow-[5px_5px_0_0_#dce2ec] dark:border-slate-700 dark:bg-[#1a2230] dark:shadow-[5px_5px_0_0_#05070b]"
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#131822]">
              <div key={`${activeItem.id}-meta`} className="animate-lightbox-swap space-y-1">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {activeItem.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{activeItem.caption}</p>
                <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                  {activeItem.cameraNote}
                </p>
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
                  className="geek-btn border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 shadow-[2px_2px_0_0_#e2e8f0] hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100"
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
                  className="geek-btn border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 shadow-[2px_2px_0_0_#e2e8f0] hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100"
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
