import { zValidator } from '@hono/zod-validator';
import { type ApiError, articlesQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import { ARTICLES_DATA, toArticleSummary } from '../data/content.ts';

export const articlesRoute = new Hono<{ Variables: RequestIdVariables }>()
  .get(
    '/',
    zValidator('query', articlesQuerySchema, (result, c) => {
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
      const { tag } = c.req.valid('query');
      const items =
        tag === undefined
          ? ARTICLES_DATA
          : ARTICLES_DATA.filter((article) => article.tags.includes(tag));
      return c.json({ articles: items.map(toArticleSummary) }, 200);
    },
  )
  .get('/:slug', (c) => {
    const slug = c.req.param('slug');
    const found = ARTICLES_DATA.find((article) => article.slug === slug);
    if (found === undefined) {
      const body: ApiError = {
        code: 'ARTICLE_NOT_FOUND',
        message: `Article "${slug}" not found.`,
        requestId: c.get('requestId'),
      };
      return c.json(body, 404);
    }
    return c.json(found, 200);
  });
