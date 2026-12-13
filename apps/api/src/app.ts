import { type ApiError } from '@xiey/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { requestId, type RequestIdVariables } from 'hono/request-id';
import { secureHeaders } from 'hono/secure-headers';
import { articlesRoute } from './routes/articles.ts';
import { friendsRoute } from './routes/friends.ts';
import { galleryRoute } from './routes/gallery.ts';
import { healthRoute } from './routes/health.ts';
import { homeRoute } from './routes/home.ts';
import { projectsRoute } from './routes/projects.ts';

export interface AppConfig {
  readonly corsOrigin: string;
  readonly nodeEnv: 'development' | 'test' | 'production';
}

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createApp(config: AppConfig) {
  const baseApp = new Hono<{ Variables: RequestIdVariables }>();

  baseApp.use('*', requestId());
  baseApp.use('*', secureHeaders());

  if (config.nodeEnv !== 'test') {
    baseApp.use('*', logger());
  }

  baseApp.use(
    '/api/*',
    cors({
      origin: config.corsOrigin,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization'],
    }),
  );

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

  return baseApp
    .basePath('/api/v1')
    .route('/health', healthRoute)
    .route('/home', homeRoute)
    .route('/articles', articlesRoute)
    .route('/gallery', galleryRoute)
    .route('/projects', projectsRoute)
    .route('/friends', friendsRoute);
}

export type AppType = ReturnType<typeof createApp>;
