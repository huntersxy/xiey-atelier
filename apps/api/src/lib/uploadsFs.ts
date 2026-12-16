import { mkdirSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { type UploadedImageResponse } from '@xiey/shared';
import {
  CONTENT_TYPE_BY_EXT,
  createMemoryUploadStorage,
  parseValidatedFilename,
  type StoredImageFile,
  type UploadStorage,
  UploadValidationError,
  validateAndPrepareUpload,
} from './uploads.ts';

const MAX_CACHE_TOTAL_BYTES = 24 * 1024 * 1024;
const MAX_CACHE_ENTRIES = 128;
const MAX_CACHEABLE_FILE_BYTES = 2 * 1024 * 1024;

function toOwnedArrayBufferView(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  return copy;
}

export function createUploadStorage(dbPath: string): UploadStorage {
  if (dbPath === ':memory:') {
    return createMemoryUploadStorage();
  }

  const uploadDir = resolve(dirname(dbPath), 'uploads');
  mkdirSync(uploadDir, { recursive: true });

  // Bounded byte-budget LRU cache for hot uploaded images (eliminates repeat disk reads)
  const cache = new Map<string, StoredImageFile>();
  let cachedTotalBytes = 0;

  function cachePut(filename: string, entry: StoredImageFile): void {
    const size = entry.bytes.byteLength;
    if (size > MAX_CACHEABLE_FILE_BYTES) {
      return;
    }

    const existing = cache.get(filename);
    if (existing !== undefined) {
      cachedTotalBytes -= existing.bytes.byteLength;
      cache.delete(filename);
    }

    while (
      cache.size > 0 &&
      (cache.size >= MAX_CACHE_ENTRIES || cachedTotalBytes + size > MAX_CACHE_TOTAL_BYTES)
    ) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      const evicted = cache.get(oldestKey);
      if (evicted !== undefined) {
        cachedTotalBytes -= evicted.bytes.byteLength;
      }
      cache.delete(oldestKey);
    }

    cache.set(filename, entry);
    cachedTotalBytes += size;
  }

  function cacheGet(filename: string): StoredImageFile | undefined {
    const hit = cache.get(filename);
    if (hit !== undefined) {
      // Promote to most-recently-used
      cache.delete(filename);
      cache.set(filename, hit);
    }
    return hit;
  }

  return {
    saveImage(bytes: Uint8Array): UploadedImageResponse {
      const { filename, format } = validateAndPrepareUpload(bytes);
      const targetPath = resolve(uploadDir, filename);
      if (!targetPath.startsWith(`${uploadDir}${sep}`)) {
        throw new UploadValidationError(400, 'INVALID_PATH', '无效的文件存储路径。');
      }
      writeFileSync(targetPath, bytes);
      cachePut(filename, {
        bytes: toOwnedArrayBufferView(bytes),
        contentType: format.contentType,
      });
      return {
        url: `/api/v1/uploads/${filename}`,
        filename,
        contentType: format.contentType,
        size: bytes.byteLength,
      };
    },

    async readImage(filename: string): Promise<StoredImageFile | undefined> {
      const ext = parseValidatedFilename(filename);
      if (ext === undefined) {
        return undefined;
      }

      const cached = cacheGet(filename);
      if (cached !== undefined) {
        return cached;
      }

      const targetPath = resolve(uploadDir, filename);
      if (!targetPath.startsWith(`${uploadDir}${sep}`)) {
        return undefined;
      }

      try {
        const buffer = await readFile(targetPath);
        const entry: StoredImageFile = {
          bytes: toOwnedArrayBufferView(buffer),
          contentType: CONTENT_TYPE_BY_EXT[ext],
        };
        cachePut(filename, entry);
        return entry;
      } catch {
        return undefined;
      }
    },
  };
}
