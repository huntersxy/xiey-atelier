import {
  type GithubImportCandidate,
  type GithubImportRequest,
  type GithubImportResponse,
  type ProjectItemInput,
  type ProjectStatus,
} from '@xiey/shared';
import { z } from 'zod';

const GITHUB_API_BASE = 'https://api.github.com';
const OWNER_REGEX = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_REGEX = /^[A-Za-z0-9._-]{1,100}$/;
const ACTIVE_WINDOW_MS = 180 * 24 * 60 * 60 * 1000;

const githubRepoSchema = z.object({
  name: z.string().min(1),
  full_name: z.string().min(1),
  description: z.string().nullable().optional(),
  html_url: z.url(),
  homepage: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  topics: z.array(z.string()).optional(),
  stargazers_count: z.number().int().nonnegative().default(0),
  forks_count: z.number().int().nonnegative().default(0),
  fork: z.boolean().default(false),
  archived: z.boolean().default(false),
  private: z.boolean().default(false),
  created_at: z.string().optional(),
  pushed_at: z.string().nullable().optional(),
  license: z
    .object({
      spdx_id: z.string().nullable().optional(),
      name: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

type GithubRepoPayload = z.infer<typeof githubRepoSchema>;

const githubUserSchema = z.object({
  login: z.string().min(1),
});

const githubLanguagesSchema = z.record(z.string(), z.number());

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export class GithubImportError extends Error {
  public readonly status: 400 | 401 | 403 | 404 | 502;
  public readonly code: string;

  public constructor(status: 400 | 401 | 403 | 404 | 502, code: string, message: string) {
    super(message);
    this.name = 'GithubImportError';
    this.status = status;
    this.code = code;
  }
}

type ParsedSource =
  | { readonly mode: 'user'; readonly owner: string }
  | { readonly mode: 'repo'; readonly owner: string; readonly repo: string };

function validateOwner(owner: string): string {
  if (!OWNER_REGEX.test(owner)) {
    throw new GithubImportError(
      400,
      'INVALID_GITHUB_SOURCE',
      '无效的 GitHub 用户名，请填写用户名或 owner/repo。',
    );
  }
  return owner;
}

function validateRepo(repo: string): string {
  const cleaned = repo.endsWith('.git') ? repo.slice(0, -4) : repo;
  if (!REPO_REGEX.test(cleaned) || cleaned === '.' || cleaned === '..') {
    throw new GithubImportError(
      400,
      'INVALID_GITHUB_SOURCE',
      '无效的 GitHub 仓库名称，请检查格式（如 owner/repo）。',
    );
  }
  return cleaned;
}

export function parseGithubSource(raw: string): ParsedSource {
  const trimmed = raw.trim();
  if (trimmed === '') {
    throw new GithubImportError(400, 'INVALID_GITHUB_SOURCE', '请输入 GitHub 用户名或仓库地址。');
  }

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new GithubImportError(400, 'INVALID_GITHUB_SOURCE', '无效的 GitHub URL 地址。');
    }

    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') {
      throw new GithubImportError(
        400,
        'INVALID_GITHUB_SOURCE',
        '仅支持 github.com 域名链接，或直接填写用户名 / owner/repo。',
      );
    }

    const segments = parsed.pathname
      .split('/')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    const owner = segments[0];
    if (owner === undefined) {
      throw new GithubImportError(
        400,
        'INVALID_GITHUB_SOURCE',
        'GitHub 链接缺少用户名或仓库路径。',
      );
    }

    const repo = segments[1];
    if (repo === undefined) {
      return { mode: 'user', owner: validateOwner(owner) };
    }
    return { mode: 'repo', owner: validateOwner(owner), repo: validateRepo(repo) };
  }

  const normalized = trimmed.replace(/^@/, '').replace(/^\/+|\/+$/g, '');
  const segments = normalized.split('/').filter((part) => part.length > 0);

  if (segments.length === 1) {
    const owner = segments[0];
    if (owner === undefined) {
      throw new GithubImportError(400, 'INVALID_GITHUB_SOURCE', '请输入 GitHub 用户名或仓库。');
    }
    return { mode: 'user', owner: validateOwner(owner) };
  }

  if (segments.length === 2) {
    const owner = segments[0];
    const repo = segments[1];
    if (owner === undefined || repo === undefined) {
      throw new GithubImportError(400, 'INVALID_GITHUB_SOURCE', '请输入有效的 owner/repo。');
    }
    return { mode: 'repo', owner: validateOwner(owner), repo: validateRepo(repo) };
  }

  throw new GithubImportError(
    400,
    'INVALID_GITHUB_SOURCE',
    '请输入 GitHub 用户名（如 octocat）、仓库（如 owner/repo）或 GitHub 链接。',
  );
}

function normalizeHttpUrl(raw: string | null | undefined): string | undefined {
  if (raw === null || raw === undefined) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (trimmed === '') {
    return undefined;
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function normalizeRepoUrlKey(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

function deriveYear(repo: GithubRepoPayload): number {
  const rawDate = repo.pushed_at ?? repo.created_at ?? '';
  const parsedYear = Number.parseInt(rawDate.slice(0, 4), 10);
  if (Number.isNaN(parsedYear)) {
    return new Date().getFullYear();
  }
  return Math.min(2100, Math.max(2000, parsedYear));
}

function deriveStatus(repo: GithubRepoPayload): ProjectStatus {
  if (repo.archived) {
    return 'shipped';
  }
  const pushedMs =
    repo.pushed_at !== null && repo.pushed_at !== undefined
      ? Date.parse(repo.pushed_at)
      : Number.NaN;
  if (!Number.isNaN(pushedMs) && Date.now() - pushedMs <= ACTIVE_WINDOW_MS) {
    return 'active';
  }
  return 'shipped';
}

function mapRepoToProject(
  repo: GithubRepoPayload,
  extraLanguages: readonly string[] = [],
): ProjectItemInput {
  const cleanDescription = repo.description?.trim() ?? '';
  const name = truncateText(repo.name.trim(), 80);
  const tagline = truncateText(
    cleanDescription !== '' ? cleanDescription : `${repo.full_name} GitHub 开源项目`,
    140,
  );

  const metaParts: string[] = [];
  if (repo.language !== null && repo.language !== undefined && repo.language.trim() !== '') {
    metaParts.push(`主语言 ${repo.language.trim()}`);
  }
  if (repo.stargazers_count > 0) {
    metaParts.push(`${String(repo.stargazers_count)} Stars`);
  }
  if (repo.forks_count > 0) {
    metaParts.push(`${String(repo.forks_count)} Forks`);
  }
  const licenseLabel = repo.license?.spdx_id ?? repo.license?.name ?? '';
  if (licenseLabel !== '' && licenseLabel !== 'NOASSERTION') {
    metaParts.push(`${licenseLabel} 协议`);
  }

  const descriptionSource =
    cleanDescription !== ''
      ? metaParts.length > 0
        ? `${cleanDescription}（${metaParts.join(' · ')}）`
        : cleanDescription
      : `导入自 GitHub 仓库 ${repo.full_name}${metaParts.length > 0 ? `（${metaParts.join(' · ')}）` : ''}。`;
  const description = truncateText(descriptionSource, 320);

  const stackSet = new Set<string>();
  if (repo.language !== null && repo.language !== undefined && repo.language.trim() !== '') {
    stackSet.add(truncateText(repo.language.trim(), 32));
  }
  for (const lang of extraLanguages) {
    const trimmed = lang.trim();
    if (trimmed !== '') {
      stackSet.add(truncateText(trimmed, 32));
    }
  }
  for (const topic of repo.topics ?? []) {
    const trimmed = topic.trim();
    if (trimmed !== '') {
      stackSet.add(truncateText(trimmed, 32));
    }
  }
  const techStack = [...stackSet].slice(0, 8);
  if (techStack.length === 0) {
    techStack.push('GitHub');
  }

  const highlights: string[] = [];
  highlights.push(
    `GitHub 仓库 ${repo.full_name} · ${String(repo.stargazers_count)} Stars / ${String(repo.forks_count)} Forks`,
  );
  if (repo.pushed_at !== null && repo.pushed_at !== undefined && repo.pushed_at.length >= 10) {
    highlights.push(`最近提交更新于 ${repo.pushed_at.slice(0, 10)}`);
  }
  if (licenseLabel !== '' && licenseLabel !== 'NOASSERTION') {
    highlights.push(`开源协议：${licenseLabel}`);
  }
  if (repo.archived) {
    highlights.push('该仓库已在 GitHub 归档');
  }

  const liveUrl = normalizeHttpUrl(repo.homepage);

  return {
    name,
    tagline,
    description,
    year: deriveYear(repo),
    status: deriveStatus(repo),
    techStack,
    highlights: highlights.slice(0, 4).map((item) => truncateText(item, 120)),
    repoUrl: repo.html_url,
    ...(liveUrl !== undefined ? { liveUrl } : {}),
  };
}

function buildGithubHeaders(token: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'xiey-atelier-admin',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token !== undefined && token !== '') {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function fetchGithubJson(
  url: string,
  token: string | undefined,
  fetchImpl: FetchLike,
): Promise<Response> {
  try {
    return await fetchImpl(url, {
      method: 'GET',
      headers: buildGithubHeaders(token),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new GithubImportError(
      502,
      'GITHUB_NETWORK_ERROR',
      '无法连接 GitHub API，请检查网络或稍后重试。',
    );
  }
}

function throwForGithubStatus(res: Response): never {
  if (res.status === 401) {
    throw new GithubImportError(
      401,
      'GITHUB_UNAUTHORIZED',
      'GitHub Token 无效或已过期，请检查后重试。',
    );
  }
  if (res.status === 403) {
    const remaining = res.headers.get('x-ratelimit-remaining');
    if (remaining === '0') {
      throw new GithubImportError(
        403,
        'GITHUB_RATE_LIMITED',
        'GitHub API 请求已达到匿名速率限制，请填写可选的 GitHub Token 后重试。',
      );
    }
    throw new GithubImportError(
      403,
      'GITHUB_FORBIDDEN',
      'GitHub API 拒绝访问（403），如需访问受限或私有仓库请提供具有权限的 Token。',
    );
  }
  if (res.status === 404) {
    throw new GithubImportError(
      404,
      'GITHUB_NOT_FOUND',
      '未找到对应的 GitHub 用户或仓库（私有仓库需要提供 GitHub Token）。',
    );
  }
  throw new GithubImportError(
    502,
    'GITHUB_UPSTREAM_ERROR',
    `GitHub API 返回异常状态码（HTTP ${String(res.status)}）。`,
  );
}

function toCandidate(
  repo: GithubRepoPayload,
  existingRepoKeys: ReadonlySet<string>,
  extraLanguages: readonly string[] = [],
): GithubImportCandidate {
  const project = mapRepoToProject(repo, extraLanguages);
  return {
    fullName: repo.full_name,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    archived: repo.archived,
    isPrivate: repo.private,
    alreadyExists: existingRepoKeys.has(normalizeRepoUrlKey(repo.html_url)),
    project,
  };
}

export async function fetchGithubProjectCandidates(
  input: GithubImportRequest,
  existingRepoUrls: readonly string[],
  fetchImpl: FetchLike = fetch,
): Promise<GithubImportResponse> {
  const parsed = parseGithubSource(input.source);
  const cleanToken = input.token !== undefined && input.token !== '' ? input.token : undefined;
  const existingRepoKeys = new Set(existingRepoUrls.map(normalizeRepoUrlKey));

  if (parsed.mode === 'repo') {
    const ownerEncoded = encodeURIComponent(parsed.owner);
    const repoEncoded = encodeURIComponent(parsed.repo);
    const repoUrl = `${GITHUB_API_BASE}/repos/${ownerEncoded}/${repoEncoded}`;
    const res = await fetchGithubJson(repoUrl, cleanToken, fetchImpl);
    if (!res.ok) {
      throwForGithubStatus(res);
    }

    const repoData = githubRepoSchema.parse(await res.json());

    let extraLanguages: string[] = [];
    try {
      const langRes = await fetchGithubJson(`${repoUrl}/languages`, cleanToken, fetchImpl);
      if (langRes.ok) {
        const langs = githubLanguagesSchema.parse(await langRes.json());
        extraLanguages = Object.entries(langs)
          .sort((a, b) => b[1] - a[1])
          .map(([lang]) => lang)
          .slice(0, 5);
      }
    } catch {
      // Language breakdown is optional; fall back to primary language + topics.
    }

    return {
      mode: 'repo',
      target: repoData.full_name,
      candidates: [toCandidate(repoData, existingRepoKeys, extraLanguages)],
    };
  }

  let listUrl = `${GITHUB_API_BASE}/users/${encodeURIComponent(parsed.owner)}/repos?type=owner&sort=updated&per_page=${String(Math.min(100, input.limit * 2))}`;

  if (cleanToken !== undefined) {
    try {
      const meRes = await fetchGithubJson(`${GITHUB_API_BASE}/user`, cleanToken, fetchImpl);
      if (meRes.ok) {
        const me = githubUserSchema.parse(await meRes.json());
        if (me.login.toLowerCase() === parsed.owner.toLowerCase()) {
          listUrl = `${GITHUB_API_BASE}/user/repos?affiliation=owner&sort=updated&per_page=${String(Math.min(100, input.limit * 2))}`;
        }
      }
    } catch {
      // Ignore profile probe failure and proceed with public owner endpoint.
    }
  }

  const listRes = await fetchGithubJson(listUrl, cleanToken, fetchImpl);
  if (!listRes.ok) {
    throwForGithubStatus(listRes);
  }

  const repos = z.array(githubRepoSchema).parse(await listRes.json());
  const filtered = repos.filter((repo) => input.includeForks || !repo.fork).slice(0, input.limit);

  return {
    mode: 'user',
    target: parsed.owner,
    candidates: filtered.map((repo) => toCandidate(repo, existingRepoKeys)),
  };
}
