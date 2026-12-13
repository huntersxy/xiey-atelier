import { zValidator } from '@hono/zod-validator';
import {
  type ApiError,
  type SiteOverview,
  type SiteSection,
  siteSectionQuerySchema,
} from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';

const SITE_SECTIONS: readonly SiteSection[] = [
  {
    id: 'writing',
    title: 'Writing',
    summary: 'Long-form essays, reflections, and technical deep dives.',
    path: '/writing',
    status: 'planned',
  },
  {
    id: 'projects',
    title: 'Projects',
    summary: 'Selected builds, open-source work, and case studies.',
    path: '/projects',
    status: 'planned',
  },
  {
    id: 'notes',
    title: 'Notes',
    summary: 'Digital garden snippets, reading notes, and quick references.',
    path: '/notes',
    status: 'planned',
  },
  {
    id: 'lab',
    title: 'Lab',
    summary: 'Interactive tools, visual experiments, and playful prototypes.',
    path: '/lab',
    status: 'active',
  },
];

export const siteRoute = new Hono<{ Variables: RequestIdVariables }>()
  .get('/overview', (c) => {
    const payload: SiteOverview = {
      siteName: 'xiey',
      tagline: 'Modular personal space for writing, projects, notes, and experiments.',
      sections: [...SITE_SECTIONS],
      updatedAt: new Date().toISOString(),
    };
    return c.json(payload, 200);
  })
  .get(
    '/sections',
    zValidator('query', siteSectionQuerySchema, (result, c) => {
      if (!result.success) {
        const errorBody: ApiError = {
          code: 'VALIDATION_ERROR',
          message: result.error.issues
            .map((issue) => `${issue.path.join('.') || 'query'}: ${issue.message}`)
            .join('; '),
          requestId: c.get('requestId'),
        };
        return c.json(errorBody, 400);
      }
      return undefined;
    }),
    (c) => {
      const { status } = c.req.valid('query');
      const items =
        status === undefined
          ? [...SITE_SECTIONS]
          : SITE_SECTIONS.filter((section) => section.status === status);
      return c.json({ sections: items }, 200);
    },
  );
