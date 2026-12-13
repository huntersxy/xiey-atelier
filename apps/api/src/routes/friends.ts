import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import { FRIENDS_DATA } from '../data/content.ts';

export const friendsRoute = new Hono<{ Variables: RequestIdVariables }>().get('/', (c) => {
  return c.json({ friends: [...FRIENDS_DATA] }, 200);
});
