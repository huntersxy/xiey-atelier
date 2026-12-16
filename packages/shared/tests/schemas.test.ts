import { describe, expect, it } from 'bun:test';
import {
  articleDetailSchema,
  galleryItemInputSchema,
  galleryQuerySchema,
  healthResponseSchema,
  homeFeedSchema,
  projectsQuerySchema,
} from '../src/index.ts';

describe('@xiey/shared schemas', () => {
  it('accepts a valid complete home feed payload', () => {
    const parsed = homeFeedSchema.safeParse({
      profile: {
        siteName: 'xiey.site',
        authorName: 'Xiey',
        role: 'Full-Stack Builder & Visual Tinkerer',
        tagline: '记录工程实践、影像切片、独立项目与志同道合的朋友们。',
        location: 'Shanghai, CN',
        email: 'hello@xiey.site',
      },
      articles: [
        {
          id: 'art-1',
          slug: 'strict-typescript-monorepo',
          title: '用强约束 TypeScript 与 Hono 搭建个人站点',
          excerpt: '把编译期类型检查、运行时 Zod 校验与端到端 RPC 串成一条闭环。',
          category: '工程',
          tags: ['TypeScript', 'Hono'],
          publishedAt: '2026-12-10',
          readingMinutes: 6,
          featured: true,
        },
      ],
      gallery: [
        {
          id: 'gal-1',
          title: '晨雾山脊',
          caption: '日出前二十分钟的冷暖过渡。',
          location: '浙西山脊',
          takenAt: '2026-11-18',
          category: 'landscape',
          aspect: 'landscape',
          imageUrl: '/gallery/mist-ridge.svg',
          cameraNote: '35mm · f/4 · ISO 200',
        },
      ],
      projects: [
        {
          id: 'prj-1',
          name: 'xiey.site',
          tagline: '模块化强约束个人主页',
          description: '基于 React 19、Hono 与 Bun 构建的端到端类型安全个人站点。',
          year: 2026,
          status: 'active',
          techStack: ['React 19', 'Hono', 'Bun', 'Tailwind v4'],
          highlights: ['全链路 Hono RPC 类型推断', 'ESLint 9 类型感知零警告'],
          repoUrl: 'https://github.com/example/xiey-site',
        },
      ],
      friends: [
        {
          id: 'frd-1',
          name: 'Lin Studio',
          handle: '@linstudio',
          bio: '关注设计系统、排版细节与交互实验。',
          url: 'https://example.com/lin',
          initials: 'LS',
          tags: ['Design', 'Web'],
        },
      ],
      updatedAt: '2026-12-13T00:00:00.000Z',
    });

    expect(parsed.success).toBe(true);
  });

  it('rejects malformed article slug', () => {
    const parsed = articleDetailSchema.safeParse({
      id: 'art-bad',
      slug: 'Bad Slug!',
      title: 'Test',
      excerpt: 'Test',
      category: '工程',
      tags: ['TS'],
      publishedAt: '2026-12-10',
      readingMinutes: 3,
      featured: false,
      sections: [{ id: 'intro', heading: 'Intro', paragraphs: ['Hello'] }],
      prev: null,
      next: null,
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects invalid gallery category and project status', () => {
    expect(galleryQuerySchema.safeParse({ category: 'unknown' }).success).toBe(false);
    expect(projectsQuerySchema.safeParse({ status: 'paused' }).success).toBe(false);
  });

  it('accepts image-only gallery items with empty optional fields and new categories', () => {
    const minimal = galleryItemInputSchema.safeParse({
      title: '',
      caption: '',
      location: '',
      takenAt: '2026-12-15',
      category: 'game',
      aspect: 'landscape',
      imageUrl: '/api/v1/uploads/img-test.webp',
      cameraNote: '',
    });
    expect(minimal.success).toBe(true);

    const defaulted = galleryItemInputSchema.safeParse({
      takenAt: '2026-12-15',
      imageUrl: '/api/v1/uploads/img-ai.webp',
    });
    expect(defaulted.success).toBe(true);
    if (defaulted.success) {
      expect(defaulted.data.category).toBe('other');
      expect(defaulted.data.title).toBe('');
      expect(defaulted.data.location).toBe('');
      expect(defaulted.data.cameraNote).toBe('');
    }
  });

  it('rejects negative uptime in health response', () => {
    const parsed = healthResponseSchema.safeParse({
      status: 'ok',
      service: '@xiey/api',
      timestamp: '2026-12-13T00:00:00.000Z',
      uptimeSeconds: -1,
    });
    expect(parsed.success).toBe(false);
  });
});
