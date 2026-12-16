import { type ReactElement, useEffect, useRef, useState } from 'react';

interface HeroCoverStageProps {
  readonly src: string;
  readonly alt: string;
  readonly headerNote: string;
  readonly location: string;
}

interface ViewportMetrics {
  readonly width: number;
  readonly height: number;
}

const MIN_HERO_HEIGHT = 240;
const MAX_HERO_HEIGHT = 560;
const MIN_BANNER_RATIO = 1.35;
const MAX_BANNER_RATIO = 2.1;
const MAX_VERTICAL_CROP_FACTOR = 1.32;
const MAX_FOREGROUND_RATIO = 2.95;
const AMBIENT_THRESHOLD_PX = 24;

export function HeroCoverStage({
  src,
  alt,
  headerNote,
  location,
}: HeroCoverStageProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageAspect, setImageAspect] = useState<number | null>(null);
  const [viewport, setViewport] = useState<ViewportMetrics | null>(null);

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
      const height = window.innerHeight;
      if (width > 0 && height > 0) {
        setViewport((prev) =>
          prev?.width === width && prev.height === height ? prev : { width, height },
        );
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

  let computedHeight: number | null = null;
  let foregroundWidth: number | null = null;
  let needsAmbientFill = false;

  if (imageAspect !== null && viewport !== null) {
    const safeAspect = Math.min(Math.max(imageAspect, 0.5), 4);
    const targetBannerRatio = Math.min(Math.max(safeAspect, MIN_BANNER_RATIO), MAX_BANNER_RATIO);
    const maxBannerHeight = Math.max(
      MIN_HERO_HEIGHT,
      Math.min(MAX_HERO_HEIGHT, Math.round(viewport.height * 0.62)),
    );
    const idealBannerHeight = Math.round(viewport.width / targetBannerRatio);
    computedHeight = Math.max(MIN_HERO_HEIGHT, Math.min(idealBannerHeight, maxBannerHeight));

    const maxForegroundRatio = Math.min(
      safeAspect * MAX_VERTICAL_CROP_FACTOR,
      MAX_FOREGROUND_RATIO,
    );
    const cappedWidth = Math.round(computedHeight * maxForegroundRatio);
    if (viewport.width > cappedWidth + AMBIENT_THRESHOLD_PX) {
      needsAmbientFill = true;
      foregroundWidth = cappedWidth;
    }
  }

  return (
    <div
      id="hero-cover"
      ref={containerRef}
      style={computedHeight !== null ? { height: `${String(computedHeight)}px` } : undefined}
      className={`relative w-full overflow-hidden bg-[#0e121e] ${
        computedHeight === null ? 'h-[clamp(250px,54vw,560px)] max-h-[62svh]' : ''
      }`}
    >
      {/* Seamless color-matched ambient backdrop when viewport is wider than the image's safe framing */}
      {needsAmbientFill ? (
        <>
          <img
            src={src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover object-top opacity-90 blur-2xl brightness-[0.86] saturate-[1.15]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-slate-950/12 dark:bg-[#0a0c12]/22"
          />
        </>
      ) : null}

      {/* Aspect-consistent primary cover stage (top-aligned, zero hard box edges) */}
      <div
        style={foregroundWidth !== null ? { width: `${String(foregroundWidth)}px` } : undefined}
        className={`relative mx-auto h-full ${foregroundWidth === null ? 'w-full' : 'max-w-full'} ${
          needsAmbientFill
            ? '[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_5%,black_13%,black_87%,rgba(0,0,0,0.45)_95%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.45)_5%,black_13%,black_87%,rgba(0,0,0,0.45)_95%,transparent_100%)]'
            : ''
        }`}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onLoad={(event) => {
            const target = event.currentTarget;
            if (target.naturalWidth > 0 && target.naturalHeight > 0) {
              setImageAspect(target.naturalWidth / target.naturalHeight);
            }
          }}
          className="h-full w-full object-cover object-top"
        />
      </div>

      {/* Soft top legibility veil behind floating navbar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-slate-950/32 via-slate-950/10 to-transparent sm:h-28 dark:from-[#0a0c12]/48"
      />

      {/* Soft atmospheric bottom feather melting seamlessly into page canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#f7f8fb] via-[#f7f8fb]/30 to-transparent sm:h-32 lg:h-36 dark:from-[#0a0c12] dark:via-[#0a0c12]/42"
      />

      {/* Subtle Fuwari-style bottom-right ambient coordinate */}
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
