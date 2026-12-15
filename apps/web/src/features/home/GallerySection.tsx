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
const TAPE_TONES: readonly PencilTone[] = ['sky', 'pink', 'amber', 'mint'];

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
        jpTag="画廊 · GALLERY"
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
                    ? 'geek-btn whitespace-nowrap border border-[#06b6d4] bg-[#06b6d4] px-3 py-1 font-mono text-xs font-semibold text-white shadow-[2px_2px_0_0_rgba(124,77,255,0.4)] dark:border-[#38e8ff] dark:bg-[#0891b2] dark:text-white'
                    : 'geek-btn whitespace-nowrap border border-[#7c4dff]/25 bg-white/90 px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_rgba(124,77,255,0.12)] hover:border-[#06b6d4] hover:text-[#0e7490] dark:border-[#a78bfa]/25 dark:bg-[#14162c]/90 dark:text-slate-300 dark:hover:border-[#38e8ff] dark:hover:text-[#38e8ff]'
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
          <p className="font-mono text-xs text-[#0e7490] dark:text-[#38e8ff]">暂无作品</p>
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
                className="geek-card holo-sheen animate-item-pop group relative pt-2"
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
                  <div className="mx-3 mt-2 overflow-hidden border border-[#7c4dff]/20 bg-[#f5f3ff] dark:border-[#a78bfa]/25 dark:bg-[#0f1124]">
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#090a16]/75 via-[#090a16]/25 to-transparent"
                      />
                      <span className="absolute bottom-2 left-2.5 font-mono text-[11px] font-medium text-white/95">
                        {String(idx + 1).padStart(2, '0')} · {CATEGORY_LABELS[item.category]}
                      </span>
                    </div>
                  </div>

                  <figcaption className="space-y-1.5 p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#1a1830] transition-colors group-hover:text-[#0e7490] dark:text-[#f8f9ff] dark:group-hover:text-[#38e8ff]">
                        {item.title}
                      </h3>
                      <time
                        dateTime={item.takenAt}
                        className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400"
                      >
                        {item.takenAt}
                      </time>
                    </div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.caption}
                    </p>
                    <div className="flex items-center justify-between pt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{item.location}</span>
                      <span className="font-semibold text-[#7c4dff] transition-transform duration-200 group-hover:translate-x-1 dark:text-[#38e8ff]">
                        放大 ↗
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
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#090a16]/60 p-4 backdrop-blur-sm sm:p-8 dark:bg-[#050610]/85"
          onClick={() => {
            setActiveIndex(null);
          }}
        >
          <div
            className="animate-modal-sheet w-full max-w-4xl overflow-hidden border border-[#7c4dff]/50 bg-white shadow-[10px_10px_0_0_rgba(124,77,255,0.38)] dark:border-[#38e8ff]/50 dark:bg-[#12142a] dark:shadow-[10px_10px_0_0_rgba(56,232,255,0.28)]"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-center justify-between border-b border-[#7c4dff]/20 bg-[#f7f5ff] px-5 py-3 dark:border-[#a78bfa]/20 dark:bg-[#0e1022]">
              <div className="flex items-center gap-2.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-[#5b21b6] dark:text-[#38e8ff]">
                  {CATEGORY_LABELS[activeItem.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeItem.location}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={activeItem.takenAt} className="tabular-nums">
                  {activeItem.takenAt}
                </time>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveIndex(null);
                }}
                className="geek-btn border border-[#7c4dff]/35 bg-white px-2.5 py-1 font-mono text-xs text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] hover:border-[#ec4899] hover:text-[#be185d] dark:border-[#38e8ff]/40 dark:bg-[#191c38] dark:text-[#38e8ff]"
              >
                ESC 关闭
              </button>
            </div>

            <div className="drafting-grid flex max-h-[65vh] items-center justify-center p-5">
              <img
                key={activeItem.id}
                src={resolveMediaUrl(activeItem.imageUrl)}
                alt={activeItem.title}
                referrerPolicy="no-referrer"
                className="animate-lightbox-swap max-h-[56vh] w-auto border border-[#7c4dff]/35 bg-white p-1.5 shadow-[6px_6px_0_0_rgba(124,77,255,0.25)] dark:border-[#38e8ff]/40 dark:bg-[#191c38] dark:shadow-[6px_6px_0_0_rgba(56,232,255,0.2)]"
              />
            </div>

            <div className="flex flex-col gap-4 border-t border-[#7c4dff]/20 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#a78bfa]/20 dark:bg-[#12142a]">
              <div key={`${activeItem.id}-meta`} className="animate-lightbox-swap space-y-1">
                <h3 className="font-display text-lg font-bold text-[#1a1830] dark:text-[#f8f9ff]">
                  {activeItem.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{activeItem.caption}</p>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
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
                  className="geek-btn border border-[#7c4dff]/35 bg-white px-3 py-1.5 font-mono text-xs text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] hover:border-[#7c4dff] dark:border-[#38e8ff]/40 dark:bg-[#191c38] dark:text-[#38e8ff]"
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
                  className="geek-btn border border-[#7c4dff]/35 bg-white px-3 py-1.5 font-mono text-xs text-[#5b21b6] shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] hover:border-[#7c4dff] dark:border-[#38e8ff]/40 dark:bg-[#191c38] dark:text-[#38e8ff]"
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
