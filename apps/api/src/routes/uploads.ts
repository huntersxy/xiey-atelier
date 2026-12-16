import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import { matchesIfNoneMatch } from '../lib/httpCache.ts';
import type { UploadStorage } from '../lib/uploads.ts';
import { apiErrorBody } from '../lib/validation.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createUploadsRoute(uploadStorage: UploadStorage) {
  return new Hono<{ Variables: RequestIdVariables }>().get('/:filename', async (c) => {
    const filename = c.req.param('filename');
    const file = await uploadStorage.readImage(filename);
    if (file === undefined) {
      return c.json(apiErrorBody(c, 'NOT_FOUND', `Upload "${filename}" not found.`), 404);
    }

    const etag = `"${filename}"`;
    const headers: Record<string, string> = {
      'Content-Type': file.contentType,
      ETag: etag,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Content-Type-Options': 'nosniff',
    };

    if (matchesIfNoneMatch(c.req.header('If-None-Match'), etag)) {
      return new Response(null, { status: 304, headers });
    }

    return new Response(file.bytes, {
      status: 200,
      headers: {
        ...headers,
        'Content-Length': String(file.bytes.byteLength),
      },
    });
  });
}
