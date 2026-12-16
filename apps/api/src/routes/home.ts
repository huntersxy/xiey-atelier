import { type HomeFeed } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createHomeRoute(repository: SiteRepository) {
  let cachedVersion = -1;
  let cachedFeed: HomeFeed | null = null;

  return new Hono<{ Variables: RequestIdVariables }>()
    .get('/profile', (c) => c.json(repository.getProfile(), 200))
    .get('/', (c) => {
      const version = repository.getDataVersion();
      if (cachedFeed === null || cachedVersion !== version) {
        cachedFeed = {
          profile: repository.getProfile(),
          articles: repository.listArticles(),
          gallery: repository.listGallery(),
          projects: repository.listProjects(),
          friends: repository.listFriends(),
          updatedAt: repository.getLastUpdatedAt(),
        };
        cachedVersion = version;
      }
      return c.json(cachedFeed, 200);
    });
}
