import { type AppType } from '@xiey/api/app';
import { hc } from 'hono/client';
import { env } from '@/env';

const baseUrl = env.VITE_API_BASE_URL === '' ? '/' : env.VITE_API_BASE_URL;

export const apiClient = hc<AppType>(baseUrl);
