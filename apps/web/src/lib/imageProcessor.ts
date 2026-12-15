export type AspectPreset = 'free' | 'original' | '1:1' | '4:3' | '3:4' | '16:9';

export interface CropRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type DragHandle = 'move' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface ProcessedWebpImage {
  readonly file: File;
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  readonly mimeType: string;
  readonly qualityUsed: number;
}

export interface LoadedImageSource {
  readonly image: HTMLImageElement;
  readonly objectUrl: string;
  readonly width: number;
  readonly height: number;
}

export const DEFAULT_WEBP_QUALITY = 0.84;
export const MAX_UPLOAD_TARGET_BYTES = 4.8 * 1024 * 1024;
const MIN_CROP_FRACTION = 0.06;

export const ASPECT_PRESET_OPTIONS: readonly {
  readonly id: AspectPreset;
  readonly label: string;
  readonly ratio: number | null;
}[] = [
  { id: 'free', label: '自由', ratio: null },
  { id: 'original', label: '原图', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
];

export const MAX_EDGE_OPTIONS: readonly {
  readonly value: number;
  readonly label: string;
}[] = [
  { value: 0, label: '保持原尺寸' },
  { value: 1920, label: '1920px' },
  { value: 1600, label: '1600px' },
  { value: 1200, label: '1200px' },
  { value: 800, label: '800px' },
  { value: 512, label: '512px' },
];

export function resolvePresetRatio(
  preset: AspectPreset,
  naturalWidth: number,
  naturalHeight: number,
): number | null {
  if (preset === 'free') {
    return null;
  }
  if (preset === 'original') {
    return naturalHeight > 0 ? naturalWidth / naturalHeight : 1;
  }
  const found = ASPECT_PRESET_OPTIONS.find((opt) => opt.id === preset);
  return found?.ratio ?? null;
}

export function computeCenteredCrop(
  naturalWidth: number,
  naturalHeight: number,
  targetRatio: number | null,
): CropRect {
  if (targetRatio === null || naturalWidth <= 0 || naturalHeight <= 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }
  const naturalRatio = naturalWidth / naturalHeight;
  if (Math.abs(naturalRatio - targetRatio) < 0.002) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }
  if (naturalRatio > targetRatio) {
    const width = targetRatio / naturalRatio;
    return { x: (1 - width) / 2, y: 0, width, height: 1 };
  }
  const height = naturalRatio / targetRatio;
  return { x: 0, y: (1 - height) / 2, width: 1, height };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function applyCropDrag(
  start: CropRect,
  handle: DragHandle,
  dx: number,
  dy: number,
  naturalWidth: number,
  naturalHeight: number,
  lockedRatio: number | null,
): CropRect {
  if (handle === 'move') {
    return {
      x: clamp(start.x + dx, 0, 1 - start.width),
      y: clamp(start.y + dy, 0, 1 - start.height),
      width: start.width,
      height: start.height,
    };
  }

  const minW = Math.min(0.4, Math.max(MIN_CROP_FRACTION, 24 / Math.max(1, naturalWidth)));
  const minH = Math.min(0.4, Math.max(MIN_CROP_FRACTION, 24 / Math.max(1, naturalHeight)));

  if (lockedRatio === null) {
    let left = start.x;
    let right = start.x + start.width;
    let top = start.y;
    let bottom = start.y + start.height;

    if (handle.includes('w')) {
      left = clamp(start.x + dx, 0, right - minW);
    }
    if (handle.includes('e')) {
      right = clamp(start.x + start.width + dx, left + minW, 1);
    }
    if (handle.includes('n')) {
      top = clamp(start.y + dy, 0, bottom - minH);
    }
    if (handle.includes('s')) {
      bottom = clamp(start.y + start.height + dy, top + minH, 1);
    }

    return {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    };
  }

  // Normalized ratio: (crop.width / crop.height) === targetRatio / naturalRatio
  const naturalRatio = naturalWidth / Math.max(1, naturalHeight);
  const normRatio = lockedRatio / naturalRatio;

  const minLockedW = Math.max(minW, minH * normRatio);
  const minLockedH = minLockedW / normRatio;

  const startRight = start.x + start.width;
  const startBottom = start.y + start.height;

  // Edge handles scale perpendicular axis symmetrically around center
  if (handle === 'e' || handle === 'w') {
    const anchorX = handle === 'e' ? start.x : startRight;
    const rawW = handle === 'e' ? start.width + dx : start.width - dx;
    const maxWByX = handle === 'e' ? 1 - anchorX : anchorX;
    const centerY = start.y + start.height / 2;
    const maxHByY = Math.min(centerY, 1 - centerY) * 2;
    const maxW = Math.min(maxWByX, maxHByY * normRatio, normRatio);
    const width = clamp(rawW, Math.min(minLockedW, maxW), maxW);
    const height = width / normRatio;
    const x = handle === 'e' ? anchorX : anchorX - width;
    const y = clamp(centerY - height / 2, 0, 1 - height);
    return { x, y, width, height };
  }

  if (handle === 'n' || handle === 's') {
    const anchorY = handle === 's' ? start.y : startBottom;
    const rawH = handle === 's' ? start.height + dy : start.height - dy;
    const maxHByY = handle === 's' ? 1 - anchorY : anchorY;
    const centerX = start.x + start.width / 2;
    const maxWByX = Math.min(centerX, 1 - centerX) * 2;
    const maxH = Math.min(maxHByY, maxWByX / normRatio, 1 / normRatio);
    const height = clamp(rawH, Math.min(minLockedH, maxH), maxH);
    const width = height * normRatio;
    const y = handle === 's' ? anchorY : anchorY - height;
    const x = clamp(centerX - width / 2, 0, 1 - width);
    return { x, y, width, height };
  }

  // Corner handles anchor the opposite corner
  const anchorLeft = handle.includes('e');
  const anchorTop = handle.includes('s');
  const anchorX = anchorLeft ? start.x : startRight;
  const anchorY = anchorTop ? start.y : startBottom;

  const maxWByBounds = anchorLeft ? 1 - anchorX : anchorX;
  const maxHByBounds = anchorTop ? 1 - anchorY : anchorY;
  const maxW = Math.min(maxWByBounds, maxHByBounds * normRatio);

  const proposedWFromX = anchorLeft ? start.width + dx : start.width - dx;
  const proposedHFromY = anchorTop ? start.height + dy : start.height - dy;
  const proposedWFromY = proposedHFromY * normRatio;

  const chosenW = Math.abs(dx) >= Math.abs(dy * normRatio) ? proposedWFromX : proposedWFromY;
  const width = clamp(chosenW, Math.min(minLockedW, maxW), maxW);
  const height = width / normRatio;

  return {
    x: anchorLeft ? anchorX : anchorX - width,
    y: anchorTop ? anchorY : anchorY - height,
    width,
    height,
  };
}

export function computeCropPixelRect(
  naturalWidth: number,
  naturalHeight: number,
  crop: CropRect,
): { readonly sx: number; readonly sy: number; readonly sw: number; readonly sh: number } {
  const sx = clamp(Math.round(crop.x * naturalWidth), 0, Math.max(0, naturalWidth - 1));
  const sy = clamp(Math.round(crop.y * naturalHeight), 0, Math.max(0, naturalHeight - 1));
  const sw = clamp(Math.round(crop.width * naturalWidth), 1, Math.max(1, naturalWidth - sx));
  const sh = clamp(Math.round(crop.height * naturalHeight), 1, Math.max(1, naturalHeight - sy));
  return { sx, sy, sw, sh };
}

export function computeOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxEdge: number,
): { readonly width: number; readonly height: number } {
  if (maxEdge <= 0) {
    return { width: Math.max(1, sourceWidth), height: Math.max(1, sourceHeight) };
  }
  const longest = Math.max(sourceWidth, sourceHeight);
  if (longest <= maxEdge) {
    return { width: Math.max(1, sourceWidth), height: Math.max(1, sourceHeight) };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new Error('浏览器无法导出压缩后的图片'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

function buildWebpFilename(originalName: string, mimeType: string): string {
  const stem = originalName.replace(/\.[^.]+$/, '').trim() || 'image';
  const ext = mimeType === 'image/webp' ? 'webp' : mimeType === 'image/jpeg' ? 'jpg' : 'png';
  return `${stem}.${ext}`;
}

export async function renderCroppedWebp(
  image: HTMLImageElement,
  crop: CropRect,
  options: {
    readonly quality: number;
    readonly maxEdge: number;
    readonly originalFilename: string;
    readonly enforceMaxBytes?: boolean;
  },
): Promise<ProcessedWebpImage> {
  const { sx, sy, sw, sh } = computeCropPixelRect(image.naturalWidth, image.naturalHeight, crop);
  const { width, height } = computeOutputDimensions(sw, sh, options.maxEdge);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx === null) {
    throw new Error('当前浏览器不支持 Canvas 2D 图像处理');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);

  let qualityUsed = clamp(options.quality, 0.4, 0.98);
  let blob = await canvasToBlob(canvas, 'image/webp', qualityUsed);

  if (options.enforceMaxBytes === true) {
    while (blob.size > MAX_UPLOAD_TARGET_BYTES && qualityUsed > 0.46) {
      qualityUsed = Math.max(0.45, Number((qualityUsed - 0.1).toFixed(2)));
      blob = await canvasToBlob(canvas, 'image/webp', qualityUsed);
    }
  }

  const mimeType = blob.type !== '' ? blob.type : 'image/webp';
  const filename = buildWebpFilename(options.originalFilename, mimeType);
  const file = new File([blob], filename, { type: mimeType });

  return {
    file,
    blob,
    width,
    height,
    mimeType,
    qualityUsed,
  };
}

export function loadImageFromFile(file: File): Promise<LoadedImageSource> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        image: img,
        objectUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('无法读取该图片文件，请确认文件未损坏'));
    };
    img.src = objectUrl;
  });
}

export async function fetchImageUrlAsFile(url: string, fallbackStem: string): Promise<File> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`无法加载当前图片（HTTP ${String(res.status)}），请改用本地上传`);
  }
  const blob = await res.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error('当前链接返回的不是有效图片文件');
  }
  const ext = blob.type.split('/')[1]?.replace('jpeg', 'jpg').replace('x-icon', 'ico') ?? 'png';
  return new File([blob], `${fallbackStem}.${ext}`, { type: blob.type });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
