import { articlesQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';
import { apiErrorBody, validateRequest } from '../lib/validation.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createArticlesRoute(repository: SiteRepository) {
  return new Hono<{ Variables: RequestIdVariables }>()
    .get('/', validateRequest('query', articlesQuerySchema), (c) => {
      const { tag } = c.req.valid('query');
      return c.json({ articles: repository.listArticles(tag) }, 200);
    })
    .get('/:slug', (c) => {
      const slug = c.req.param('slug');
      const found = repository.getArticleBySlug(slug);
      if (found === undefined) {
        return c.json(apiErrorBody(c, 'ARTICLE_NOT_FOUND', `Article "${slug}" not found.`), 404);
      }
      return c.json(found, 200);
    });
}
