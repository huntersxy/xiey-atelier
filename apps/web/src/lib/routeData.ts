import {
  articleDetailSchema,
  healthResponseSchema,
  homeFeedSchema,
  type ArticleDetail,
  type HomeFeed,
} from '@xiey/shared';
import { apiClient } from '@/lib/api';

export type HomeLoadResult =
  | { readonly status: 'ready'; readonly feed: HomeFeed }
  | { readonly status: 'error'; readonly message: string };

export type ArticleLoadResult =
  | { readonly status: 'ready'; readonly article: ArticleDetail }
  | { readonly status: 'not_found' }
  | { readonly status: 'error'; readonly message: string };

const HOME_CACHE_TTL_MS = 15_000;
const ARTICLE_CACHE_TTL_MS = 30_000;

interface CacheEntry<T> {
  readonly data: T;
  readonly expiresAt: number;
}

let homeCache: CacheEntry<HomeFeed> | null = null;
const articleCache = new Map<string, CacheEntry<ArticleDetail>>();

export function invalidateRouteDataCache(): void {
  homeCache = null;
  articleCache.clear();
}

function assertHttpOk(response: Response): void {
  if (!response.ok) {
    throw new Error(`API returned HTTP ${String(response.status)}`);
  }
}

export async function loadHomeData(signal?: AbortSignal): Promise<HomeLoadResult> {
  if (homeCache !== null && homeCache.expiresAt > Date.now()) {
    return { status: 'ready', feed: homeCache.data };
  }

  try {
    const init = signal !== undefined ? { signal } : undefined;
    const [homeRes, healthRes] = await Promise.all([
      apiClient.api.v1.home.$get(undefined, init !== undefined ? { init } : undefined),
      apiClient.api.v1.health.$get(undefined, init !== undefined ? { init } : undefined),
    ]);

    assertHttpOk(homeRes);
    assertHttpOk(healthRes);

    const [homeRaw, healthRaw]: [unknown, unknown] = await Promise.all([
      homeRes.json(),
      healthRes.json(),
    ]);

    const feed = homeFeedSchema.parse(homeRaw);
    healthResponseSchema.parse(healthRaw);

    homeCache = { data: feed, expiresAt: Date.now() + HOME_CACHE_TTL_MS };
    return { status: 'ready', feed };
  } catch (error: unknown) {
    if (signal?.aborted === true) {
      throw error;
    }
    const message = error instanceof Error ? error.message : '无法连接后端 API 服务';
    return { status: 'error', message };
  }
}

export async function loadArticleData(
  slug: string,
  signal?: AbortSignal,
): Promise<ArticleLoadResult> {
  const cached = articleCache.get(slug);
  if (cached !== undefined && cached.expiresAt > Date.now()) {
    return { status: 'ready', article: cached.data };
  }

  try {
    const init = signal !== undefined ? { signal } : undefined;
    const res = await apiClient.api.v1.articles[':slug'].$get(
      { param: { slug } },
      init !== undefined ? { init } : undefined,
    );

    const httpStatus: number = res.status;
    if (httpStatus === 404) {
      articleCache.delete(slug);
      return { status: 'not_found' };
    }
    if (httpStatus < 200 || httpStatus >= 300) {
      throw new Error(`API returned HTTP ${String(httpStatus)}`);
    }

    const raw: unknown = await res.json();
    const article = articleDetailSchema.parse(raw);
    articleCache.set(slug, { data: article, expiresAt: Date.now() + ARTICLE_CACHE_TTL_MS });
    return { status: 'ready', article };
  } catch (error: unknown) {
    if (signal?.aborted === true) {
      throw error;
    }
    const message = error instanceof Error ? error.message : '加载文章失败';
    return { status: 'error', message };
  }
}
