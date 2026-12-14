import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

export function createUploadStorage(dbPath: string): UploadStorage {
  if (dbPath === ':memory:') {
    return createMemoryUploadStorage();
  }

  const uploadDir = resolve(dirname(dbPath), 'uploads');
  mkdirSync(uploadDir, { recursive: true });

  return {
    saveImage(bytes: Uint8Array): UploadedImageResponse {
      const { filename, format } = validateAndPrepareUpload(bytes);
      const targetPath = resolve(uploadDir, filename);
      if (!targetPath.startsWith(`${uploadDir}${sep}`)) {
        throw new UploadValidationError(400, 'INVALID_PATH', '无效的文件存储路径。');
      }
      writeFileSync(targetPath, bytes);
      return {
        url: `/api/v1/uploads/${filename}`,
        filename,
        contentType: format.contentType,
        size: bytes.byteLength,
      };
    },

    readImage(filename: string): StoredImageFile | undefined {
      const ext = parseValidatedFilename(filename);
      if (ext === undefined) {
        return undefined;
      }
      const targetPath = resolve(uploadDir, filename);
      if (!targetPath.startsWith(`${uploadDir}${sep}`) || !existsSync(targetPath)) {
        return undefined;
      }
      const buffer = readFileSync(targetPath);
      return {
        bytes: new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength),
        contentType: CONTENT_TYPE_BY_EXT[ext],
      };
    },
  };
}
