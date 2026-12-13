import { createApp } from './app.ts';
import { env } from './env.ts';

const app = createApp({
  corsOrigin: env.CORS_ORIGIN,
  nodeEnv: env.NODE_ENV,
});

const server = Bun.serve({
  hostname: env.API_HOST,
  port: env.API_PORT,
  fetch: app.fetch,
});

const hostname = server.hostname ?? env.API_HOST;
console.info(`[api] listening on http://${hostname}:${String(server.port)}`);
