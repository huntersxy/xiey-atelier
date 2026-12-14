import {
  type AdminLoginResponse,
  adminLoginResponseSchema,
  type AdminSession,
  adminSessionSchema,
  apiErrorSchema,
  type ArticleInput,
  type ArticleRecord,
  articleRecordSchema,
  type FriendLink,
  type FriendLinkInput,
  friendLinkSchema,
  type GalleryItem,
  type GalleryItemInput,
  galleryItemSchema,
  type GithubImportRequest,
  type GithubImportResponse,
  githubImportResponseSchema,
  type GithubTokenStatus,
  githubTokenStatusSchema,
  type HomeFeed,
  homeFeedSchema,
  type ProjectItem,
  type ProjectItemInput,
  projectItemSchema,
  type SiteProfile,
  siteProfileSchema,
  type UploadedImageResponse,
  uploadedImageResponseSchema,
} from '@xiey/shared';
import { z } from 'zod';
import { env } from '@/env';

const TOKEN_STORAGE_KEY = 'xiey_admin_token';

function apiUrl(path: string): string {
  const base = env.VITE_API_BASE_URL.replace(/\/$/, '');
  return `${base}${path}`;
}

export function getStoredAdminToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredAdminToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export class AdminApiError extends Error {
  public readonly status: number;

  public constructor(status: number, message: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  schema: z.ZodType<T>,
  options: {
    readonly method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    readonly token?: string;
    readonly body?: unknown;
  } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token !== undefined) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(apiUrl(path), {
    method: options.method ?? 'GET',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const raw: unknown = await res.json();
  if (!res.ok) {
    const parsedErr = apiErrorSchema.safeParse(raw);
    const message = parsedErr.success ? parsedErr.data.message : `HTTP ${String(res.status)}`;
    throw new AdminApiError(res.status, message);
  }

  return schema.parse(raw);
}

export const adminApi = {
  login(password: string): Promise<AdminLoginResponse> {
    return requestJson('/api/v1/admin/login', adminLoginResponseSchema, {
      method: 'POST',
      body: { password },
    });
  },

  checkSession(token: string): Promise<AdminSession> {
    return requestJson('/api/v1/admin/session', adminSessionSchema, { token });
  },

  logout(token: string): Promise<{ ok: boolean }> {
    return requestJson('/api/v1/admin/logout', z.object({ ok: z.boolean() }), {
      method: 'POST',
      token,
    });
  },

  getHomeFeed(): Promise<HomeFeed> {
    return requestJson('/api/v1/home', homeFeedSchema);
  },

  updateProfile(token: string, input: SiteProfile): Promise<{ profile: SiteProfile }> {
    return requestJson('/api/v1/admin/profile', z.object({ profile: siteProfileSchema }), {
      method: 'PUT',
      token,
      body: input,
    });
  },

  listArticles(token: string): Promise<{ articles: ArticleRecord[] }> {
    return requestJson(
      '/api/v1/admin/articles',
      z.object({ articles: z.array(articleRecordSchema) }),
      { token },
    );
  },

  createArticle(token: string, input: ArticleInput): Promise<{ article: ArticleRecord }> {
    return requestJson('/api/v1/admin/articles', z.object({ article: articleRecordSchema }), {
      method: 'POST',
      token,
      body: input,
    });
  },

  updateArticle(
    token: string,
    id: string,
    input: ArticleInput,
  ): Promise<{ article: ArticleRecord }> {
    return requestJson(
      `/api/v1/admin/articles/${encodeURIComponent(id)}`,
      z.object({ article: articleRecordSchema }),
      {
        method: 'PUT',
        token,
        body: input,
      },
    );
  },

  deleteArticle(token: string, id: string): Promise<{ deleted: boolean; id: string }> {
    return requestJson(
      `/api/v1/admin/articles/${encodeURIComponent(id)}`,
      z.object({ deleted: z.boolean(), id: z.string() }),
      {
        method: 'DELETE',
        token,
      },
    );
  },

  createGalleryItem(token: string, input: GalleryItemInput): Promise<{ item: GalleryItem }> {
    return requestJson('/api/v1/admin/gallery', z.object({ item: galleryItemSchema }), {
      method: 'POST',
      token,
      body: input,
    });
  },

  updateGalleryItem(
    token: string,
    id: string,
    input: GalleryItemInput,
  ): Promise<{ item: GalleryItem }> {
    return requestJson(
      `/api/v1/admin/gallery/${encodeURIComponent(id)}`,
      z.object({ item: galleryItemSchema }),
      {
        method: 'PUT',
        token,
        body: input,
      },
    );
  },

  deleteGalleryItem(token: string, id: string): Promise<{ deleted: boolean; id: string }> {
    return requestJson(
      `/api/v1/admin/gallery/${encodeURIComponent(id)}`,
      z.object({ deleted: z.boolean(), id: z.string() }),
      {
        method: 'DELETE',
        token,
      },
    );
  },

  createProject(token: string, input: ProjectItemInput): Promise<{ project: ProjectItem }> {
    return requestJson('/api/v1/admin/projects', z.object({ project: projectItemSchema }), {
      method: 'POST',
      token,
      body: input,
    });
  },

  importGithubProjects(token: string, input: GithubImportRequest): Promise<GithubImportResponse> {
    return requestJson('/api/v1/admin/projects/github-import', githubImportResponseSchema, {
      method: 'POST',
      token,
      body: input,
    });
  },

  getGithubTokenStatus(token: string): Promise<GithubTokenStatus> {
    return requestJson('/api/v1/admin/integrations/github', githubTokenStatusSchema, { token });
  },

  saveGithubToken(token: string, githubToken: string): Promise<GithubTokenStatus> {
    return requestJson('/api/v1/admin/integrations/github', githubTokenStatusSchema, {
      method: 'PUT',
      token,
      body: { token: githubToken },
    });
  },

  deleteGithubToken(token: string): Promise<GithubTokenStatus> {
    return requestJson('/api/v1/admin/integrations/github', githubTokenStatusSchema, {
      method: 'DELETE',
      token,
    });
  },

  async uploadImage(token: string, file: File): Promise<UploadedImageResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(apiUrl('/api/v1/admin/uploads/image'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const raw: unknown = await res.json();
    if (!res.ok) {
      const parsedErr = apiErrorSchema.safeParse(raw);
      const message = parsedErr.success ? parsedErr.data.message : `HTTP ${String(res.status)}`;
      throw new AdminApiError(res.status, message);
    }
    return uploadedImageResponseSchema.parse(raw);
  },

  updateProject(
    token: string,
    id: string,
    input: ProjectItemInput,
  ): Promise<{ project: ProjectItem }> {
    return requestJson(
      `/api/v1/admin/projects/${encodeURIComponent(id)}`,
      z.object({ project: projectItemSchema }),
      {
        method: 'PUT',
        token,
        body: input,
      },
    );
  },

  deleteProject(token: string, id: string): Promise<{ deleted: boolean; id: string }> {
    return requestJson(
      `/api/v1/admin/projects/${encodeURIComponent(id)}`,
      z.object({ deleted: z.boolean(), id: z.string() }),
      {
        method: 'DELETE',
        token,
      },
    );
  },

  createFriend(token: string, input: FriendLinkInput): Promise<{ friend: FriendLink }> {
    return requestJson('/api/v1/admin/friends', z.object({ friend: friendLinkSchema }), {
      method: 'POST',
      token,
      body: input,
    });
  },

  updateFriend(token: string, id: string, input: FriendLinkInput): Promise<{ friend: FriendLink }> {
    return requestJson(
      `/api/v1/admin/friends/${encodeURIComponent(id)}`,
      z.object({ friend: friendLinkSchema }),
      {
        method: 'PUT',
        token,
        body: input,
      },
    );
  },

  deleteFriend(token: string, id: string): Promise<{ deleted: boolean; id: string }> {
    return requestJson(
      `/api/v1/admin/friends/${encodeURIComponent(id)}`,
      z.object({ deleted: z.boolean(), id: z.string() }),
      {
        method: 'DELETE',
        token,
      },
    );
  },
};
