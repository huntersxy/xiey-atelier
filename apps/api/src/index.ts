import { createApp } from './app.ts';
import { createSqliteRepository } from './db/sqlite.ts';
import { env } from './env.ts';
import { createUploadStorage } from './lib/uploadsFs.ts';

const repository = createSqliteRepository(env.DATABASE_PATH);
const uploadStorage = createUploadStorage(env.DATABASE_PATH);

const app = createApp({
  corsOrigin: env.CORS_ORIGIN,
  nodeEnv: env.NODE_ENV,
  adminPassword: env.ADMIN_PASSWORD,
  repository,
  uploadStorage,
});

const server = Bun.serve({
  hostname: env.API_HOST,
  port: env.API_PORT,
  fetch: app.fetch,
});

const hostname = server.hostname ?? env.API_HOST;
console.info(`[api] listening on http://${hostname}:${String(server.port)}`);
console.info(`[api] sqlite database: ${env.DATABASE_PATH}`);
