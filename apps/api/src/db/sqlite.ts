import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  type ArticleDetail,
  type ArticleInput,
  type ArticleNavItem,
  type ArticleRecord,
  articleSectionSchema,
  type ArticleSummary,
  DEFAULT_SITE_NAME,
  displaySchema,
  type FriendLink,
  type FriendLinkInput,
  galleryAspectSchema,
  type GalleryCategory,
  galleryCategorySchema,
  type GalleryItem,
  type GalleryItemInput,
  type ProjectItem,
  type ProjectItemInput,
  type ProjectStatus,
  projectStatusSchema,
  type SiteProfile,
} from '@xiey/shared';
import { z } from 'zod';
import {
  type AdminSecretRecord,
  type AdminSessionRecord,
  ConflictError,
  type RssFeedSnapshot,
  type SiteRepository,
} from './repository.ts';

const stringArraySchema = z.array(z.string());
const sectionsArraySchema = z.array(articleSectionSchema);

const MAX_CACHED_ARTICLE_DETAILS = 64;

const DEFAULT_PROFILE: SiteProfile = {
  display: displaySchema.parse({}),
  siteName: DEFAULT_SITE_NAME,
  authorName: '站长',
  role: '博主',
  tagline: '欢迎来到我的小站。这里记录我的日常、想法和作品。',
  location: '地球',
  email: 'hello@example.com',
};

interface ProfileRow {
  readonly display_json: string;
  readonly site_name: string;
  readonly author_name: string;
  readonly role: string;
  readonly tagline: string;
  readonly location: string;
  readonly email: string;
}

interface ProfileRowWithMeta extends ProfileRow {
  readonly updated_at: string;
}

interface ArticleSummaryRow {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly category: string;
  readonly tags_json: string;
  readonly published_at: string;
  readonly reading_minutes: number;
  readonly featured: number;
}

interface ArticleRow extends ArticleSummaryRow {
  readonly sections_json: string;
}

interface ArticleRowWithMeta extends ArticleRow {
  readonly created_at: string;
  readonly updated_at: string;
}

interface ArticleNavRow {
  readonly slug: string;
  readonly title: string;
  readonly published_at: string;
}

interface GalleryRow {
  readonly id: string;
  readonly title: string;
  readonly caption: string;
  readonly location: string;
  readonly taken_at: string;
  readonly category: string;
  readonly aspect: string;
  readonly image_url: string;
  readonly camera_note: string;
}

interface GalleryRowWithMeta extends GalleryRow {
  readonly created_at: string;
  readonly updated_at: string;
}

interface ProjectRow {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly year: number;
  readonly status: string;
  readonly tech_stack_json: string;
  readonly highlights_json: string;
  readonly repo_url: string | null;
  readonly live_url: string | null;
}

interface ProjectRowWithMeta extends ProjectRow {
  readonly created_at: string;
  readonly updated_at: string;
}

interface FriendRow {
  readonly id: string;
  readonly name: string;
  readonly handle: string;
  readonly bio: string;
  readonly url: string;
  readonly initials: string;
  readonly tags_json: string;
}

interface SessionRow {
  readonly token: string;
  readonly expires_at: string;
}

interface SecretRow {
  readonly value: string;
  readonly updated_at: string;
}

function toArticleSummaryFromRow(row: ArticleSummaryRow): ArticleSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    tags: stringArraySchema.parse(JSON.parse(row.tags_json)),
    publishedAt: row.published_at,
    readingMinutes: row.reading_minutes,
    featured: row.featured === 1,
  };
}

function toArticleRecord(row: ArticleRow): ArticleRecord {
  return {
    ...toArticleSummaryFromRow(row),
    sections: sectionsArraySchema.parse(JSON.parse(row.sections_json)),
  };
}

function toArticleNavItemFromRow(row: ArticleNavRow): ArticleNavItem {
  return {
    slug: row.slug,
    title: row.title,
    publishedAt: row.published_at,
  };
}

function toGalleryItem(row: GalleryRow): GalleryItem {
  return {
    id: row.id,
    title: row.title,
    caption: row.caption,
    location: row.location,
    takenAt: row.taken_at,
    category: galleryCategorySchema.parse(row.category),
    aspect: galleryAspectSchema.parse(row.aspect),
    imageUrl: row.image_url,
    cameraNote: row.camera_note,
  };
}

function toProjectItem(row: ProjectRow): ProjectItem {
  const base: ProjectItem = {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    year: row.year,
    status: projectStatusSchema.parse(row.status),
    techStack: stringArraySchema.parse(JSON.parse(row.tech_stack_json)),
    highlights: stringArraySchema.parse(JSON.parse(row.highlights_json)),
  };
  return {
    ...base,
    ...(row.repo_url !== null ? { repoUrl: row.repo_url } : {}),
    ...(row.live_url !== null ? { liveUrl: row.live_url } : {}),
  };
}

function toFriendLink(row: FriendRow): FriendLink {
  return {
    id: row.id,
    name: row.name,
    handle: row.handle,
    bio: row.bio,
    url: row.url,
    initials: row.initials,
    tags: stringArraySchema.parse(JSON.parse(row.tags_json)),
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && error.message.toLowerCase().includes('unique');
}

function initSchema(db: Database, isMemoryDb: boolean): void {
  db.run('PRAGMA journal_mode = WAL;');
  db.run('PRAGMA synchronous = NORMAL;');
  db.run('PRAGMA foreign_keys = ON;');
  db.run('PRAGMA temp_store = MEMORY;');
  db.run('PRAGMA busy_timeout = 5000;');
  db.run('PRAGMA cache_size = -16000;');
  if (!isMemoryDb) {
    db.run('PRAGMA mmap_size = 67108864;');
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS site_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      site_name TEXT NOT NULL,
      author_name TEXT NOT NULL,
      role TEXT NOT NULL,
      tagline TEXT NOT NULL,
      location TEXT NOT NULL,
      email TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      category TEXT NOT NULL,
      tags_json TEXT NOT NULL,
      published_at TEXT NOT NULL,
      reading_minutes INTEGER NOT NULL,
      featured INTEGER NOT NULL DEFAULT 0,
      sections_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS gallery_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      location TEXT NOT NULL,
      taken_at TEXT NOT NULL,
      category TEXT NOT NULL,
      aspect TEXT NOT NULL,
      image_url TEXT NOT NULL,
      camera_note TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      description TEXT NOT NULL,
      year INTEGER NOT NULL,
      status TEXT NOT NULL,
      tech_stack_json TEXT NOT NULL,
      highlights_json TEXT NOT NULL,
      repo_url TEXT,
      live_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS friend_links (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      handle TEXT NOT NULL,
      bio TEXT NOT NULL,
      url TEXT NOT NULL,
      initials TEXT NOT NULL,
      tags_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS admin_secrets (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Covering & sort indexes to eliminate full table scans and temp B-tree sorts
  db.run(
    'CREATE INDEX IF NOT EXISTS idx_articles_published_created ON articles(published_at DESC, created_at DESC);',
  );
  db.run(
    'CREATE INDEX IF NOT EXISTS idx_gallery_taken_created ON gallery_items(taken_at DESC, created_at DESC);',
  );
  db.run(
    'CREATE INDEX IF NOT EXISTS idx_gallery_category_taken_created ON gallery_items(category, taken_at DESC, created_at DESC);',
  );
  db.run(
    'CREATE INDEX IF NOT EXISTS idx_projects_year_created ON projects(year DESC, created_at DESC);',
  );
  db.run(
    'CREATE INDEX IF NOT EXISTS idx_projects_status_year_created ON projects(status, year DESC, created_at DESC);',
  );
  db.run('CREATE INDEX IF NOT EXISTS idx_friends_created ON friend_links(created_at DESC);');
  db.run('CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);');

  if (
    !db.query("SELECT 1 FROM pragma_table_info('site_profile') WHERE name = 'display_json'").get()
  ) {
    db.run("ALTER TABLE site_profile ADD COLUMN display_json TEXT NOT NULL DEFAULT '{}'");
  }
  db.query(
    `
    INSERT OR IGNORE INTO site_profile (
      id, site_name, author_name, role, tagline, location, email, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?)
    `,
  ).run(
    DEFAULT_PROFILE.siteName,
    DEFAULT_PROFILE.authorName,
    DEFAULT_PROFILE.role,
    DEFAULT_PROFILE.tagline,
    DEFAULT_PROFILE.location,
    DEFAULT_PROFILE.email,
    new Date().toISOString(),
  );
}

export function createSqliteRepository(dbPath: string): SiteRepository {
  const isMemoryDb = dbPath === ':memory:';
  if (!isMemoryDb) {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath, { create: true });
  initSchema(db, isMemoryDb);

  // Pre-prepared statements (compiled once per repository instance)
  const stmtGetProfile = db.prepare<ProfileRow, []>(
    'SELECT display_json, site_name, author_name, role, tagline, location, email FROM site_profile WHERE id = 1',
  );
  const stmtGetProfileWithMeta = db.prepare<ProfileRowWithMeta, []>(
    'SELECT display_json, site_name, author_name, role, tagline, location, email, updated_at FROM site_profile WHERE id = 1',
  );
  const stmtUpdateProfile = db.prepare(
    `
    INSERT INTO site_profile (
      id, display_json, site_name, author_name, role, tagline, location, email, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      display_json = excluded.display_json, site_name = excluded.site_name,
      author_name = excluded.author_name,
      role = excluded.role,
      tagline = excluded.tagline,
      location = excluded.location,
      email = excluded.email,
      updated_at = excluded.updated_at
    `,
  );

  const stmtListArticleSummaries = db.prepare<ArticleSummaryRow, []>(
    'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured FROM articles ORDER BY published_at DESC, created_at DESC',
  );
  const stmtListArticleRecords = db.prepare<ArticleRow, []>(
    'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json FROM articles ORDER BY published_at DESC, created_at DESC',
  );
  const stmtListArticleRecordsWithMeta = db.prepare<ArticleRowWithMeta, []>(
    'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json, created_at, updated_at FROM articles ORDER BY published_at DESC, created_at DESC',
  );
  const stmtGetArticleBySlug = db.prepare<ArticleRow, [string]>(
    'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json FROM articles WHERE slug = ?',
  );
  const stmtListArticleNav = db.prepare<ArticleNavRow, []>(
    'SELECT slug, title, published_at FROM articles ORDER BY published_at DESC, created_at DESC',
  );
  const stmtInsertArticle = db.prepare(
    `
    INSERT INTO articles (
      id, slug, title, excerpt, category, tags_json, published_at,
      reading_minutes, featured, sections_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );
  const stmtUpdateArticle = db.prepare(
    `
    UPDATE articles SET
      slug = ?,
      title = ?,
      excerpt = ?,
      category = ?,
      tags_json = ?,
      published_at = ?,
      reading_minutes = ?,
      featured = ?,
      sections_json = ?,
      updated_at = ?
    WHERE id = ?
    `,
  );
  const stmtDeleteArticle = db.prepare('DELETE FROM articles WHERE id = ?');

  const stmtListGalleryAll = db.prepare<GalleryRow, []>(
    'SELECT id, title, caption, location, taken_at, category, aspect, image_url, camera_note FROM gallery_items ORDER BY taken_at DESC, created_at DESC',
  );
  const stmtListGalleryWithMeta = db.prepare<GalleryRowWithMeta, []>(
    'SELECT id, title, caption, location, taken_at, category, aspect, image_url, camera_note, created_at, updated_at FROM gallery_items ORDER BY taken_at DESC, created_at DESC',
  );
  const stmtInsertGallery = db.prepare(
    `
    INSERT INTO gallery_items (
      id, title, caption, location, taken_at, category, aspect, image_url, camera_note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );
  const stmtUpdateGallery = db.prepare(
    `
    UPDATE gallery_items SET
      title = ?,
      caption = ?,
      location = ?,
      taken_at = ?,
      category = ?,
      aspect = ?,
      image_url = ?,
      camera_note = ?,
      updated_at = ?
    WHERE id = ?
    `,
  );
  const stmtDeleteGallery = db.prepare('DELETE FROM gallery_items WHERE id = ?');

  const stmtListProjectsAll = db.prepare<ProjectRow, []>(
    'SELECT id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url FROM projects ORDER BY year DESC, created_at DESC',
  );
  const stmtListProjectsWithMeta = db.prepare<ProjectRowWithMeta, []>(
    'SELECT id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url, created_at, updated_at FROM projects ORDER BY updated_at DESC, year DESC, created_at DESC',
  );
  const stmtInsertProject = db.prepare(
    `
    INSERT INTO projects (
      id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );
  const stmtUpdateProject = db.prepare(
    `
    UPDATE projects SET
      name = ?,
      tagline = ?,
      description = ?,
      year = ?,
      status = ?,
      tech_stack_json = ?,
      highlights_json = ?,
      repo_url = ?,
      live_url = ?,
      updated_at = ?
    WHERE id = ?
    `,
  );
  const stmtDeleteProject = db.prepare('DELETE FROM projects WHERE id = ?');

  const stmtListFriends = db.prepare<FriendRow, []>(
    'SELECT id, name, handle, bio, url, initials, tags_json FROM friend_links ORDER BY created_at DESC',
  );
  const stmtInsertFriend = db.prepare(
    `
    INSERT INTO friend_links (
      id, name, handle, bio, url, initials, tags_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );
  const stmtUpdateFriend = db.prepare(
    `
    UPDATE friend_links SET
      name = ?,
      handle = ?,
      bio = ?,
      url = ?,
      initials = ?,
      tags_json = ?,
      updated_at = ?
    WHERE id = ?
    `,
  );
  const stmtDeleteFriend = db.prepare('DELETE FROM friend_links WHERE id = ?');

  const stmtInsertSession = db.prepare(
    'INSERT INTO admin_sessions (token, expires_at, created_at) VALUES (?, ?, ?)',
  );
  const stmtFindSession = db.prepare<SessionRow, [string]>(
    'SELECT token, expires_at FROM admin_sessions WHERE token = ?',
  );
  const stmtDeleteSession = db.prepare('DELETE FROM admin_sessions WHERE token = ?');
  const stmtPurgeExpiredSessions = db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?');

  const stmtGetSecret = db.prepare<SecretRow, [string]>(
    'SELECT value, updated_at FROM admin_secrets WHERE key = ?',
  );
  const stmtSetSecret = db.prepare(
    `
    INSERT INTO admin_secrets (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
    `,
  );
  const stmtDeleteSecret = db.prepare('DELETE FROM admin_secrets WHERE key = ?');

  // Instance-scoped in-memory read cache with synchronous write-through invalidation
  let dataVersion = 1;
  let lastUpdatedAt = new Date().toISOString();
  let cachedProfile: SiteProfile | null = null;
  let cachedArticleSummaries: ArticleSummary[] | null = null;
  let cachedArticleNav: ArticleNavItem[] | null = null;
  const cachedArticleDetails = new Map<string, ArticleDetail | null>();
  let cachedGallery: GalleryItem[] | null = null;
  let cachedProjects: ProjectItem[] | null = null;
  let cachedFriends: FriendLink[] | null = null;
  let cachedRssSnapshot: RssFeedSnapshot | null = null;

  function bumpVersion(nowIso?: string): void {
    dataVersion += 1;
    lastUpdatedAt = nowIso ?? new Date().toISOString();
    cachedRssSnapshot = null;
  }

  function invalidateArticles(nowIso?: string): void {
    cachedArticleSummaries = null;
    cachedArticleNav = null;
    cachedArticleDetails.clear();
    bumpVersion(nowIso);
  }

  function loadAllArticleSummaries(): ArticleSummary[] {
    cachedArticleSummaries ??= stmtListArticleSummaries.all().map(toArticleSummaryFromRow);
    return cachedArticleSummaries;
  }

  function loadAllGallery(): GalleryItem[] {
    cachedGallery ??= stmtListGalleryAll.all().map(toGalleryItem);
    return cachedGallery;
  }

  function loadAllProjects(): ProjectItem[] {
    cachedProjects ??= stmtListProjectsAll.all().map(toProjectItem);
    return cachedProjects;
  }

  function loadArticleNav(): ArticleNavItem[] {
    cachedArticleNav ??= stmtListArticleNav.all().map(toArticleNavItemFromRow);
    return cachedArticleNav;
  }

  function cacheArticleDetail(slug: string, detail: ArticleDetail | null): void {
    if (cachedArticleDetails.has(slug)) {
      cachedArticleDetails.delete(slug);
    } else if (cachedArticleDetails.size >= MAX_CACHED_ARTICLE_DETAILS) {
      const oldestKey = cachedArticleDetails.keys().next().value;
      if (oldestKey !== undefined) {
        cachedArticleDetails.delete(oldestKey);
      }
    }
    cachedArticleDetails.set(slug, detail);
  }

  return {
    getDataVersion(): number {
      return dataVersion;
    },

    getLastUpdatedAt(): string {
      return lastUpdatedAt;
    },

    getProfile(): SiteProfile {
      if (cachedProfile !== null) {
        return cachedProfile;
      }
      const row = stmtGetProfile.get();
      cachedProfile =
        row === null
          ? DEFAULT_PROFILE
          : {
              display: displaySchema.parse(JSON.parse(row.display_json)),
              siteName: row.site_name,
              authorName: row.author_name,
              role: row.role,
              tagline: row.tagline,
              location: row.location,
              email: row.email,
            };
      return cachedProfile;
    },

    updateProfile(input: SiteProfile): SiteProfile {
      const now = new Date().toISOString();
      stmtUpdateProfile.run(
        JSON.stringify(input.display),
        input.siteName,
        input.authorName,
        input.role,
        input.tagline,
        input.location,
        input.email,
        now,
      );
      cachedProfile = input;
      bumpVersion(now);
      return input;
    },

    getRssFeedSnapshot(): RssFeedSnapshot {
      if (cachedRssSnapshot !== null) {
        return cachedRssSnapshot;
      }
      const profileRow = stmtGetProfileWithMeta.get();
      const profile: SiteProfile =
        profileRow === null
          ? DEFAULT_PROFILE
          : {
              display: displaySchema.parse(JSON.parse(profileRow.display_json)),
              siteName: profileRow.site_name,
              authorName: profileRow.author_name,
              role: profileRow.role,
              tagline: profileRow.tagline,
              location: profileRow.location,
              email: profileRow.email,
            };
      const profileUpdatedAt = profileRow?.updated_at ?? new Date(0).toISOString();

      const articleRows = stmtListArticleRecordsWithMeta.all();
      const galleryRows = stmtListGalleryWithMeta.all();
      const projectRows = stmtListProjectsWithMeta.all();

      cachedRssSnapshot = {
        profile,
        profileUpdatedAt,
        articles: articleRows.map((row) => ({
          item: toArticleRecord(row),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        })),
        gallery: galleryRows.map((row) => ({
          item: toGalleryItem(row),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        })),
        projects: projectRows.map((row) => ({
          item: toProjectItem(row),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        })),
      };
      return cachedRssSnapshot;
    },

    listArticles(tag?: string): ArticleSummary[] {
      const summaries = loadAllArticleSummaries();
      if (tag === undefined) {
        return summaries.slice();
      }
      return summaries.filter((item) => item.tags.includes(tag));
    },

    listArticleRecords(): ArticleRecord[] {
      return stmtListArticleRecords.all().map(toArticleRecord);
    },

    getArticleBySlug(slug: string): ArticleDetail | undefined {
      if (cachedArticleDetails.has(slug)) {
        const hit = cachedArticleDetails.get(slug);
        if (hit !== undefined) {
          // Promote in LRU order
          cachedArticleDetails.delete(slug);
          cachedArticleDetails.set(slug, hit);
          return hit ?? undefined;
        }
      }

      const row = stmtGetArticleBySlug.get(slug);
      if (row === null) {
        cacheArticleDetail(slug, null);
        return undefined;
      }

      const record = toArticleRecord(row);
      const navList = loadArticleNav();
      const idx = navList.findIndex((item) => item.slug === slug);
      const prevNav = idx > 0 ? navList[idx - 1] : undefined;
      const nextNav = idx !== -1 && idx < navList.length - 1 ? navList[idx + 1] : undefined;

      const detail: ArticleDetail = {
        id: record.id,
        slug: record.slug,
        title: record.title,
        excerpt: record.excerpt,
        category: record.category,
        tags: record.tags,
        publishedAt: record.publishedAt,
        readingMinutes: record.readingMinutes,
        featured: record.featured,
        sections: record.sections,
        prev: prevNav ?? null,
        next: nextNav ?? null,
      };
      cacheArticleDetail(slug, detail);
      return detail;
    },

    createArticle(input: ArticleInput): ArticleRecord {
      const id = `art-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      try {
        stmtInsertArticle.run(
          id,
          input.slug,
          input.title,
          input.excerpt,
          input.category,
          JSON.stringify(input.tags),
          input.publishedAt,
          input.readingMinutes,
          input.featured ? 1 : 0,
          JSON.stringify(input.sections),
          now,
          now,
        );
      } catch (error: unknown) {
        if (isUniqueConstraintError(error)) {
          throw new ConflictError(`Article slug "${input.slug}" already exists.`);
        }
        throw error;
      }

      invalidateArticles(now);
      return { id, ...input };
    },

    updateArticle(id: string, input: ArticleInput): ArticleRecord | undefined {
      const now = new Date().toISOString();
      try {
        const result = stmtUpdateArticle.run(
          input.slug,
          input.title,
          input.excerpt,
          input.category,
          JSON.stringify(input.tags),
          input.publishedAt,
          input.readingMinutes,
          input.featured ? 1 : 0,
          JSON.stringify(input.sections),
          now,
          id,
        );
        if (result.changes === 0) {
          return undefined;
        }
      } catch (error: unknown) {
        if (isUniqueConstraintError(error)) {
          throw new ConflictError(`Article slug "${input.slug}" already exists.`);
        }
        throw error;
      }

      invalidateArticles(now);
      return { id, ...input };
    },

    deleteArticle(id: string): boolean {
      const result = stmtDeleteArticle.run(id);
      if (result.changes > 0) {
        invalidateArticles();
        return true;
      }
      return false;
    },

    listGallery(category?: GalleryCategory): GalleryItem[] {
      const items = loadAllGallery();
      if (category === undefined) {
        return items.slice();
      }
      return items.filter((item) => item.category === category);
    },

    createGalleryItem(input: GalleryItemInput): GalleryItem {
      const id = `gal-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      stmtInsertGallery.run(
        id,
        input.title,
        input.caption,
        input.location,
        input.takenAt,
        input.category,
        input.aspect,
        input.imageUrl,
        input.cameraNote,
        now,
        now,
      );
      cachedGallery = null;
      bumpVersion(now);
      return { id, ...input };
    },

    updateGalleryItem(id: string, input: GalleryItemInput): GalleryItem | undefined {
      const now = new Date().toISOString();
      const result = stmtUpdateGallery.run(
        input.title,
        input.caption,
        input.location,
        input.takenAt,
        input.category,
        input.aspect,
        input.imageUrl,
        input.cameraNote,
        now,
        id,
      );
      if (result.changes > 0) {
        cachedGallery = null;
        bumpVersion(now);
        return { id, ...input };
      }
      return undefined;
    },

    deleteGalleryItem(id: string): boolean {
      const result = stmtDeleteGallery.run(id);
      if (result.changes > 0) {
        cachedGallery = null;
        bumpVersion();
        return true;
      }
      return false;
    },

    listProjects(status?: ProjectStatus): ProjectItem[] {
      const items = loadAllProjects();
      if (status === undefined) {
        return items.slice();
      }
      return items.filter((item) => item.status === status);
    },

    createProject(input: ProjectItemInput): ProjectItem {
      const id = `prj-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      stmtInsertProject.run(
        id,
        input.name,
        input.tagline,
        input.description,
        input.year,
        input.status,
        JSON.stringify(input.techStack),
        JSON.stringify(input.highlights),
        input.repoUrl ?? null,
        input.liveUrl ?? null,
        now,
        now,
      );
      cachedProjects = null;
      bumpVersion(now);
      return { id, ...input };
    },

    updateProject(id: string, input: ProjectItemInput): ProjectItem | undefined {
      const now = new Date().toISOString();
      const result = stmtUpdateProject.run(
        input.name,
        input.tagline,
        input.description,
        input.year,
        input.status,
        JSON.stringify(input.techStack),
        JSON.stringify(input.highlights),
        input.repoUrl ?? null,
        input.liveUrl ?? null,
        now,
        id,
      );
      if (result.changes > 0) {
        cachedProjects = null;
        bumpVersion(now);
        return { id, ...input };
      }
      return undefined;
    },

    deleteProject(id: string): boolean {
      const result = stmtDeleteProject.run(id);
      if (result.changes > 0) {
        cachedProjects = null;
        bumpVersion();
        return true;
      }
      return false;
    },

    listFriends(): FriendLink[] {
      cachedFriends ??= stmtListFriends.all().map(toFriendLink);
      return cachedFriends.slice();
    },

    createFriend(input: FriendLinkInput): FriendLink {
      const id = `frd-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      stmtInsertFriend.run(
        id,
        input.name,
        input.handle,
        input.bio,
        input.url,
        input.initials,
        JSON.stringify(input.tags),
        now,
        now,
      );
      cachedFriends = null;
      bumpVersion(now);
      return { id, ...input };
    },

    updateFriend(id: string, input: FriendLinkInput): FriendLink | undefined {
      const now = new Date().toISOString();
      const result = stmtUpdateFriend.run(
        input.name,
        input.handle,
        input.bio,
        input.url,
        input.initials,
        JSON.stringify(input.tags),
        now,
        id,
      );
      if (result.changes > 0) {
        cachedFriends = null;
        bumpVersion(now);
        return { id, ...input };
      }
      return undefined;
    },

    deleteFriend(id: string): boolean {
      const result = stmtDeleteFriend.run(id);
      if (result.changes > 0) {
        cachedFriends = null;
        bumpVersion();
        return true;
      }
      return false;
    },

    createSession(token: string, expiresAt: string): void {
      stmtInsertSession.run(token, expiresAt, new Date().toISOString());
    },

    findSession(token: string): AdminSessionRecord | undefined {
      const row = stmtFindSession.get(token);
      if (row === null) {
        return undefined;
      }
      return { token: row.token, expiresAt: row.expires_at };
    },

    deleteSession(token: string): void {
      stmtDeleteSession.run(token);
    },

    purgeExpiredSessions(nowIso: string): void {
      stmtPurgeExpiredSessions.run(nowIso);
    },

    getSecret(key: string): AdminSecretRecord | undefined {
      const row = stmtGetSecret.get(key);
      if (row === null) {
        return undefined;
      }
      return { value: row.value, updatedAt: row.updated_at };
    },

    setSecret(key: string, value: string): { readonly updatedAt: string } {
      const updatedAt = new Date().toISOString();
      stmtSetSecret.run(key, value, updatedAt);
      return { updatedAt };
    },

    deleteSecret(key: string): boolean {
      const result = stmtDeleteSecret.run(key);
      return result.changes > 0;
    },
  };
}
