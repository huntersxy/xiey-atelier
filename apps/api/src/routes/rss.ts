import { rssQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';
import { buildRssFeedXml, resolveSiteBaseUrl } from '../lib/rss.ts';
import { validateRequest } from '../lib/validation.ts';

function matchesIfNoneMatch(headerValue: string | undefined, etag: string): boolean {
  if (headerValue === undefined) {
    return false;
  }
  return headerValue
    .split(',')
    .map((part) => part.trim())
    .some((candidate) => candidate === '*' || candidate === etag);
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
  return new Hono<{ Variables: RequestIdVariables }>().get(
    '/',
    validateRequest('query', rssQuerySchema),
    async (c) => {
      const query = c.req.valid('query');
      const snapshot = repository.getRssFeedSnapshot();
      const siteBaseUrl = resolveSiteBaseUrl(snapshot.profile.display.siteUrl, fallbackCorsOrigin);
      const xml = buildRssFeedXml({
        snapshot,
        query,
        siteBaseUrl,
        selfPath,
      });

      const etag = await computeWeakEtag(xml);

      c.header('ETag', etag);
      c.header('Cache-Control', 'public, max-age=300');
      c.header('Cross-Origin-Resource-Policy', 'cross-origin');

      if (matchesIfNoneMatch(c.req.header('If-None-Match'), etag)) {
        return c.body(null, 304);
      }

      return c.body(xml, 200, {
        'Content-Type': 'application/rss+xml; charset=utf-8',
      });
    },
  );
}
