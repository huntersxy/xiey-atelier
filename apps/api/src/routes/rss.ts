import { rssQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';
import { matchesIfNoneMatch } from '../lib/httpCache.ts';
import { buildRssFeedXml, resolveSiteBaseUrl } from '../lib/rss.ts';
import { validateRequest } from '../lib/validation.ts';

const MAX_CACHED_RSS_VARIANTS = 64;

interface CachedRssEntry {
  readonly xml: string;
  readonly etag: string;
}

async function computeWeakEtag(content: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
  const hex = Array.from(new Uint8Array(digest).slice(0, 12))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `W/"${hex}"`;
}

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createRssRoute(
  repository: SiteRepository,
  fallbackCorsOrigin: string,
  selfPath: string,
) {
  let cachedVersion = -1;
  const variantCache = new Map<string, CachedRssEntry>();

  return new Hono<{ Variables: RequestIdVariables }>().get(
    '/',
    validateRequest('query', rssQuerySchema),
    async (c) => {
      const query = c.req.valid('query');
      const version = repository.getDataVersion();
      if (cachedVersion !== version) {
        variantCache.clear();
        cachedVersion = version;
      }

      const cacheKey = `${query.type}|${query.tag ?? ''}|${String(query.limit)}|${selfPath}`;
      let rendered = variantCache.get(cacheKey);
      if (rendered === undefined) {
        const snapshot = repository.getRssFeedSnapshot();
        const siteBaseUrl = resolveSiteBaseUrl(
          snapshot.profile.display.siteUrl,
          fallbackCorsOrigin,
        );
        const xml = buildRssFeedXml({
          snapshot,
          query,
          siteBaseUrl,
          selfPath,
        });
        const etag = await computeWeakEtag(xml);
        rendered = { xml, etag };

        if (variantCache.size >= MAX_CACHED_RSS_VARIANTS) {
          const oldestKey = variantCache.keys().next().value;
          if (oldestKey !== undefined) {
            variantCache.delete(oldestKey);
          }
        }
        variantCache.set(cacheKey, rendered);
      }

      c.header('ETag', rendered.etag);
      c.header('Cache-Control', 'public, max-age=300');
      c.header('Cross-Origin-Resource-Policy', 'cross-origin');

      if (matchesIfNoneMatch(c.req.header('If-None-Match'), rendered.etag)) {
        return c.body(null, 304);
      }

      return c.body(rendered.xml, 200, {
        'Content-Type': 'application/rss+xml; charset=utf-8',
      });
    },
  );
}
