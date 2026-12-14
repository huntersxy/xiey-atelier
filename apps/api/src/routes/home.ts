import { type HomeFeed } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createHomeRoute(repository: SiteRepository) {
  return new Hono<{ Variables: RequestIdVariables }>()
    .get('/profile', (c) => c.json(repository.getProfile(), 200))
    .get('/', (c) => {
      const payload: HomeFeed = {
        profile: repository.getProfile(),
        articles: repository.listArticles(),
        gallery: repository.listGallery(),
        projects: repository.listProjects(),
        friends: repository.listFriends(),
        updatedAt: new Date().toISOString(),
      };
      return c.json(payload, 200);
    });
}
