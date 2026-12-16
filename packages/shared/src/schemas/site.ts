import { z } from 'zod';

export const DEFAULT_SITE_NAME = '我的小站';
export const DEFAULT_HERO_IMAGE_URL = '/art/hero-desk.jpg';
export const DEFAULT_NOTEBOOK_IMAGE_URL = '/art/notebook-doodle.jpg';
export const DEFAULT_FRIENDS_IMAGE_URL = '/art/cat-terminal.jpg';

const safeImageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => {
      if (value === '') {
        return true;
      }
      if (value.startsWith('/') && !value.startsWith('//')) {
        return true;
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { error: 'Image URL must be a root-relative path (/...) or an http(s) URL' },
  );

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  timestamp: z.iso.datetime(),
  uptimeSeconds: z.number().nonnegative(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  requestId: z.string().min(1),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

const safeSiteUrlSchema = z
  .string()
  .trim()
  .max(240)
  .refine(
    (value) => {
      if (value === '') {
        return true;
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { error: 'Site URL must be empty or a valid http(s) URL' },
  )
  .transform((value) => (value === '' ? '' : value.replace(/\/+$/, '')));

export const displaySchema = z.object({
  tabTitle: z.string().trim().max(100).default(''),
  siteUrl: safeSiteUrlSchema.default(''),
  headerNote: z.string().trim().max(40).default('PERSONAL SITE'),
  logoUrl: safeImageUrlSchema.default(''),
  avatarUrl: safeImageUrlSchema.default(''),
  heroImageUrl: safeImageUrlSchema.default(DEFAULT_HERO_IMAGE_URL),
  heroImageOffsetY: z.number().min(0).max(100).default(50),
  notebookImageUrl: safeImageUrlSchema.default(DEFAULT_NOTEBOOK_IMAGE_URL),
  friendsImageUrl: safeImageUrlSchema.default(DEFAULT_FRIENDS_IMAGE_URL),
  footerNote: z.string().trim().max(120).default('记录生活，分享所见。'),
  footerCredit: z.string().trim().max(80).default(''),
  articlesIntro: z.string().trim().max(160).default('分享文章、笔记与随笔。'),
  galleryIntro: z.string().trim().max(160).default('浏览摄影与绘画作品，点击图片可放大查看。'),
  projectsIntro: z.string().trim().max(160).default('这里收录了我的项目和作品。'),
  friendsIntro: z.string().trim().max(160).default('一些值得一逛的朋友网站。'),
});
export const siteProfileSchema = z.object({
  display: displaySchema.prefault({}),
  siteName: z.string().trim().min(1).max(64),
  authorName: z.string().min(1).max(64),
  role: z.string().min(1).max(100),
  tagline: z.string().min(1).max(240),
  location: z.string().min(1).max(64),
  email: z.email(),
});
export type SiteProfile = z.infer<typeof siteProfileSchema>;

export const articleSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(1).max(120),
  excerpt: z.string().min(1).max(280),
  category: z.string().min(1).max(32),
  tags: z.array(z.string().min(1).max(24)).min(1),
  publishedAt: z.iso.date(),
  readingMinutes: z.number().int().positive(),
  featured: z.boolean(),
});
export type ArticleSummary = z.infer<typeof articleSummarySchema>;

export const articleSectionSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  heading: z.string().min(1).max(120),
  paragraphs: z.array(z.string().min(1)).min(1),
});
export type ArticleSection = z.infer<typeof articleSectionSchema>;

export const articleNavItemSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(1).max(120),
  publishedAt: z.iso.date(),
});
export type ArticleNavItem = z.infer<typeof articleNavItemSchema>;

export const articleDetailSchema = articleSummarySchema.extend({
  sections: z.array(articleSectionSchema).min(1),
  prev: articleNavItemSchema.nullable(),
  next: articleNavItemSchema.nullable(),
});
export type ArticleDetail = z.infer<typeof articleDetailSchema>;

export const articlesQuerySchema = z.object({
  tag: z.string().trim().min(1).max(24).optional(),
});
export type ArticlesQuery = z.infer<typeof articlesQuerySchema>;

export const galleryCategorySchema = z.enum([
  'ai',
  'game',
  'illustration',
  'landscape',
  'street',
  'minimal',
  'studio',
  'other',
]);
export type GalleryCategory = z.infer<typeof galleryCategorySchema>;

export const galleryAspectSchema = z.enum(['landscape', 'portrait', 'square']);
export type GalleryAspect = z.infer<typeof galleryAspectSchema>;

export const galleryItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().max(80).default(''),
  caption: z.string().trim().max(200).default(''),
  location: z.string().trim().max(80).default(''),
  takenAt: z.iso.date(),
  category: galleryCategorySchema.default('other'),
  aspect: galleryAspectSchema.default('landscape'),
  imageUrl: z.string().min(1),
  cameraNote: z.string().trim().max(80).default(''),
});
export type GalleryItem = z.infer<typeof galleryItemSchema>;

export const galleryQuerySchema = z.object({
  category: galleryCategorySchema.optional(),
});
export type GalleryQuery = z.infer<typeof galleryQuerySchema>;

export const projectStatusSchema = z.enum(['active', 'shipped', 'experiment']);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

export const projectItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  tagline: z.string().min(1).max(140),
  description: z.string().min(1).max(320),
  year: z.number().int().min(2000).max(2100),
  status: projectStatusSchema,
  techStack: z.array(z.string().min(1).max(32)).min(1),
  highlights: z.array(z.string().min(1).max(120)).min(1),
  repoUrl: z.url().optional(),
  liveUrl: z.url().optional(),
});
export type ProjectItem = z.infer<typeof projectItemSchema>;

export const projectsQuerySchema = z.object({
  status: projectStatusSchema.optional(),
});
export type ProjectsQuery = z.infer<typeof projectsQuerySchema>;

export const friendLinkSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(64),
  handle: z.string().min(1).max(40),
  bio: z.string().min(1).max(160),
  url: z.url(),
  initials: z.string().min(1).max(3),
  tags: z.array(z.string().min(1).max(24)).min(1),
});
export type FriendLink = z.infer<typeof friendLinkSchema>;

export const homeFeedSchema = z.object({
  profile: siteProfileSchema,
  articles: z.array(articleSummarySchema),
  gallery: z.array(galleryItemSchema),
  projects: z.array(projectItemSchema),
  friends: z.array(friendLinkSchema),
  updatedAt: z.iso.datetime(),
});
export type HomeFeed = z.infer<typeof homeFeedSchema>;

export const rssFeedTypeSchema = z.enum(['all', 'articles', 'gallery', 'projects']);
export type RssFeedType = z.infer<typeof rssFeedTypeSchema>;

export const rssQuerySchema = z.object({
  type: rssFeedTypeSchema.default('all'),
  tag: z.string().trim().min(1).max(24).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type RssQuery = z.infer<typeof rssQuerySchema>;

export const adminLoginRequestSchema = z.object({
  password: z.string().min(1),
});
export type AdminLoginRequest = z.infer<typeof adminLoginRequestSchema>;

export const adminLoginResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.iso.datetime(),
});
export type AdminLoginResponse = z.infer<typeof adminLoginResponseSchema>;

export const adminSessionSchema = z.object({
  authenticated: z.boolean(),
  expiresAt: z.iso.datetime().optional(),
});
export type AdminSession = z.infer<typeof adminSessionSchema>;

export const articleRecordSchema = articleSummarySchema.extend({
  sections: z.array(articleSectionSchema).min(1),
});
export type ArticleRecord = z.infer<typeof articleRecordSchema>;

export const articleInputSchema = articleRecordSchema.omit({ id: true });
export type ArticleInput = z.infer<typeof articleInputSchema>;

export const galleryItemInputSchema = galleryItemSchema.omit({ id: true });
export type GalleryItemInput = z.infer<typeof galleryItemInputSchema>;

export const projectItemInputSchema = projectItemSchema.omit({ id: true });
export type ProjectItemInput = z.infer<typeof projectItemInputSchema>;

export const friendLinkInputSchema = friendLinkSchema.omit({ id: true });
export type FriendLinkInput = z.infer<typeof friendLinkInputSchema>;

export const githubImportRequestSchema = z.object({
  source: z.string().trim().min(1).max(200),
  token: z.string().trim().max(256).optional(),
  useSavedToken: z.boolean().default(true),
  limit: z.number().int().min(1).max(30).default(12),
  includeForks: z.boolean().default(false),
});
export type GithubImportRequest = z.infer<typeof githubImportRequestSchema>;

export const githubTokenSaveRequestSchema = z.object({
  token: z.string().trim().min(1).max(256),
});
export type GithubTokenSaveRequest = z.infer<typeof githubTokenSaveRequestSchema>;

export const githubTokenStatusSchema = z.object({
  configured: z.boolean(),
  maskedToken: z.string().nullable(),
  updatedAt: z.iso.datetime().nullable(),
});
export type GithubTokenStatus = z.infer<typeof githubTokenStatusSchema>;

export const uploadedImageResponseSchema = z.object({
  url: z.string().min(1),
  filename: z.string().min(1),
  contentType: z.string().min(1),
  size: z.number().int().positive(),
});
export type UploadedImageResponse = z.infer<typeof uploadedImageResponseSchema>;

export const githubImportCandidateSchema = z.object({
  fullName: z.string().min(1),
  stars: z.number().int().nonnegative(),
  forks: z.number().int().nonnegative(),
  archived: z.boolean(),
  isPrivate: z.boolean(),
  alreadyExists: z.boolean(),
  project: projectItemInputSchema,
});
export type GithubImportCandidate = z.infer<typeof githubImportCandidateSchema>;

export const githubImportResponseSchema = z.object({
  mode: z.enum(['repo', 'user']),
  target: z.string().min(1),
  candidates: z.array(githubImportCandidateSchema),
});
export type GithubImportResponse = z.infer<typeof githubImportResponseSchema>;
