import { galleryQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';
import { validateRequest } from '../lib/validation.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createGalleryRoute(repository: SiteRepository) {
  return new Hono<{ Variables: RequestIdVariables }>().get(
    '/',
    validateRequest('query', galleryQuerySchema),
    (c) => {
      const { category } = c.req.valid('query');
      return c.json({ gallery: repository.listGallery(category) }, 200);
    },
  );
}
