import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import type { SiteRepository } from '../db/repository.ts';

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createFriendsRoute(repository: SiteRepository) {
  return new Hono<{ Variables: RequestIdVariables }>().get('/', (c) => {
    return c.json({ friends: repository.listFriends() }, 200);
  });
}
