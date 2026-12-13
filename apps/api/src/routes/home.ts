import { type HomeFeed } from '@xiey/shared';
import { Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import {
  ARTICLES_DATA,
  FRIENDS_DATA,
  GALLERY_DATA,
  PROJECTS_DATA,
  SITE_PROFILE,
  toArticleSummary,
} from '../data/content.ts';

export const homeRoute = new Hono<{ Variables: RequestIdVariables }>().get('/', (c) => {
  const payload: HomeFeed = {
    profile: SITE_PROFILE,
    articles: ARTICLES_DATA.map(toArticleSummary),
    gallery: [...GALLERY_DATA],
    projects: [...PROJECTS_DATA],
    friends: [...FRIENDS_DATA],
    updatedAt: new Date().toISOString(),
  };
  return c.json(payload, 200);
});
