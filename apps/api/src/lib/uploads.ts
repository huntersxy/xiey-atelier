import { type UploadedImageResponse } from '@xiey/shared';

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;

const UPLOAD_FILENAME_REGEX = /^img-[0-9a-f-]{36}\.(png|jpg|gif|webp|ico)$/;

export interface DetectedImageFormat {
  readonly ext: 'png' | 'jpg' | 'gif' | 'webp' | 'ico';
  readonly contentType: string;
}

export const CONTENT_TYPE_BY_EXT: Readonly<Record<DetectedImageFormat['ext'], string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  ico: 'image/x-icon',
};

export class UploadValidationError extends Error {
  public readonly status: 400 | 413;
  public readonly code: string;

  public constructor(status: 400 | 413, code: string, message: string) {
    super(message);
    this.name = 'UploadValidationError';
    this.status = status;
    this.code = code;
  }
}

export interface StoredImageFile {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly contentType: string;
}

export interface UploadStorage {
  saveImage(bytes: Uint8Array): UploadedImageResponse;
  readImage(filename: string): Promise<StoredImageFile | undefined> | StoredImageFile | undefined;
}

export function detectImageFormat(bytes: Uint8Array): DetectedImageFormat | undefined {
  if (bytes.length < 4) {
    return undefined;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: 'png', contentType: CONTENT_TYPE_BY_EXT.png };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', contentType: CONTENT_TYPE_BY_EXT.jpg };
  }

  // GIF: 47 49 46 38 (GIF8)
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { ext: 'gif', contentType: CONTENT_TYPE_BY_EXT.gif };
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', contentType: CONTENT_TYPE_BY_EXT.webp };
  }

  // ICO: 00 00 01 00
  if (bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) {
    return { ext: 'ico', contentType: CONTENT_TYPE_BY_EXT.ico };
  }

  return undefined;
}

export function validateAndPrepareUpload(bytes: Uint8Array): {
  readonly filename: string;
  readonly format: DetectedImageFormat;
} {
  if (bytes.byteLength === 0) {
    throw new UploadValidationError(400, 'EMPTY_UPLOAD', '上传的图片文件为空。');
  }
  if (bytes.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
    throw new UploadValidationError(
      413,
      'UPLOAD_TOO_LARGE',
      '图片体积不能超过 5 MB，请压缩后重新上传。',
    );
  }
  const format = detectImageFormat(bytes);
  if (format === undefined) {
    throw new UploadValidationError(
      400,
      'UNSUPPORTED_IMAGE_FORMAT',
      '仅支持 PNG、JPEG、WebP、GIF 或 ICO 格式的图片。',
    );
  }
  const filename = `img-${crypto.randomUUID()}.${format.ext}`;
  return { filename, format };
}

export function parseValidatedFilename(filename: string): DetectedImageFormat['ext'] | undefined {
  const match = UPLOAD_FILENAME_REGEX.exec(filename);
  const ext = match?.[1];
  if (ext === 'png' || ext === 'jpg' || ext === 'gif' || ext === 'webp' || ext === 'ico') {
    return ext;
  }
  return undefined;
}

export function createMemoryUploadStorage(): UploadStorage {
  const files = new Map<string, StoredImageFile>();
  return {
    saveImage(bytes: Uint8Array): UploadedImageResponse {
      const { filename, format } = validateAndPrepareUpload(bytes);
      files.set(filename, {
        bytes: new Uint8Array(bytes),
        contentType: format.contentType,
      });
      return {
        url: `/api/v1/uploads/${filename}`,
        filename,
        contentType: format.contentType,
        size: bytes.byteLength,
      };
    },

    readImage(filename: string): StoredImageFile | undefined {
      if (parseValidatedFilename(filename) === undefined) {
        return undefined;
      }
      return files.get(filename);
    },
  };
}
