import { describe, expect, it } from 'bun:test';
import {
  adminLoginResponseSchema,
  adminSessionSchema,
  apiErrorSchema,
  articleDetailSchema,
  githubImportResponseSchema,
  githubTokenStatusSchema,
  healthResponseSchema,
  homeFeedSchema,
  uploadedImageResponseSchema,
} from '@xiey/shared';
import { createApp } from '../src/app.ts';
import { createSqliteRepository } from '../src/db/sqlite.ts';
import type { FetchLike } from '../src/lib/github.ts';
import { wrapCdata } from '../src/lib/rss.ts';

function createTestApp(fetchImpl?: FetchLike) {
  const repository = createSqliteRepository(':memory:');
  return createApp({
    corsOrigin: 'http://localhost:5173',
    nodeEnv: 'test',
    adminPassword: 'test-password',
    repository,
    ...(fetchImpl !== undefined ? { fetchImpl } : {}),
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

  it('persists custom logo and homepage images and rejects unsafe image URLs', async () => {
    const app = createTestApp();
    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const badRes = await app.request('/api/v1/admin/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        siteName: 'xiey.dev',
        display: { logoUrl: 'javascript:alert(1)' },
        authorName: 'Xiey',
        role: 'Builder',
        tagline: 'Safe URLs only',
        location: 'Shanghai',
        email: 'hi@xiey.dev',
      }),
    });
    expect(badRes.status).toBe(400);

    const okRes = await app.request('/api/v1/admin/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        siteName: 'xiey.dev',
        display: {
          logoUrl: 'https://cdn.example.com/logo.png',
          heroImageUrl: '/gallery/mist-ridge.jpg',
          heroImageOffsetY: 32,
          notebookImageUrl: '',
          friendsImageUrl: 'https://cdn.example.com/cat.png',
        },
        authorName: 'Xiey',
        role: 'Builder',
        tagline: 'Custom imagery',
        location: 'Shanghai',
        email: 'hi@xiey.dev',
      }),
    });
    expect(okRes.status).toBe(200);

    const homeRes = await app.request('/api/v1/home');
    const feed = homeFeedSchema.parse(await homeRes.json());
    expect(feed.profile.display.logoUrl).toBe('https://cdn.example.com/logo.png');
    expect(feed.profile.display.heroImageUrl).toBe('/gallery/mist-ridge.jpg');
    expect(feed.profile.display.heroImageOffsetY).toBe(32);
    expect(feed.profile.display.notebookImageUrl).toBe('');
    expect(feed.profile.display.friendsImageUrl).toBe('https://cdn.example.com/cat.png');
  });

  it('imports GitHub projects by repo or username with optional token and enforces admin auth', async () => {
    const seenHeaders: Record<string, string | null> = {};
    const mockFetch: FetchLike = (input, init) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const headers = new Headers(init?.headers);
      seenHeaders[url] = headers.get('Authorization');

      if (url === 'https://api.github.com/repos/octocat/hello-world') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              name: 'hello-world',
              full_name: 'octocat/hello-world',
              description: 'My first repository on GitHub!',
              html_url: 'https://github.com/octocat/hello-world',
              homepage: 'https://octocat.github.io/hello-world',
              language: 'TypeScript',
              topics: ['react', 'hono'],
              stargazers_count: 42,
              forks_count: 7,
              fork: false,
              archived: false,
              private: false,
              pushed_at: '2026-12-10T00:00:00Z',
              license: { spdx_id: 'MIT' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (url === 'https://api.github.com/repos/octocat/hello-world/languages') {
        return Promise.resolve(
          new Response(JSON.stringify({ TypeScript: 12000, CSS: 3000 }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }

      if (url === 'https://api.github.com/user') {
        return Promise.resolve(
          new Response(JSON.stringify({ login: 'octocat' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }

      if (url.startsWith('https://api.github.com/user/repos?')) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                name: 'hello-world',
                full_name: 'octocat/hello-world',
                description: 'My first repository on GitHub!',
                html_url: 'https://github.com/octocat/hello-world',
                homepage: '',
                language: 'TypeScript',
                topics: ['bun'],
                stargazers_count: 42,
                forks_count: 7,
                fork: false,
                archived: false,
                private: false,
                pushed_at: '2026-12-10T00:00:00Z',
              },
              {
                name: 'forked-repo',
                full_name: 'octocat/forked-repo',
                description: 'A fork',
                html_url: 'https://github.com/octocat/forked-repo',
                homepage: null,
                language: 'JavaScript',
                topics: [],
                stargazers_count: 1,
                forks_count: 0,
                fork: true,
                archived: false,
                private: false,
                pushed_at: '2026-12-01T00:00:00Z',
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(new Response('Not Found', { status: 404 }));
    };

    const app = createTestApp(mockFetch);

    const unauthRes = await app.request('/api/v1/admin/projects/github-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'octocat/hello-world' }),
    });
    expect(unauthRes.status).toBe(401);

    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const invalidRes = await app.request('/api/v1/admin/projects/github-import', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ source: 'https://evil.example/octocat/hello-world' }),
    });
    expect(invalidRes.status).toBe(400);

    const repoRes = await app.request('/api/v1/admin/projects/github-import', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        source: 'https://github.com/octocat/hello-world',
      }),
    });
    expect(repoRes.status).toBe(200);
    const repoBody = githubImportResponseSchema.parse(await repoRes.json());
    expect(repoBody.mode).toBe('repo');
    expect(repoBody.candidates).toHaveLength(1);
    expect(repoBody.candidates[0]?.project.name).toBe('hello-world');
    expect(repoBody.candidates[0]?.project.liveUrl).toBe('https://octocat.github.io/hello-world');
    expect(repoBody.candidates[0]?.project.techStack).toContain('CSS');
    expect(seenHeaders['https://api.github.com/repos/octocat/hello-world']).toBeNull();

    const userRes = await app.request('/api/v1/admin/projects/github-import', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        source: 'octocat',
        token: 'test-github-token',
      }),
    });
    expect(userRes.status).toBe(200);
    const userBody = githubImportResponseSchema.parse(await userRes.json());
    expect(userBody.mode).toBe('user');
    expect(userBody.candidates).toHaveLength(1);
    expect(seenHeaders['https://api.github.com/user']).toBe('Bearer test-github-token');
  });

  it('manually saves, uses, masks, and deletes encrypted GitHub token', async () => {
    const observedAuthHeaders: (string | null)[] = [];
    const mockFetch: FetchLike = (input, init) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      observedAuthHeaders.push(new Headers(init?.headers).get('Authorization'));

      if (url === 'https://api.github.com/repos/octocat/private-demo') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              name: 'private-demo',
              full_name: 'octocat/private-demo',
              description: 'Private demo repo',
              html_url: 'https://github.com/octocat/private-demo',
              homepage: null,
              language: 'TypeScript',
              topics: [],
              stargazers_count: 3,
              forks_count: 0,
              fork: false,
              archived: false,
              private: true,
              pushed_at: '2026-12-12T00:00:00Z',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response('Not Found', { status: 404 }));
    };

    const app = createTestApp(mockFetch);
    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const initialStatus = githubTokenStatusSchema.parse(
      await (
        await app.request('/api/v1/admin/integrations/github', { headers: authHeaders })
      ).json(),
    );
    expect(initialStatus.configured).toBe(false);

    const saveRes = await app.request('/api/v1/admin/integrations/github', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ token: 'saved-secret-token-9876' }),
    });
    expect(saveRes.status).toBe(200);
    const savedStatus = githubTokenStatusSchema.parse(await saveRes.json());
    expect(savedStatus.configured).toBe(true);
    expect(savedStatus.maskedToken).toBe('••••9876');
    expect(savedStatus.maskedToken).not.toContain('saved-secret');

    const importRes = await app.request('/api/v1/admin/projects/github-import', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ source: 'octocat/private-demo' }),
    });
    expect(importRes.status).toBe(200);
    expect(observedAuthHeaders.length).toBeGreaterThan(0);
    expect(observedAuthHeaders.every((header) => header === 'Bearer saved-secret-token-9876')).toBe(
      true,
    );

    const deleteRes = await app.request('/api/v1/admin/integrations/github', {
      method: 'DELETE',
      headers: authHeaders,
    });
    expect(deleteRes.status).toBe(200);
    const clearedStatus = githubTokenStatusSchema.parse(await deleteRes.json());
    expect(clearedStatus.configured).toBe(false);
    expect(clearedStatus.maskedToken).toBeNull();
  });

  it('uploads and serves valid local images while rejecting unauthenticated or non-image files', async () => {
    const app = createTestApp();
    const token = await loginAsAdmin(app);

    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);

    const unauthForm = new FormData();
    unauthForm.append('file', new File([pngBytes], 'logo.png', { type: 'image/png' }));
    const unauthRes = await app.request('/api/v1/admin/uploads/image', {
      method: 'POST',
      body: unauthForm,
    });
    expect(unauthRes.status).toBe(401);

    const badForm = new FormData();
    badForm.append('file', new File(['<svg><script>alert(1)</script></svg>'], 'evil.svg'));
    const badRes = await app.request('/api/v1/admin/uploads/image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: badForm,
    });
    expect(badRes.status).toBe(400);

    const okForm = new FormData();
    okForm.append('file', new File([pngBytes], 'hero.png', { type: 'image/png' }));
    const uploadRes = await app.request('/api/v1/admin/uploads/image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: okForm,
    });
    expect(uploadRes.status).toBe(201);
    const uploaded = uploadedImageResponseSchema.parse(await uploadRes.json());
    expect(uploaded.url.startsWith('/api/v1/uploads/img-')).toBe(true);
    expect(uploaded.contentType).toBe('image/png');

    const fetchRes = await app.request(uploaded.url);
    expect(fetchRes.status).toBe(200);
    expect(fetchRes.headers.get('content-type')).toBe('image/png');
    expect(fetchRes.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(new Uint8Array(await fetchRes.arrayBuffer())).toEqual(pngBytes);

    const traversalRes = await app.request('/api/v1/uploads/..%2Fpackage.json');
    expect(traversalRes.status).toBe(404);
  });

  it('serves a valid RSS 2.0 feed on /api/v1/rss.xml and /rss.xml using admin-configured siteUrl with ETag caching', async () => {
    const repository = createSqliteRepository(':memory:');
    const app = createApp({
      corsOrigin: 'http://localhost:5173',
      nodeEnv: 'test',
      adminPassword: 'test-password',
      repository,
    });
    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const badSiteUrlRes = await app.request('/api/v1/admin/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        siteName: 'xiey.work',
        display: { siteUrl: 'javascript:alert(1)' },
        authorName: 'Xiey',
        role: 'Builder',
        tagline: 'Safe URLs only',
        location: 'Shanghai',
        email: 'hi@xiey.work',
      }),
    });
    expect(badSiteUrlRes.status).toBe(400);

    const saveSiteUrlRes = await app.request('/api/v1/admin/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        siteName: 'xiey.work',
        display: { siteUrl: 'https://xiey.work/' },
        authorName: 'Xiey',
        role: 'Builder',
        tagline: 'Admin-managed RSS domain',
        location: 'Shanghai',
        email: 'hi@xiey.work',
      }),
    });
    expect(saveSiteUrlRes.status).toBe(200);

    const res = await app.request('/api/v1/rss.xml', {
      headers: { Host: 'evil.example' },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
    expect(res.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    const etag = res.headers.get('etag');
    expect(etag).toBeTruthy();

    const xml = await res.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<link>https://xiey.work/</link>');
    expect(xml).toContain(
      '<atom:link href="https://xiey.work/api/v1/rss.xml" rel="self" type="application/rss+xml" />',
    );
    expect(xml).not.toContain('evil.example');

    const notModifiedRes = await app.request('/api/v1/rss.xml', {
      headers: { 'If-None-Match': etag ?? '' },
    });
    expect(notModifiedRes.status).toBe(304);

    const aliasRes = await app.request('/rss.xml');
    expect(aliasRes.status).toBe(200);
    const aliasXml = await aliasRes.text();
    expect(aliasXml).toContain(
      '<atom:link href="https://xiey.work/rss.xml" rel="self" type="application/rss+xml" />',
    );
  });

  it('syndicates articles, gallery, and projects with filtering and safe XML/CDATA escaping', async () => {
    const repository = createSqliteRepository(':memory:');
    const app = createApp({
      corsOrigin: 'https://xiey.work',
      nodeEnv: 'test',
      adminPassword: 'test-password',
      repository,
    });
    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    await app.request('/api/v1/admin/profile', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        siteName: 'Xiey & Friends',
        display: { logoUrl: '/art/logo.png' },
        authorName: 'Xiey',
        role: 'Builder',
        tagline: 'Notes <Engineering> & Art',
        location: 'Shanghai',
        email: 'hi@xiey.work',
      }),
    });

    await app.request('/api/v1/admin/articles', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'rss-launch',
        title: 'RSS <Feed> & Syndication',
        excerpt: 'Syndicate articles & site updates safely.',
        category: '工程',
        tags: ['RSS', 'Hono'],
        publishedAt: '2026-12-14',
        readingMinutes: 5,
        featured: true,
        sections: [
          {
            id: 'intro',
            heading: '设计 & 安全',
            paragraphs: [
              'Safe [docs](https://xiey.work/docs) and blocked [xss](javascript:alert(1)).',
              'Escape CDATA end ]]> safely and render `inline` **bold**.',
            ],
          },
        ],
      }),
    });

    await app.request('/api/v1/admin/gallery', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: '雾岭晨光',
        caption: '清晨山谷薄雾',
        location: 'Hangzhou',
        takenAt: '2026-12-12',
        category: 'landscape',
        aspect: 'landscape',
        imageUrl: '/gallery/mist.jpg',
        cameraNote: 'GR IIIx',
      }),
    });

    await app.request('/api/v1/admin/projects', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'xiey-rss',
        tagline: 'RSS syndication engine',
        description: 'Zero-dependency RSS 2.0 generator.',
        year: 2026,
        status: 'shipped',
        techStack: ['Hono', 'TypeScript'],
        highlights: ['Validates query params', 'Escapes XML & CDATA'],
        repoUrl: 'https://github.com/example/xiey-rss',
      }),
    });

    const fullRes = await app.request('/api/v1/rss.xml');
    expect(fullRes.status).toBe(200);
    const fullXml = await fullRes.text();
    expect(fullXml).toContain('<title>Xiey &amp; Friends</title>');
    expect(fullXml).toContain('<description>Notes &lt;Engineering&gt; &amp; Art</description>');
    expect(fullXml).toContain('<url>https://xiey.work/art/logo.png</url>');
    expect(fullXml).toContain('<title>RSS &lt;Feed&gt; &amp; Syndication</title>');
    expect(fullXml).toContain('<link>https://xiey.work/articles/rss-launch</link>');
    expect(fullXml).toContain('<a href="https://xiey.work/docs">docs</a>');
    expect(fullXml).not.toContain('javascript:alert(1)');
    expect(fullXml).toContain(']]&gt;');
    expect(wrapCdata('safe ]]> breakout')).toBe('<![CDATA[safe ]]]]><![CDATA[> breakout]]>');
    expect(fullXml).toContain('<title>[画廊] 雾岭晨光</title>');
    expect(fullXml).toContain('https://xiey.work/gallery/mist.jpg');
    expect(fullXml).toContain('<title>[项目] xiey-rss — RSS syndication engine</title>');
    expect(fullXml).toContain('<link>https://github.com/example/xiey-rss</link>');

    const articlesOnlyRes = await app.request('/api/v1/rss.xml?type=articles&tag=Hono&limit=5');
    expect(articlesOnlyRes.status).toBe(200);
    const articlesOnlyXml = await articlesOnlyRes.text();
    expect(articlesOnlyXml).toContain('<title>RSS &lt;Feed&gt; &amp; Syndication</title>');
    expect(articlesOnlyXml).not.toContain('[画廊]');
    expect(articlesOnlyXml).not.toContain('[项目]');
    expect(articlesOnlyXml).toContain('type=articles&amp;tag=Hono&amp;limit=5');

    const badTypeRes = await app.request('/api/v1/rss.xml?type=invalid');
    expect(badTypeRes.status).toBe(400);
    expect(apiErrorSchema.safeParse(await badTypeRes.json()).success).toBe(true);

    const badLimitRes = await app.request('/api/v1/rss.xml?limit=999');
    expect(badLimitRes.status).toBe(400);
    expect(apiErrorSchema.safeParse(await badLimitRes.json()).success).toBe(true);
  });

  it('serves ETag/304 conditional responses, invalidates caches on writes, compresses JSON, and preserves article prev/next navigation', async () => {
    const repository = createSqliteRepository(':memory:');
    const app = createApp({
      corsOrigin: 'http://localhost:5173',
      nodeEnv: 'test',
      adminPassword: 'test-password',
      repository,
    });
    const token = await loginAsAdmin(app);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const firstHome = await app.request('/api/v1/home');
    expect(firstHome.status).toBe(200);
    const homeEtag1 = firstHome.headers.get('etag');
    expect(homeEtag1).toBeTruthy();
    expect(firstHome.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');

    const cachedHome = await app.request('/api/v1/home', {
      headers: { 'If-None-Match': homeEtag1 ?? '' },
    });
    expect(cachedHome.status).toBe(304);

    // Gzip compression on public JSON responses
    const gzipHome = await app.request('/api/v1/home', {
      headers: { 'Accept-Encoding': 'gzip' },
    });
    expect(gzipHome.status).toBe(200);
    expect(gzipHome.headers.get('content-encoding')).toBe('gzip');

    // Create two articles and verify cache invalidation + prev/next order
    const art1Res = await app.request('/api/v1/admin/articles', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'older-post',
        title: 'Older Post',
        excerpt: 'First post',
        category: '工程',
        tags: ['perf'],
        publishedAt: '2026-12-10',
        readingMinutes: 3,
        featured: false,
        sections: [{ id: 's1', heading: 'Intro', paragraphs: ['Hello older'] }],
      }),
    });
    expect(art1Res.status).toBe(201);

    const art2Res = await app.request('/api/v1/admin/articles', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'newer-post',
        title: 'Newer Post',
        excerpt: 'Second post',
        category: '工程',
        tags: ['perf'],
        publishedAt: '2026-12-12',
        readingMinutes: 4,
        featured: true,
        sections: [{ id: 's1', heading: 'Intro', paragraphs: ['Hello newer'] }],
      }),
    });
    expect(art2Res.status).toBe(201);

    // Old ETag must now be invalidated and return fresh 200 with updated articles
    const refreshedHome = await app.request('/api/v1/home', {
      headers: { 'If-None-Match': homeEtag1 ?? '' },
    });
    expect(refreshedHome.status).toBe(200);
    const homeEtag2 = refreshedHome.headers.get('etag');
    expect(homeEtag2).toBeTruthy();
    expect(homeEtag2).not.toBe(homeEtag1);
    const homeBody = homeFeedSchema.parse(await refreshedHome.json());
    expect(homeBody.articles.map((a) => a.slug)).toEqual(['newer-post', 'older-post']);

    // Indexed slug lookup preserves prev/next navigation
    const olderDetailRes = await app.request('/api/v1/articles/older-post');
    expect(olderDetailRes.status).toBe(200);
    const olderDetail = (await olderDetailRes.json()) as {
      prev: { slug: string } | null;
      next: { slug: string } | null;
    };
    expect(olderDetail.prev?.slug).toBe('newer-post');
    expect(olderDetail.next).toBeNull();

    // Upload ETag / 304 and compression skip on binary images
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const form = new FormData();
    form.append('file', new File([pngBytes], 'perf.png', { type: 'image/png' }));
    const uploadRes = await app.request('/api/v1/admin/uploads/image', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    expect(uploadRes.status).toBe(201);
    const uploaded = uploadedImageResponseSchema.parse(await uploadRes.json());

    const imgRes = await app.request(uploaded.url, {
      headers: { 'Accept-Encoding': 'gzip' },
    });
    expect(imgRes.status).toBe(200);
    expect(imgRes.headers.get('content-encoding')).toBeNull();
    const imgEtag = imgRes.headers.get('etag');
    expect(imgEtag).toBeTruthy();

    const img304Res = await app.request(uploaded.url, {
      headers: { 'If-None-Match': imgEtag ?? '' },
    });
    expect(img304Res.status).toBe(304);
  });
});
