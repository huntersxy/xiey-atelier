import { describe, expect, it } from 'bun:test';
import {
  adminLoginResponseSchema,
  adminSessionSchema,
  apiErrorSchema,
  articleDetailSchema,
  healthResponseSchema,
  homeFeedSchema,
} from '@xiey/shared';
import { createApp } from '../src/app.ts';
import { createSqliteRepository } from '../src/db/sqlite.ts';

function createTestApp() {
  const repository = createSqliteRepository(':memory:');
  return createApp({
    corsOrigin: 'http://localhost:5173',
    nodeEnv: 'test',
    adminPassword: 'test-password',
    repository,
  });
}

async function loginAsAdmin(app: ReturnType<typeof createTestApp>): Promise<string> {
  const res = await app.request('/api/v1/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'test-password' }),
  });
  expect(res.status).toBe(200);
  const parsed = adminLoginResponseSchema.parse(await res.json());
  return parsed.token;
}

describe('@xiey/api HTTP contract with SQLite & Admin', () => {
  it('GET /api/v1/health returns a valid health payload', async () => {
    const app = createTestApp();
    const res = await app.request('/api/v1/health');
    expect(res.status).toBe(200);

    const json: unknown = await res.json();
    expect(healthResponseSchema.safeParse(json).success).toBe(true);
  });

  it('starts with an empty database for articles, gallery, projects, and friends', async () => {
    const app = createTestApp();
    const res = await app.request('/api/v1/home');
    expect(res.status).toBe(200);

    const parsed = homeFeedSchema.parse(await res.json());
    expect(parsed.profile).toMatchObject({
      siteName: '我的小站',
      authorName: '站长',
      email: 'hello@example.com',
    });
    expect(parsed.articles).toEqual([]);
    expect(parsed.gallery).toEqual([]);
    expect(parsed.projects).toEqual([]);
    expect(parsed.friends).toEqual([]);
  });

  it('enforces admin authentication on login, session, and protected endpoints', async () => {
    const app = createTestApp();

    const badLogin = await app.request('/api/v1/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' }),
    });
    expect(badLogin.status).toBe(401);
    expect(apiErrorSchema.safeParse(await badLogin.json()).success).toBe(true);

    const unauthArticles = await app.request('/api/v1/admin/articles');
    expect(unauthArticles.status).toBe(401);

    const token = await loginAsAdmin(app);
    const sessionRes = await app.request('/api/v1/admin/session', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(sessionRes.status).toBe(200);
    const session = adminSessionSchema.parse(await sessionRes.json());
    expect(session.authenticated).toBe(true);

    const logoutRes = await app.request('/api/v1/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(logoutRes.status).toBe(200);

    const afterLogout = await app.request('/api/v1/admin/articles', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(afterLogout.status).toBe(401);
  });

  it('supports full CRUD for profile, articles, gallery, projects, and friends', async () => {
    const app = createTestApp();
    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const profileRes = await app.request('/api/v1/admin/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        siteName: 'xiey.dev',
        display: { tabTitle: '新标题', footerNote: '' },
        authorName: 'Xiey',
        role: 'Builder',
        tagline: 'SQLite powered site',
        location: 'Shanghai',
        email: 'hi@xiey.dev',
      }),
    });
    expect(profileRes.status).toBe(200);

    const artRes = await app.request('/api/v1/admin/articles', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'sqlite-launch',
        title: '接入 SQLite',
        excerpt: '去除静态数据后的第一篇文章',
        category: '工程',
        tags: ['SQLite', 'Bun'],
        publishedAt: '2026-12-13',
        readingMinutes: 4,
        featured: true,
        sections: [{ id: 'intro', heading: '概览', paragraphs: ['正文第一段。'] }],
      }),
    });
    expect(artRes.status).toBe(201);

    const detailRes = await app.request('/api/v1/articles/sqlite-launch');
    expect(detailRes.status).toBe(200);
    const detail = articleDetailSchema.parse(await detailRes.json());
    expect(detail.title).toBe('接入 SQLite');

    const galRes = await app.request('/api/v1/admin/gallery', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: '夜雨',
        caption: '霓虹倒影',
        location: 'Shanghai',
        takenAt: '2026-12-13',
        category: 'landscape',
        aspect: 'landscape',
        imageUrl: '/art/test.jpg',
        cameraNote: 'GR IIIx',
      }),
    });
    expect(galRes.status).toBe(201);

    const prjRes = await app.request('/api/v1/admin/projects', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'xiey-site',
        tagline: 'Personal site',
        description: 'React + Hono + SQLite',
        year: 2026,
        status: 'shipped',
        techStack: ['Bun', 'SQLite'],
        highlights: ['Zero external DB'],
      }),
    });
    expect(prjRes.status).toBe(201);

    const frdRes = await app.request('/api/v1/admin/friends', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Alice',
        handle: '@alice',
        bio: 'Designer & dev',
        url: 'https://example.com',
        initials: 'AL',
        tags: ['Design'],
      }),
    });
    expect(frdRes.status).toBe(201);

    const homeRes = await app.request('/api/v1/home');
    expect(homeRes.status).toBe(200);
    const feed = homeFeedSchema.parse(await homeRes.json());
    expect(feed.profile.display.tabTitle).toBe('新标题');
    expect(feed.profile.display.footerNote).toBe('');
    expect(feed.profile.display.headerNote).toBe('PERSONAL SITE');
    expect(feed.profile.siteName).toBe('xiey.dev');
    expect(feed.articles).toHaveLength(1);
    expect(feed.gallery).toHaveLength(1);
    expect(feed.projects).toHaveLength(1);
    expect(feed.friends).toHaveLength(1);

    const galFilterRes = await app.request('/api/v1/gallery?category=landscape');
    expect(galFilterRes.status).toBe(200);
    const badGalRes = await app.request('/api/v1/gallery?category=invalid');
    expect(badGalRes.status).toBe(400);

    const prjFilterRes = await app.request('/api/v1/projects?status=shipped');
    expect(prjFilterRes.status).toBe(200);
    const badPrjRes = await app.request('/api/v1/projects?status=broken');
    expect(badPrjRes.status).toBe(400);
  });

  it('returns structured 404 ApiError for unknown routes', async () => {
    const app = createTestApp();
    const res = await app.request('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(apiErrorSchema.safeParse(await res.json()).success).toBe(true);
  });

  it('supports multiple comma-separated CORS origins', async () => {
    const repository = createSqliteRepository(':memory:');
    const app = createApp({
      corsOrigin: 'https://xiey-atelier.edgeone.app,https://xiey.work',
      nodeEnv: 'test',
      adminPassword: 'test-password',
      repository,
    });

    const allowedRes = await app.request('/api/v1/health', {
      headers: { Origin: 'https://xiey-atelier.edgeone.app' },
    });
    expect(allowedRes.headers.get('access-control-allow-origin')).toBe(
      'https://xiey-atelier.edgeone.app',
    );

    const blockedRes = await app.request('/api/v1/health', {
      headers: { Origin: 'https://evil.example' },
    });
    expect(blockedRes.headers.get('access-control-allow-origin')).toBeNull();
  });
});
