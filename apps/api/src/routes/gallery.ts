import { zValidator } from '@hono/zod-validator';
import { type ApiError, galleryQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import { GALLERY_DATA } from '../data/content.ts';

export const galleryRoute = new Hono<{ Variables: RequestIdVariables }>().get(
  '/',
  zValidator('query', galleryQuerySchema, (result, c) => {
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
    const { category } = c.req.valid('query');
    const items =
      category === undefined
        ? [...GALLERY_DATA]
        : GALLERY_DATA.filter((item) => item.category === category);
    return c.json({ gallery: items }, 200);
  },
);
