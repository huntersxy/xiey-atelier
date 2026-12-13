import { type HealthResponse } from '@xiey/shared';
import { Hono } from 'hono';

const startedAtMs = Date.now();

export const healthRoute = new Hono().get('/', (c) => {
  const payload: HealthResponse = {
    status: 'ok',
    service: '@xiey/api',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)),
  };
  return c.json(payload, 200);
});
