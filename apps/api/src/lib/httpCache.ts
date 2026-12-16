import type { MiddlewareHandler } from 'hono';
import type { SiteRepository } from '../db/repository.ts';

const MAX_IF_NONE_MATCH_HEADER_LEN = 1024;
const MAX_IF_NONE_MATCH_CANDIDATES = 16;

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function matchesIfNoneMatch(headerValue: string | undefined, etag: string): boolean {
  if (headerValue === undefined || headerValue.length === 0) {
    return false;
  }
  const bounded =
    headerValue.length > MAX_IF_NONE_MATCH_HEADER_LEN
      ? headerValue.slice(0, MAX_IF_NONE_MATCH_HEADER_LEN)
      : headerValue;

  const candidates = bounded.split(',', MAX_IF_NONE_MATCH_CANDIDATES);
  for (const raw of candidates) {
    const candidate = raw.trim();
    if (candidate === '*' || candidate === etag) {
      return true;
    }
  }
  return false;
}

export function createVersionedCacheMiddleware(repository: SiteRepository): MiddlewareHandler {
  return async (c, next) => {
    if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
      await next();
      return;
    }

    const version = repository.getDataVersion();
    const url = new URL(c.req.url);
    const keyHash = fnv1aHex(`${url.pathname}${url.search}`);
    const etag = `W/"v${String(version)}-${keyHash}"`;

    if (matchesIfNoneMatch(c.req.header('If-None-Match'), etag)) {
      c.header('ETag', etag);
      c.header('Cache-Control', 'public, max-age=0, must-revalidate');
      return c.body(null, 304);
    }

    await next();

    if (c.res.status === 200) {
      c.res.headers.set('ETag', etag);
      c.res.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    }
    return undefined;
  };
}
