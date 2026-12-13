import { describe, expect, it } from 'bun:test';
import { apiErrorSchema, healthResponseSchema, siteOverviewSchema } from '@xiey/shared';
import { createApp } from '../src/app.ts';

const app = createApp({
  corsOrigin: 'http://localhost:5173',
  nodeEnv: 'test',
});

describe('@xiey/api HTTP contract', () => {
  it('GET /api/v1/health returns a valid health payload', async () => {
    const res = await app.request('/api/v1/health');
    expect(res.status).toBe(200);

    const json: unknown = await res.json();
    const parsed = healthResponseSchema.safeParse(json);
    expect(parsed.success).toBe(true);
  });

  it('GET /api/v1/site/overview returns a valid overview payload', async () => {
    const res = await app.request('/api/v1/site/overview');
    expect(res.status).toBe(200);

    const json: unknown = await res.json();
    const parsed = siteOverviewSchema.safeParse(json);
    expect(parsed.success).toBe(true);
  });

  it('GET /api/v1/site/sections filters by valid status', async () => {
    const res = await app.request('/api/v1/site/sections?status=active');
    expect(res.status).toBe(200);

    const data = (await res.json()) as { sections: { status: string }[] };
    expect(data.sections.length).toBeGreaterThan(0);
    expect(data.sections.every((section) => section.status === 'active')).toBe(true);
  });

  it('GET /api/v1/site/sections rejects invalid status with 400 ApiError', async () => {
    const res = await app.request('/api/v1/site/sections?status=invalid');
    expect(res.status).toBe(400);

    const json: unknown = await res.json();
    const parsed = apiErrorSchema.safeParse(json);
    expect(parsed.success).toBe(true);
  });

  it('returns structured 404 ApiError for unknown routes', async () => {
    const res = await app.request('/api/v1/does-not-exist');
    expect(res.status).toBe(404);

    const json: unknown = await res.json();
    const parsed = apiErrorSchema.safeParse(json);
    expect(parsed.success).toBe(true);
  });
});
