import {
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  applyCropDrag,
  ASPECT_PRESET_OPTIONS,
  type AspectPreset,
  computeCenteredCrop,
  computeCropPixelRect,
  computeOutputDimensions,
  type CropRect,
  DEFAULT_WEBP_QUALITY,
  type DragHandle,
  formatBytes,
  type LoadedImageSource,
  loadImageFromFile,
  MAX_EDGE_OPTIONS,
  renderCroppedWebp,
  resolvePresetRatio,
} from '@/lib/imageProcessor';

export interface ImageCropUploadModalProps {
  readonly file: File;
  readonly title: string;
  readonly defaultAspect: AspectPreset;
  readonly defaultMaxEdge: number;
  readonly onCancel: () => void;
  readonly onConfirm: (
    processedFile: File,
    meta: {
      readonly originalBytes: number;
      readonly finalBytes: number;
      readonly width: number;
      readonly height: number;
      readonly convertedToWebp: boolean;
    },
  ) => Promise<void>;
}

interface DragSession {
  readonly handle: DragHandle;
  readonly startRect: CropRect;
  readonly startClientX: number;
  readonly startClientY: number;
  readonly stageWidth: number;
  readonly stageHeight: number;
}

interface EstimateState {
  readonly bytes: number;
  readonly width: number;
  readonly height: number;
  readonly mimeType: string;
}

const RESIZE_HANDLES: readonly {
  readonly id: Exclude<DragHandle, 'move'>;
  readonly label: string;
  readonly className: string;
}[] = [
  {
    id: 'nw',
    label: '调整左上角裁剪框',
    className:
      '-left-1.5 -top-1.5 h-4 w-4 cursor-nwse-resize border-l-2 border-t-2 border-white shadow-[0_0_6px_rgba(0,0,0,0.6)]',
  },
  {
    id: 'ne',
    label: '调整右上角裁剪框',
    className:
      '-right-1.5 -top-1.5 h-4 w-4 cursor-nesw-resize border-r-2 border-t-2 border-white shadow-[0_0_6px_rgba(0,0,0,0.6)]',
  },
  {
    id: 'sw',
    label: '调整左下角裁剪框',
    className:
      '-bottom-1.5 -left-1.5 h-4 w-4 cursor-nesw-resize border-b-2 border-l-2 border-white shadow-[0_0_6px_rgba(0,0,0,0.6)]',
  },
  {
    id: 'se',
    label: '调整右下角裁剪框',
    className:
      '-bottom-1.5 -right-1.5 h-4 w-4 cursor-nwse-resize border-b-2 border-r-2 border-white shadow-[0_0_6px_rgba(0,0,0,0.6)]',
  },
  {
    id: 'n',
    label: '调整上边缘裁剪框',
    className:
      '-top-1.5 left-1/2 h-2.5 w-8 -translate-x-1/2 cursor-ns-resize rounded-full bg-white/95 shadow-[0_0_6px_rgba(0,0,0,0.5)]',
  },
  {
    id: 's',
    label: '调整下边缘裁剪框',
    className:
      '-bottom-1.5 left-1/2 h-2.5 w-8 -translate-x-1/2 cursor-ns-resize rounded-full bg-white/95 shadow-[0_0_6px_rgba(0,0,0,0.5)]',
  },
  {
    id: 'w',
    label: '调整左边缘裁剪框',
    className:
      '-left-1.5 top-1/2 h-8 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-white/95 shadow-[0_0_6px_rgba(0,0,0,0.5)]',
  },
  {
    id: 'e',
    label: '调整右边缘裁剪框',
    className:
      '-right-1.5 top-1/2 h-8 w-2.5 -translate-y-1/2 cursor-ew-resize rounded-full bg-white/95 shadow-[0_0_6px_rgba(0,0,0,0.5)]',
  },
];

export function ImageCropUploadModal({
  file,
  title,
  defaultAspect,
  defaultMaxEdge,
  onCancel,
  onConfirm,
}: ImageCropUploadModalProps): ReactElement {
  const [source, setSource] = useState<LoadedImageSource | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>(defaultAspect);
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 1, height: 1 });
  const [quality, setQuality] = useState<number>(DEFAULT_WEBP_QUALITY);
  const [maxEdge, setMaxEdge] = useState<number>(defaultMaxEdge);
  const [estimate, setEstimate] = useState<EstimateState | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);

  const isAnimatedOrIcon =
    file.type === 'image/gif' ||
    file.type === 'image/x-icon' ||
    file.type === 'image/vnd.microsoft.icon' ||
    /\.(gif|ico)$/i.test(file.name);

  useEffect(() => {
    let active = true;
    let loadedUrl: string | null = null;
    setLoadError(null);
    setSource(null);

    void loadImageFromFile(file)
      .then((loaded) => {
        loadedUrl = loaded.objectUrl;
        if (!active) {
          URL.revokeObjectURL(loaded.objectUrl);
          return;
        }
        setSource(loaded);
        const initialRatio = resolvePresetRatio(defaultAspect, loaded.width, loaded.height);
        setCrop(computeCenteredCrop(loaded.width, loaded.height, initialRatio));
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : '无法加载所选图片');
        }
      });

    return () => {
      active = false;
      if (loadedUrl !== null) {
        URL.revokeObjectURL(loadedUrl);
      }
    };
  }, [file, defaultAspect]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel, submitting]);

  const lockedRatio = useMemo(() => {
    if (source === null) {
      return null;
    }
    return resolvePresetRatio(aspectPreset, source.width, source.height);
  }, [aspectPreset, source]);

  const outputPixels = useMemo(() => {
    if (source === null) {
      return { width: 0, height: 0 };
    }
    const { sw, sh } = computeCropPixelRect(source.width, source.height, crop);
    return computeOutputDimensions(sw, sh, maxEdge);
  }, [source, crop, maxEdge]);

  useEffect(() => {
    if (source === null) {
      return;
    }
    let cancelled = false;
    setEstimating(true);
    const timer = window.setTimeout(() => {
      void renderCroppedWebp(source.image, crop, {
        quality,
        maxEdge,
        originalFilename: file.name,
        enforceMaxBytes: false,
      })
        .then((result) => {
          if (!cancelled) {
            setEstimate({
              bytes: result.blob.size,
              width: result.width,
              height: result.height,
              mimeType: result.mimeType,
            });
          }
        })
        .catch(() => {
          // ignore transient preview failures
        })
        .finally(() => {
          if (!cancelled) {
            setEstimating(false);
          }
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [source, crop, quality, maxEdge, file.name]);

  function handleSelectPreset(nextPreset: AspectPreset): void {
    setAspectPreset(nextPreset);
    if (source === null) {
      return;
    }
    if (nextPreset === 'free') {
      return;
    }
    const nextRatio = resolvePresetRatio(nextPreset, source.width, source.height);
    setCrop(computeCenteredCrop(source.width, source.height, nextRatio));
  }

  function handleSelectFullImage(): void {
    setAspectPreset('free');
    setCrop({ x: 0, y: 0, width: 1, height: 1 });
  }

  function startDrag(handle: DragHandle, event: ReactPointerEvent<HTMLElement>): void {
    if (source === null || submitting) {
      return;
    }
    const stageEl = stageRef.current;
    if (stageEl === null) {
      return;
    }
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      handle,
      startRect: crop,
      startClientX: event.clientX,
      startClientY: event.clientY,
      stageWidth: rect.width,
      stageHeight: rect.height,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>): void {
    const session = dragRef.current;
    if (session === null || source === null) {
      return;
    }
    const dx = (event.clientX - session.startClientX) / session.stageWidth;
    const dy = (event.clientY - session.startClientY) / session.stageHeight;
    setCrop(
      applyCropDrag(
        session.startRect,
        session.handle,
        dx,
        dy,
        source.width,
        source.height,
        lockedRatio,
      ),
    );
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>): void {
    if (dragRef.current !== null) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  async function handleConfirmWebp(): Promise<void> {
    if (source === null || submitting) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const processed = await renderCroppedWebp(source.image, crop, {
        quality,
        maxEdge,
        originalFilename: file.name,
        enforceMaxBytes: true,
      });
      await onConfirm(processed.file, {
        originalBytes: file.size,
        finalBytes: processed.blob.size,
        width: processed.width,
        height: processed.height,
        convertedToWebp: processed.mimeType === 'image/webp',
      });
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : '压缩并上传图片失败');
      setSubmitting(false);
    }
  }

  async function handleConfirmOriginal(): Promise<void> {
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await onConfirm(file, {
        originalBytes: file.size,
        finalBytes: file.size,
        width: source?.width ?? 0,
        height: source?.height ?? 0,
        convertedToWebp: false,
      });
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : '原图上传失败');
      setSubmitting(false);
    }
  }

  const savingsPct =
    estimate !== null && file.size > 0
      ? Math.round(((file.size - estimate.bytes) / file.size) * 100)
      : null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`裁剪并压缩图片：${title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0c12]/72 p-4 backdrop-blur-md"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-900/12 bg-[#f7f8fb]/96 shadow-[0_32px_90px_-24px_rgba(10,12,18,0.65)] dark:border-slate-400/18 dark:bg-[#10131d]/96">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-900/[0.08] px-5 py-3.5 dark:border-slate-400/[0.12]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#5b5bd6] uppercase dark:text-[#818cf8]">
                WEBP STUDIO
              </span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h3>
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
              拖动选区或边框手柄手动裁剪，确认后自动压缩为 WebP 上传
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 transition-colors hover:border-slate-900 hover:text-slate-950 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
          >
            ESC 取消
          </button>
        </div>

        {/* Main Workspace */}
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_280px]">
          {/* Interactive Crop Canvas */}
          <div className="relative flex min-h-[300px] items-center justify-center bg-[#0d1018] p-5 select-none">
            {loadError !== null ? (
              <div className="max-w-sm rounded-xl border border-rose-500/30 bg-rose-950/40 p-4 text-center text-xs text-rose-200">
                {loadError}
              </div>
            ) : source === null ? (
              <span className="font-mono text-xs text-slate-400">正在解析图片...</span>
            ) : (
              <div
                ref={stageRef}
                className="relative inline-block max-h-[54vh] max-w-full overflow-hidden rounded-lg border border-white/10 bg-[repeating-conic-gradient(#1b2030_0%_25%,#131724_0%_50%)] bg-[length:16px_16px] shadow-2xl"
              >
                <img
                  src={source.objectUrl}
                  alt={file.name}
                  draggable={false}
                  className="pointer-events-none block max-h-[54vh] max-w-full object-contain select-none"
                />

                {/* Interactive Crop Frame */}
                <div
                  role="presentation"
                  onPointerDown={(e) => {
                    startDrag('move', e);
                  }}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  style={{
                    left: `${String(crop.x * 100)}%`,
                    top: `${String(crop.y * 100)}%`,
                    width: `${String(crop.width * 100)}%`,
                    height: `${String(crop.height * 100)}%`,
                    boxShadow: '0 0 0 9999px rgba(8, 10, 16, 0.64)',
                  }}
                  className="absolute cursor-move touch-none border border-[#818cf8] ring-1 ring-white/50"
                >
                  {/* Rule-of-thirds precision grid */}
                  <div className="pointer-events-none absolute inset-0">
                    <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
                  </div>

                  {/* Live output pixel readout badge */}
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-[#0a0c12]/80 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-white/90 backdrop-blur-xs">
                    {outputPixels.width} × {outputPixels.height} px
                  </div>

                  {/* 8 Resize Handles */}
                  {RESIZE_HANDLES.map((handle) => (
                    <button
                      key={handle.id}
                      type="button"
                      aria-label={handle.label}
                      onPointerDown={(e) => {
                        startDrag(handle.id, e);
                      }}
                      onPointerMove={handlePointerMove}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      className={`absolute touch-none focus:outline-none ${handle.className}`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Control Rail */}
          <div className="flex flex-col justify-between gap-4 border-t border-slate-900/[0.08] bg-white/75 p-4 lg:border-l lg:border-t-0 dark:border-slate-400/[0.12] dark:bg-[#131725]/85">
            <div className="space-y-4">
              {/* Aspect Ratio Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    裁剪比例
                  </span>
                  <button
                    type="button"
                    onClick={handleSelectFullImage}
                    className="font-mono text-[11px] text-[#5b5bd6] transition-colors hover:underline dark:text-[#818cf8]"
                  >
                    选满全图
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ASPECT_PRESET_OPTIONS.map((opt) => {
                    const active = aspectPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          handleSelectPreset(opt.id);
                        }}
                        className={`rounded-lg border px-2 py-1.5 font-mono text-xs transition-colors ${
                          active
                            ? 'border-[#5b5bd6] bg-[#5b5bd6] font-medium text-white dark:border-[#818cf8] dark:bg-[#818cf8] dark:text-[#0a0c12]'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-slate-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* WebP Quality Slider */}
              <div className="space-y-2 border-t border-slate-900/[0.07] pt-3.5 dark:border-slate-400/[0.1]">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="webp-quality-range"
                    className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400"
                  >
                    WebP 压缩质量
                  </label>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#5b5bd6] dark:text-[#a5b4fc]">
                    {Math.round(quality * 100)}%
                  </span>
                </div>
                <input
                  id="webp-quality-range"
                  type="range"
                  min={50}
                  max={98}
                  step={2}
                  value={Math.round(quality * 100)}
                  onChange={(e) => {
                    setQuality(Number(e.target.value) / 100);
                  }}
                  className="w-full accent-[#5b5bd6] dark:accent-[#818cf8]"
                />
                <div className="flex justify-between font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  <span>更小体积</span>
                  <span>推荐 84%</span>
                  <span>高画质</span>
                </div>
              </div>

              {/* Max Edge Cap */}
              <div className="space-y-1.5 border-t border-slate-900/[0.07] pt-3.5 dark:border-slate-400/[0.1]">
                <label
                  htmlFor="webp-max-edge"
                  className="block font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400"
                >
                  最大长边限制
                </label>
                <select
                  id="webp-max-edge"
                  value={maxEdge}
                  onChange={(e) => {
                    setMaxEdge(Number(e.target.value));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#5b5bd6] dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-[#818cf8]"
                >
                  {MAX_EDGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Compression Telemetry Readout */}
              <div className="space-y-1.5 rounded-xl border border-slate-900/[0.08] bg-slate-50/90 p-3 font-mono text-[11px] dark:border-slate-400/[0.12] dark:bg-[#0c0f18]">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span>原图</span>
                  <span className="tabular-nums">
                    {source !== null ? `${String(source.width)}×${String(source.height)} · ` : ''}
                    {formatBytes(file.size)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-800 dark:text-slate-100">
                  <span>输出 WebP</span>
                  <span className="font-semibold tabular-nums">
                    {estimating && estimate === null
                      ? '计算中...'
                      : estimate !== null
                        ? `${String(estimate.width)}×${String(estimate.height)} · ${formatBytes(estimate.bytes)}`
                        : '—'}
                  </span>
                </div>
                {savingsPct !== null ? (
                  <div className="flex items-center justify-between border-t border-slate-900/[0.06] pt-1.5 dark:border-slate-400/[0.1]">
                    <span className="text-slate-500 dark:text-slate-400">体积变化</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        savingsPct > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {savingsPct > 0
                        ? `减少 ${String(savingsPct)}%`
                        : savingsPct === 0
                          ? '基本不变'
                          : `+${String(Math.abs(savingsPct))}%`}
                    </span>
                  </div>
                ) : null}
              </div>

              {isAnimatedOrIcon ? (
                <p className="rounded-lg border border-amber-500/30 bg-amber-50/80 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                  检测到 GIF / ICO 文件：转为 WebP
                  将仅保留首帧静态画面；如需保留动图或图标，可选下方「原图直传」。
                </p>
              ) : null}

              {submitError !== null ? (
                <p className="rounded-lg border border-rose-500/30 bg-rose-50 px-2.5 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  {submitError}
                </p>
              ) : null}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 border-t border-slate-900/[0.07] pt-3.5 dark:border-slate-400/[0.1]">
              <button
                type="button"
                disabled={source === null || submitting}
                onClick={() => {
                  void handleConfirmWebp();
                }}
                className="w-full rounded-lg border border-[#11131a] bg-[#11131a] px-4 py-2 font-mono text-xs font-medium text-white transition-colors hover:border-[#5b5bd6] hover:bg-[#5b5bd6] disabled:opacity-50 dark:border-slate-200/20 dark:bg-[#eceef4] dark:text-[#0a0c12] dark:hover:border-[#818cf8] dark:hover:bg-[#818cf8] dark:hover:text-white"
              >
                {submitting ? '压缩并上传中...' : '裁剪并压缩为 WebP 上传'}
              </button>
              {isAnimatedOrIcon ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    void handleConfirmOriginal();
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                >
                  跳过裁剪，原图直传
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
