import {
  adminLoginRequestSchema,
  type AdminLoginResponse,
  type AdminSession,
  articleInputSchema,
  friendLinkInputSchema,
  galleryItemInputSchema,
  githubImportRequestSchema,
  githubTokenSaveRequestSchema,
  type GithubTokenStatus,
  projectItemInputSchema,
  siteProfileSchema,
} from '@xiey/shared';
import { type Context, Hono } from 'hono';
import type { RequestIdVariables } from 'hono/request-id';
import { ConflictError, type SiteRepository } from '../db/repository.ts';
import { fetchGithubProjectCandidates, type FetchLike, GithubImportError } from '../lib/github.ts';
import { decryptSecret, encryptSecret, maskSecret } from '../lib/secretBox.ts';
import { type UploadStorage, UploadValidationError } from '../lib/uploads.ts';
import { apiErrorBody, validateRequest } from '../lib/validation.ts';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const GITHUB_TOKEN_SECRET_KEY = 'github_token';

function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i += 1) {
    const byteA = bytesA[i] ?? 0;
    const byteB = bytesB[i] ?? 0;
    diff |= byteA ^ byteB;
  }
  return diff === 0;
}

function extractBearerToken(c: Context<{ Variables: RequestIdVariables }>): string | undefined {
  const authHeader = c.req.header('Authorization');
  if (authHeader === undefined) {
    return undefined;
  }
  const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
  return match?.[1];
}

function generateSessionToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
export function createAdminRoute(
  repository: SiteRepository,
  adminPassword: string,
  uploadStorage: UploadStorage,
  fetchImpl?: FetchLike,
) {
  const app = new Hono<{ Variables: RequestIdVariables }>();

  const readSavedGithubToken = async (): Promise<
    | {
        readonly token: string;
        readonly updatedAt: string;
      }
    | undefined
  > => {
    const record = repository.getSecret(GITHUB_TOKEN_SECRET_KEY);
    if (record === undefined) {
      return undefined;
    }
    const decrypted = await decryptSecret(record.value, adminPassword);
    if (decrypted === undefined || decrypted === '') {
      return undefined;
    }
    return { token: decrypted, updatedAt: record.updatedAt };
  };

  const SESSION_PURGE_INTERVAL_MS = 5 * 60 * 1000;

  let lastSessionPurgeAtMs = 0;

  const maybePurgeExpiredSessions = (nowMs: number, nowIso: string): void => {
    if (nowMs - lastSessionPurgeAtMs >= SESSION_PURGE_INTERVAL_MS) {
      lastSessionPurgeAtMs = nowMs;
      repository.purgeExpiredSessions(nowIso);
    }
  };

  const requireAdmin = async (
    c: Context<{ Variables: RequestIdVariables }>,
    next: () => Promise<void>,
  ) => {
    const token = extractBearerToken(c);
    if (token === undefined) {
      return c.json(apiErrorBody(c, 'UNAUTHORIZED', 'Missing admin authorization token.'), 401);
    }
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    maybePurgeExpiredSessions(nowMs, nowIso);
    const session = repository.findSession(token);
    if (session === undefined || session.expiresAt <= nowIso) {
      return c.json(apiErrorBody(c, 'UNAUTHORIZED', 'Invalid or expired admin session.'), 401);
    }
    await next();
    return undefined;
  };

  return app
    .post('/login', validateRequest('json', adminLoginRequestSchema), (c) => {
      const { password } = c.req.valid('json');
      if (!constantTimeEqual(password, adminPassword)) {
        return c.json(apiErrorBody(c, 'UNAUTHORIZED', 'Invalid admin password.'), 401);
      }

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      lastSessionPurgeAtMs = nowMs;
      repository.purgeExpiredSessions(nowIso);
      const token = generateSessionToken();
      const expiresAt = new Date(nowMs + SESSION_TTL_MS).toISOString();
      repository.createSession(token, expiresAt);

      const body: AdminLoginResponse = { token, expiresAt };
      return c.json(body, 200);
    })
    .get('/session', (c) => {
      const token = extractBearerToken(c);
      if (token === undefined) {
        const body: AdminSession = { authenticated: false };
        return c.json(body, 200);
      }
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      maybePurgeExpiredSessions(nowMs, nowIso);
      const session = repository.findSession(token);
      if (session === undefined || session.expiresAt <= nowIso) {
        const body: AdminSession = { authenticated: false };
        return c.json(body, 200);
      }
      const body: AdminSession = { authenticated: true, expiresAt: session.expiresAt };
      return c.json(body, 200);
    })
    .post('/logout', (c) => {
      const token = extractBearerToken(c);
      if (token !== undefined) {
        repository.deleteSession(token);
      }
      return c.json({ ok: true }, 200);
    })
    .use('/profile', requireAdmin)
    .use('/articles', requireAdmin)
    .use('/articles/*', requireAdmin)
    .use('/gallery', requireAdmin)
    .use('/gallery/*', requireAdmin)
    .use('/projects', requireAdmin)
    .use('/projects/*', requireAdmin)
    .use('/friends', requireAdmin)
    .use('/friends/*', requireAdmin)
    .use('/integrations/*', requireAdmin)
    .use('/uploads/*', requireAdmin)
    .put('/profile', validateRequest('json', siteProfileSchema), (c) => {
      const updated = repository.updateProfile(c.req.valid('json'));
      return c.json({ profile: updated }, 200);
    })
    .get('/articles', (c) => {
      return c.json({ articles: repository.listArticleRecords() }, 200);
    })
    .post('/articles', validateRequest('json', articleInputSchema), (c) => {
      try {
        const created = repository.createArticle(c.req.valid('json'));
        return c.json({ article: created }, 201);
      } catch (error: unknown) {
        if (error instanceof ConflictError) {
          return c.json(apiErrorBody(c, 'CONFLICT', error.message), 409);
        }
        throw error;
      }
    })
    .put('/articles/:id', validateRequest('json', articleInputSchema), (c) => {
      const id = c.req.param('id');
      try {
        const updated = repository.updateArticle(id, c.req.valid('json'));
        if (updated === undefined) {
          return c.json(apiErrorBody(c, 'NOT_FOUND', `Article "${id}" not found.`), 404);
        }
        return c.json({ article: updated }, 200);
      } catch (error: unknown) {
        if (error instanceof ConflictError) {
          return c.json(apiErrorBody(c, 'CONFLICT', error.message), 409);
        }
        throw error;
      }
    })
    .delete('/articles/:id', (c) => {
      const id = c.req.param('id');
      if (!repository.deleteArticle(id)) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Article "${id}" not found.`), 404);
      }
      return c.json({ deleted: true, id }, 200);
    })
    .post('/gallery', validateRequest('json', galleryItemInputSchema), (c) => {
      const created = repository.createGalleryItem(c.req.valid('json'));
      return c.json({ item: created }, 201);
    })
    .put('/gallery/:id', validateRequest('json', galleryItemInputSchema), (c) => {
      const id = c.req.param('id');
      const updated = repository.updateGalleryItem(id, c.req.valid('json'));
      if (updated === undefined) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Gallery item "${id}" not found.`), 404);
      }
      return c.json({ item: updated }, 200);
    })
    .delete('/gallery/:id', (c) => {
      const id = c.req.param('id');
      if (!repository.deleteGalleryItem(id)) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Gallery item "${id}" not found.`), 404);
      }
      return c.json({ deleted: true, id }, 200);
    })
    .get('/integrations/github', async (c) => {
      const saved = await readSavedGithubToken();
      const body: GithubTokenStatus =
        saved === undefined
          ? { configured: false, maskedToken: null, updatedAt: null }
          : {
              configured: true,
              maskedToken: maskSecret(saved.token),
              updatedAt: saved.updatedAt,
            };
      return c.json(body, 200);
    })
    .put(
      '/integrations/github',
      validateRequest('json', githubTokenSaveRequestSchema),
      async (c) => {
        const { token } = c.req.valid('json');
        const encrypted = await encryptSecret(token, adminPassword);
        const { updatedAt } = repository.setSecret(GITHUB_TOKEN_SECRET_KEY, encrypted);
        const body: GithubTokenStatus = {
          configured: true,
          maskedToken: maskSecret(token),
          updatedAt,
        };
        return c.json(body, 200);
      },
    )
    .delete('/integrations/github', (c) => {
      repository.deleteSecret(GITHUB_TOKEN_SECRET_KEY);
      const body: GithubTokenStatus = {
        configured: false,
        maskedToken: null,
        updatedAt: null,
      };
      return c.json(body, 200);
    })
    .post('/uploads/image', async (c) => {
      let formData: FormData;
      try {
        formData = await c.req.formData();
      } catch {
        return c.json(
          apiErrorBody(c, 'BAD_REQUEST', '请使用 multipart/form-data 上传图片文件。'),
          400,
        );
      }

      const fileEntry = formData.get('file');
      if (!(fileEntry instanceof File)) {
        return c.json(apiErrorBody(c, 'BAD_REQUEST', '缺少图片文件字段 "file"。'), 400);
      }

      const bytes = new Uint8Array(await fileEntry.arrayBuffer());
      try {
        const uploaded = uploadStorage.saveImage(bytes);
        return c.json(uploaded, 201);
      } catch (error: unknown) {
        if (error instanceof UploadValidationError) {
          return c.json(apiErrorBody(c, error.code, error.message), error.status);
        }
        throw error;
      }
    })
    .post('/projects', validateRequest('json', projectItemInputSchema), (c) => {
      const created = repository.createProject(c.req.valid('json'));
      return c.json({ project: created }, 201);
    })
    .post(
      '/projects/github-import',
      validateRequest('json', githubImportRequestSchema),
      async (c) => {
        const input = c.req.valid('json');
        const inlineToken =
          input.token !== undefined && input.token !== '' ? input.token : undefined;
        const savedToken = input.useSavedToken ? (await readSavedGithubToken())?.token : undefined;
        const effectiveToken = inlineToken ?? savedToken;

        const existingRepoUrls = repository
          .listProjects()
          .map((project) => project.repoUrl)
          .filter((url): url is string => url !== undefined);
        try {
          const result = await fetchGithubProjectCandidates(
            {
              ...input,
              ...(effectiveToken !== undefined ? { token: effectiveToken } : {}),
            },
            existingRepoUrls,
            fetchImpl,
          );
          return c.json(result, 200);
        } catch (error: unknown) {
          if (error instanceof GithubImportError) {
            return c.json(apiErrorBody(c, error.code, error.message), error.status);
          }
          throw error;
        }
      },
    )
    .put('/projects/:id', validateRequest('json', projectItemInputSchema), (c) => {
      const id = c.req.param('id');
      const updated = repository.updateProject(id, c.req.valid('json'));
      if (updated === undefined) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Project "${id}" not found.`), 404);
      }
      return c.json({ project: updated }, 200);
    })
    .delete('/projects/:id', (c) => {
      const id = c.req.param('id');
      if (!repository.deleteProject(id)) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Project "${id}" not found.`), 404);
      }
      return c.json({ deleted: true, id }, 200);
    })
    .post('/friends', validateRequest('json', friendLinkInputSchema), (c) => {
      const created = repository.createFriend(c.req.valid('json'));
      return c.json({ friend: created }, 201);
    })
    .put('/friends/:id', validateRequest('json', friendLinkInputSchema), (c) => {
      const id = c.req.param('id');
      const updated = repository.updateFriend(id, c.req.valid('json'));
      if (updated === undefined) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Friend "${id}" not found.`), 404);
      }
      return c.json({ friend: updated }, 200);
    })
    .delete('/friends/:id', (c) => {
      const id = c.req.param('id');
      if (!repository.deleteFriend(id)) {
        return c.json(apiErrorBody(c, 'NOT_FOUND', `Friend "${id}" not found.`), 404);
      }
      return c.json({ deleted: true, id }, 200);
    });
}
