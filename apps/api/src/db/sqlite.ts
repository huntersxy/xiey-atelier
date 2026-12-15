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
  DEFAULT_SITE_NAME,
  displaySchema,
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

interface ArticleRow {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly category: string;
  readonly tags_json: string;
  readonly published_at: string;
  readonly reading_minutes: number;
  readonly featured: number;
  readonly sections_json: string;
}

interface ArticleRowWithMeta extends ArticleRow {
  readonly created_at: string;
  readonly updated_at: string;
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

function toArticleRecord(row: ArticleRow): ArticleRecord {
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
    sections: sectionsArraySchema.parse(JSON.parse(row.sections_json)),
  };
}

function toArticleSummary(record: ArticleRecord): ArticleSummary {
  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    excerpt: record.excerpt,
    category: record.category,
    tags: record.tags,
    publishedAt: record.publishedAt,
    readingMinutes: record.readingMinutes,
    featured: record.featured,
  };
}

function toArticleNavItem(record: ArticleRecord): ArticleNavItem {
  return {
    slug: record.slug,
    title: record.title,
    publishedAt: record.publishedAt,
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

function initSchema(db: Database): void {
  db.run('PRAGMA journal_mode = WAL;');
  db.run('PRAGMA foreign_keys = ON;');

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
  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath, { create: true });
  initSchema(db);

  return {
    getProfile(): SiteProfile {
      const row = db
        .query<ProfileRow, []>(
          'SELECT display_json, site_name, author_name, role, tagline, location, email FROM site_profile WHERE id = 1',
        )
        .get();
      if (row === null) {
        return DEFAULT_PROFILE;
      }
      return {
        display: displaySchema.parse(JSON.parse(row.display_json)),
        siteName: row.site_name,
        authorName: row.author_name,
        role: row.role,
        tagline: row.tagline,
        location: row.location,
        email: row.email,
      };
    },

    updateProfile(input: SiteProfile): SiteProfile {
      db.query(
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
      ).run(
        JSON.stringify(input.display),
        input.siteName,
        input.authorName,
        input.role,
        input.tagline,
        input.location,
        input.email,
        new Date().toISOString(),
      );
      return input;
    },

    getRssFeedSnapshot(): RssFeedSnapshot {
      const profileRow = db
        .query<ProfileRowWithMeta, []>(
          'SELECT display_json, site_name, author_name, role, tagline, location, email, updated_at FROM site_profile WHERE id = 1',
        )
        .get();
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

      const articleRows = db
        .query<ArticleRowWithMeta, []>(
          'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json, created_at, updated_at FROM articles ORDER BY published_at DESC, created_at DESC',
        )
        .all();

      const galleryRows = db
        .query<GalleryRowWithMeta, []>(
          'SELECT id, title, caption, location, taken_at, category, aspect, image_url, camera_note, created_at, updated_at FROM gallery_items ORDER BY taken_at DESC, created_at DESC',
        )
        .all();

      const projectRows = db
        .query<ProjectRowWithMeta, []>(
          'SELECT id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url, created_at, updated_at FROM projects ORDER BY updated_at DESC, year DESC, created_at DESC',
        )
        .all();

      return {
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
    },

    listArticles(tag?: string): ArticleSummary[] {
      const rows = db
        .query<ArticleRow, []>(
          'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json FROM articles ORDER BY published_at DESC, created_at DESC',
        )
        .all();
      const records = rows.map(toArticleRecord);
      const filtered =
        tag === undefined ? records : records.filter((item) => item.tags.includes(tag));
      return filtered.map(toArticleSummary);
    },

    listArticleRecords(): ArticleRecord[] {
      const rows = db
        .query<ArticleRow, []>(
          'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json FROM articles ORDER BY published_at DESC, created_at DESC',
        )
        .all();
      return rows.map(toArticleRecord);
    },

    getArticleBySlug(slug: string): ArticleDetail | undefined {
      const rows = db
        .query<ArticleRow, []>(
          'SELECT id, slug, title, excerpt, category, tags_json, published_at, reading_minutes, featured, sections_json FROM articles ORDER BY published_at DESC, created_at DESC',
        )
        .all();
      const records = rows.map(toArticleRecord);
      const idx = records.findIndex((item) => item.slug === slug);
      if (idx === -1) {
        return undefined;
      }
      const current = records[idx];
      if (current === undefined) {
        return undefined;
      }
      const prevRecord = idx > 0 ? records[idx - 1] : undefined;
      const nextRecord = idx < records.length - 1 ? records[idx + 1] : undefined;

      return {
        ...toArticleSummary(current),
        sections: current.sections,
        prev: prevRecord !== undefined ? toArticleNavItem(prevRecord) : null,
        next: nextRecord !== undefined ? toArticleNavItem(nextRecord) : null,
      };
    },

    createArticle(input: ArticleInput): ArticleRecord {
      const id = `art-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      try {
        db.query(
          `
          INSERT INTO articles (
            id, slug, title, excerpt, category, tags_json, published_at,
            reading_minutes, featured, sections_json, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
        ).run(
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

      return { id, ...input };
    },

    updateArticle(id: string, input: ArticleInput): ArticleRecord | undefined {
      const now = new Date().toISOString();
      try {
        const result = db
          .query(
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
          )
          .run(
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

      return { id, ...input };
    },

    deleteArticle(id: string): boolean {
      const result = db.query('DELETE FROM articles WHERE id = ?').run(id);
      return result.changes > 0;
    },

    listGallery(category?: GalleryCategory): GalleryItem[] {
      const rows =
        category === undefined
          ? db
              .query<GalleryRow, []>(
                'SELECT id, title, caption, location, taken_at, category, aspect, image_url, camera_note FROM gallery_items ORDER BY taken_at DESC, created_at DESC',
              )
              .all()
          : db
              .query<GalleryRow, [string]>(
                'SELECT id, title, caption, location, taken_at, category, aspect, image_url, camera_note FROM gallery_items WHERE category = ? ORDER BY taken_at DESC, created_at DESC',
              )
              .all(category);
      return rows.map(toGalleryItem);
    },

    createGalleryItem(input: GalleryItemInput): GalleryItem {
      const id = `gal-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      db.query(
        `
        INSERT INTO gallery_items (
          id, title, caption, location, taken_at, category, aspect, image_url, camera_note, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      ).run(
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
      return { id, ...input };
    },

    updateGalleryItem(id: string, input: GalleryItemInput): GalleryItem | undefined {
      const result = db
        .query(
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
        )
        .run(
          input.title,
          input.caption,
          input.location,
          input.takenAt,
          input.category,
          input.aspect,
          input.imageUrl,
          input.cameraNote,
          new Date().toISOString(),
          id,
        );
      return result.changes > 0 ? { id, ...input } : undefined;
    },

    deleteGalleryItem(id: string): boolean {
      const result = db.query('DELETE FROM gallery_items WHERE id = ?').run(id);
      return result.changes > 0;
    },

    listProjects(status?: ProjectStatus): ProjectItem[] {
      const rows =
        status === undefined
          ? db
              .query<ProjectRow, []>(
                'SELECT id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url FROM projects ORDER BY year DESC, created_at DESC',
              )
              .all()
          : db
              .query<ProjectRow, [string]>(
                'SELECT id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url FROM projects WHERE status = ? ORDER BY year DESC, created_at DESC',
              )
              .all(status);
      return rows.map(toProjectItem);
    },

    createProject(input: ProjectItemInput): ProjectItem {
      const id = `prj-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      db.query(
        `
        INSERT INTO projects (
          id, name, tagline, description, year, status, tech_stack_json, highlights_json, repo_url, live_url, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      ).run(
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
      return { id, ...input };
    },

    updateProject(id: string, input: ProjectItemInput): ProjectItem | undefined {
      const result = db
        .query(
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
        )
        .run(
          input.name,
          input.tagline,
          input.description,
          input.year,
          input.status,
          JSON.stringify(input.techStack),
          JSON.stringify(input.highlights),
          input.repoUrl ?? null,
          input.liveUrl ?? null,
          new Date().toISOString(),
          id,
        );
      return result.changes > 0 ? { id, ...input } : undefined;
    },

    deleteProject(id: string): boolean {
      const result = db.query('DELETE FROM projects WHERE id = ?').run(id);
      return result.changes > 0;
    },

    listFriends(): FriendLink[] {
      const rows = db
        .query<FriendRow, []>(
          'SELECT id, name, handle, bio, url, initials, tags_json FROM friend_links ORDER BY created_at DESC',
        )
        .all();
      return rows.map(toFriendLink);
    },

    createFriend(input: FriendLinkInput): FriendLink {
      const id = `frd-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      db.query(
        `
        INSERT INTO friend_links (
          id, name, handle, bio, url, initials, tags_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      ).run(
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
      return { id, ...input };
    },

    updateFriend(id: string, input: FriendLinkInput): FriendLink | undefined {
      const result = db
        .query(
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
        )
        .run(
          input.name,
          input.handle,
          input.bio,
          input.url,
          input.initials,
          JSON.stringify(input.tags),
          new Date().toISOString(),
          id,
        );
      return result.changes > 0 ? { id, ...input } : undefined;
    },

    deleteFriend(id: string): boolean {
      const result = db.query('DELETE FROM friend_links WHERE id = ?').run(id);
      return result.changes > 0;
    },

    createSession(token: string, expiresAt: string): void {
      db.query('INSERT INTO admin_sessions (token, expires_at, created_at) VALUES (?, ?, ?)').run(
        token,
        expiresAt,
        new Date().toISOString(),
      );
    },

    findSession(token: string): AdminSessionRecord | undefined {
      const row = db
        .query<SessionRow, [string]>('SELECT token, expires_at FROM admin_sessions WHERE token = ?')
        .get(token);
      if (row === null) {
        return undefined;
      }
      return { token: row.token, expiresAt: row.expires_at };
    },

    deleteSession(token: string): void {
      db.query('DELETE FROM admin_sessions WHERE token = ?').run(token);
    },

    purgeExpiredSessions(nowIso: string): void {
      db.query('DELETE FROM admin_sessions WHERE expires_at <= ?').run(nowIso);
    },

    getSecret(key: string): AdminSecretRecord | undefined {
      const row = db
        .query<SecretRow, [string]>('SELECT value, updated_at FROM admin_secrets WHERE key = ?')
        .get(key);
      if (row === null) {
        return undefined;
      }
      return { value: row.value, updatedAt: row.updated_at };
    },

    setSecret(key: string, value: string): { readonly updatedAt: string } {
      const updatedAt = new Date().toISOString();
      db.query(
        `
        INSERT INTO admin_secrets (key, value, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
          value = excluded.value,
          updated_at = excluded.updated_at
        `,
      ).run(key, value, updatedAt);
      return { updatedAt };
    },

    deleteSecret(key: string): boolean {
      const result = db.query('DELETE FROM admin_secrets WHERE key = ?').run(key);
      return result.changes > 0;
    },
  };
}
