import { type ReactElement, useEffect, useRef, useState } from 'react';

interface HeroCoverStageProps {
  readonly src: string;
  readonly alt: string;
  readonly headerNote: string;
  readonly location: string;
  readonly offsetY: number;
  readonly maxCoverHeight: number | null;
}

export function HeroCoverStage({
  src,
  alt,
  headerNote,
  location,
  offsetY,
  maxCoverHeight,
}: HeroCoverStageProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageAspect, setImageAspect] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);

  useEffect(() => {
    setImageAspect(null);
    const img = imgRef.current;
    if (img !== null && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImageAspect(img.naturalWidth / img.naturalHeight);
    }
  }, [src]);

  useEffect(() => {
    const node = containerRef.current;
    if (node === null) {
      return;
    }

    const measure = (): void => {
      const width = Math.round(node.getBoundingClientRect().width);
      if (width > 0) {
        setContainerWidth((prev) => (prev === width ? prev : width));
      }
    };

    measure();

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(node);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const clampedOffsetY = Math.min(100, Math.max(0, Math.round(offsetY)));

  let resolvedHeight: number | null = null;
  if (imageAspect !== null && containerWidth !== null) {
    const naturalHeight = Math.round(containerWidth / imageAspect);
    resolvedHeight =
      maxCoverHeight !== null ? Math.min(naturalHeight, maxCoverHeight) : naturalHeight;
  } else if (maxCoverHeight !== null) {
    resolvedHeight = maxCoverHeight;
  }

  return (
    <div
      id="hero-cover"
      ref={containerRef}
      style={resolvedHeight !== null ? { height: `${String(resolvedHeight)}px` } : undefined}
      className={`relative w-full overflow-hidden bg-[#0e121e] ${
        resolvedHeight === null ? 'h-[calc(100svh-190px)] min-h-[240px]' : ''
      }`}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        style={{ objectPosition: `50% ${String(clampedOffsetY)}%` }}
        onLoad={(event) => {
          const target = event.currentTarget;
          if (target.naturalWidth > 0 && target.naturalHeight > 0) {
            setImageAspect(target.naturalWidth / target.naturalHeight);
          }
        }}
        className="block h-full w-full object-cover"
      />

      {/* Soft top legibility veil behind floating navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-slate-950/32 via-slate-950/10 to-transparent sm:h-24 dark:from-[#0a0c12]/48"
      />

      {/* Soft atmospheric bottom transition into page canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#f7f8fb] via-[#f7f8fb]/28 to-transparent sm:h-28 dark:from-[#0a0c12] dark:via-[#0a0c12]/38"
      />

      {/* Subtle bottom-right ambient coordinate */}
      <div className="pointer-events-none absolute inset-x-0 bottom-12 sm:bottom-16">
        <div className="mx-auto flex w-full max-w-[1720px] justify-end px-5 sm:px-8 lg:px-10 2xl:px-14">
          <span className="font-mono text-[11px] tracking-wide text-white/85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.6)]">
            {headerNote || 'Personal Space'} · {location}
          </span>
        </div>
      </div>
    </div>
  );
}
