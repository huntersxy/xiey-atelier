import { type ApiError } from '@xiey/shared';
import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { requestId, type RequestIdVariables } from 'hono/request-id';
import { secureHeaders } from 'hono/secure-headers';
import type { SiteRepository } from './db/repository.ts';
import type { FetchLike } from './lib/github.ts';
import { createVersionedCacheMiddleware } from './lib/httpCache.ts';
import { createMemoryUploadStorage, type UploadStorage } from './lib/uploads.ts';
import { createAdminRoute } from './routes/admin.ts';
import { createArticlesRoute } from './routes/articles.ts';
import { createFriendsRoute } from './routes/friends.ts';
import { createGalleryRoute } from './routes/gallery.ts';
import { healthRoute } from './routes/health.ts';
import { createHomeRoute } from './routes/home.ts';
import { createProjectsRoute } from './routes/projects.ts';
import { createRssRoute } from './routes/rss.ts';
import { createUploadsRoute } from './routes/uploads.ts';

export interface AppConfig {
  readonly corsOrigin: string;
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly adminPassword: string;
  readonly repository: SiteRepository;
  readonly uploadStorage?: UploadStorage;
  readonly fetchImpl?: FetchLike;
}

function parseCorsOrigins(raw: string): string | string[] {
  const origins = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  if (origins.length <= 1) {
    return origins[0] ?? '';
  }
  return origins;
}

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createApp(config: AppConfig) {
  const baseApp = new Hono<{ Variables: RequestIdVariables }>();

  baseApp.use('*', requestId());
  baseApp.use('*', secureHeaders({ crossOriginResourcePolicy: false }));
  baseApp.use('*', async (c, next) => {
    await next();
    if (!c.res.headers.has('Cross-Origin-Resource-Policy')) {
      c.res.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    }
  });

  if (config.nodeEnv !== 'test') {
    baseApp.use('*', logger());
  }

  baseApp.use(
    '/api/*',
    cors({
      origin: parseCorsOrigins(config.corsOrigin),
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'If-None-Match'],
      exposeHeaders: ['ETag'],
    }),
  );

  // Compress text/JSON/XML responses while skipping already-compressed binary uploads
  const compressMiddleware = compress();
  baseApp.use('/rss.xml', compressMiddleware);
  baseApp.use('/api/v1/health', compressMiddleware);
  baseApp.use('/api/v1/home', compressMiddleware);
  baseApp.use('/api/v1/home/*', compressMiddleware);
  baseApp.use('/api/v1/articles', compressMiddleware);
  baseApp.use('/api/v1/articles/*', compressMiddleware);
  baseApp.use('/api/v1/gallery', compressMiddleware);
  baseApp.use('/api/v1/projects', compressMiddleware);
  baseApp.use('/api/v1/friends', compressMiddleware);
  baseApp.use('/api/v1/rss.xml', compressMiddleware);
  baseApp.use('/api/v1/admin/*', compressMiddleware);

  // Fast conditional-GET ETag / 304 Not Modified caching on public read endpoints
  const versionedCache = createVersionedCacheMiddleware(config.repository);
  baseApp.use('/api/v1/home', versionedCache);
  baseApp.use('/api/v1/home/*', versionedCache);
  baseApp.use('/api/v1/articles', versionedCache);
  baseApp.use('/api/v1/articles/*', versionedCache);
  baseApp.use('/api/v1/gallery', versionedCache);
  baseApp.use('/api/v1/projects', versionedCache);
  baseApp.use('/api/v1/friends', versionedCache);

  baseApp.notFound((c) => {
    const body: ApiError = {
      code: 'NOT_FOUND',
      message: `Route ${c.req.method} ${c.req.path} not found.`,
      requestId: c.get('requestId'),
    };
    return c.json(body, 404);
  });

  baseApp.onError((error, c) => {
    console.error('[api:error]', error);
    const body: ApiError = {
      code: 'INTERNAL_SERVER_ERROR',
      message: config.nodeEnv === 'production' ? 'Internal server error.' : error.message,
      requestId: c.get('requestId'),
    };
    return c.json(body, 500);
  });

  const uploadStorage = config.uploadStorage ?? createMemoryUploadStorage();

  baseApp.route('/rss.xml', createRssRoute(config.repository, config.corsOrigin, '/rss.xml'));

  return baseApp
    .basePath('/api/v1')
    .route('/health', healthRoute)
    .route('/home', createHomeRoute(config.repository))
    .route('/articles', createArticlesRoute(config.repository))
    .route('/gallery', createGalleryRoute(config.repository))
    .route('/projects', createProjectsRoute(config.repository))
    .route('/friends', createFriendsRoute(config.repository))
    .route('/rss.xml', createRssRoute(config.repository, config.corsOrigin, '/api/v1/rss.xml'))
    .route('/uploads', createUploadsRoute(uploadStorage))
    .route(
      '/admin',
      createAdminRoute(config.repository, config.adminPassword, uploadStorage, config.fetchImpl),
    );
}

export type AppType = ReturnType<typeof createApp>;
