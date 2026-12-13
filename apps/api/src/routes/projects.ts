import { projectsQuerySchema } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';
import { validateRequest } from '../lib/validation.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createProjectsRoute(repository: SiteRepository) {
  return new Hono<{ Variables: RequestIdVariables }>().get(
    '/',
    validateRequest('query', projectsQuerySchema),
    (c) => {
      const { status } = c.req.valid('query');
      return c.json({ projects: repository.listProjects(status) }, 200);
    },
  );
}
