import { type AppType } from '@xiey/api/app';
import { hc } from 'hono/client';
import { env } from '@/env';

const baseUrl = env.VITE_API_BASE_URL === '' ? '/' : env.VITE_API_BASE_URL;

export const apiClient = hc<AppType>(baseUrl);

export function resolveMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (trimmed === '') {
    return '';
  }
  if (trimmed.startsWith('/api/') && env.VITE_API_BASE_URL !== '') {
    return `${env.VITE_API_BASE_URL.replace(/\/$/, '')}${trimmed}`;
  }
  return trimmed;
}
