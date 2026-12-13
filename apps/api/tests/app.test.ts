import { describe, expect, it } from 'bun:test';
import {
  apiErrorSchema,
  articleDetailSchema,
  healthResponseSchema,
  homeFeedSchema,
} from '@xiey/shared';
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
    expect(healthResponseSchema.safeParse(json).success).toBe(true);
  });

  it('GET /api/v1/home returns complete validated feed for all 4 modules', async () => {
    const res = await app.request('/api/v1/home');
    expect(res.status).toBe(200);

    const json: unknown = await res.json();
    const parsed = homeFeedSchema.safeParse(json);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.articles.length).toBeGreaterThan(0);
      expect(parsed.data.gallery.length).toBeGreaterThan(0);
      expect(parsed.data.projects.length).toBeGreaterThan(0);
      expect(parsed.data.friends.length).toBeGreaterThan(0);
    }
  });

  it('GET /api/v1/articles/:slug returns full article detail with sections and prev/next', async () => {
    const okRes = await app.request('/api/v1/articles/strict-react-hono-monorepo');
    expect(okRes.status).toBe(200);
    const detailJson: unknown = await okRes.json();
    const parsed = articleDetailSchema.safeParse(detailJson);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.sections.length).toBeGreaterThan(0);
      expect(parsed.data.prev).toBeNull();
      expect(parsed.data.next).not.toBeNull();
    }

    const missingRes = await app.request('/api/v1/articles/non-existent-slug');
    expect(missingRes.status).toBe(404);
    const errJson: unknown = await missingRes.json();
    expect(apiErrorSchema.safeParse(errJson).success).toBe(true);
  });

  it('GET /api/v1/gallery filters by category and rejects invalid category', async () => {
    const okRes = await app.request('/api/v1/gallery?category=landscape');
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as { gallery: { category: string }[] };
    expect(data.gallery.length).toBeGreaterThan(0);
    expect(data.gallery.every((item) => item.category === 'landscape')).toBe(true);

    const badRes = await app.request('/api/v1/gallery?category=invalid');
    expect(badRes.status).toBe(400);
    expect(apiErrorSchema.safeParse(await badRes.json()).success).toBe(true);
  });

  it('GET /api/v1/projects filters by status and rejects invalid status', async () => {
    const okRes = await app.request('/api/v1/projects?status=shipped');
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as { projects: { status: string }[] };
    expect(data.projects.length).toBeGreaterThan(0);
    expect(data.projects.every((item) => item.status === 'shipped')).toBe(true);

    const badRes = await app.request('/api/v1/projects?status=broken');
    expect(badRes.status).toBe(400);
    expect(apiErrorSchema.safeParse(await badRes.json()).success).toBe(true);
  });

  it('GET /api/v1/friends returns friend links list', async () => {
    const res = await app.request('/api/v1/friends');
    expect(res.status).toBe(200);
    const data = (await res.json()) as { friends: unknown[] };
    expect(data.friends.length).toBeGreaterThan(0);
  });

  it('returns structured 404 ApiError for unknown routes', async () => {
    const res = await app.request('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(apiErrorSchema.safeParse(await res.json()).success).toBe(true);
  });
});
