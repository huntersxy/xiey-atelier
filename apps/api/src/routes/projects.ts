import { zValidator } from '@hono/zod-validator';
import { type ApiError, projectsQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import { PROJECTS_DATA } from '../data/content.ts';

export const projectsRoute = new Hono<{ Variables: RequestIdVariables }>().get(
  '/',
  zValidator('query', projectsQuerySchema, (result, c) => {
    if (!result.success) {
      const body: ApiError = {
        code: 'VALIDATION_ERROR',
        message: result.error.issues
          .map((issue) => `${issue.path.join('.') || 'query'}: ${issue.message}`)
          .join('; '),
        requestId: c.get('requestId'),
      };
      return c.json(body, 400);
    }
    return undefined;
  }),
  (c) => {
    const { status } = c.req.valid('query');
    const items =
      status === undefined
        ? [...PROJECTS_DATA]
        : PROJECTS_DATA.filter((item) => item.status === status);
    return c.json({ projects: items }, 200);
  },
);
