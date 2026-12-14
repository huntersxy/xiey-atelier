import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { UploadStorage } from '../lib/uploads.ts';
import { apiErrorBody } from '../lib/validation.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createUploadsRoute(uploadStorage: UploadStorage) {
  return new Hono<{ Variables: RequestIdVariables }>().get('/:filename', (c) => {
    const filename = c.req.param('filename');
    const file = uploadStorage.readImage(filename);
    if (file === undefined) {
      return c.json(apiErrorBody(c, 'NOT_FOUND', `Upload "${filename}" not found.`), 404);
    }

    const body = new Uint8Array(file.bytes);
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': file.contentType,
        'Content-Length': String(body.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Cross-Origin-Resource-Policy': 'cross-origin',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });
}
