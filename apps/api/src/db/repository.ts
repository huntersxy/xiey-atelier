import type {
  ArticleDetail,
  ArticleInput,
  ArticleRecord,
  ArticleSummary,
  FriendLink,
  FriendLinkInput,
  GalleryCategory,
  GalleryItem,
  GalleryItemInput,
  ProjectItem,
  ProjectItemInput,
  ProjectStatus,
  SiteProfile,
} from '@xiey/shared';

export interface AdminSessionRecord {
  readonly token: string;
  readonly expiresAt: string;
}

export interface AdminSecretRecord {
  readonly value: string;
  readonly updatedAt: string;
}

export interface TimestampedFeedItem<T> {
  readonly item: T;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RssFeedSnapshot {
  readonly profile: SiteProfile;
  readonly profileUpdatedAt: string;
  readonly articles: readonly TimestampedFeedItem<ArticleRecord>[];
  readonly gallery: readonly TimestampedFeedItem<GalleryItem>[];
  readonly projects: readonly TimestampedFeedItem<ProjectItem>[];
}

export interface SiteRepository {
  getDataVersion(): number;
  getLastUpdatedAt(): string;

  getProfile(): SiteProfile;
  updateProfile(input: SiteProfile): SiteProfile;
  getRssFeedSnapshot(): RssFeedSnapshot;

  listArticles(tag?: string): ArticleSummary[];
  listArticleRecords(): ArticleRecord[];
  getArticleBySlug(slug: string): ArticleDetail | undefined;
  createArticle(input: ArticleInput): ArticleRecord;
  updateArticle(id: string, input: ArticleInput): ArticleRecord | undefined;
  deleteArticle(id: string): boolean;

  listGallery(category?: GalleryCategory): GalleryItem[];
  createGalleryItem(input: GalleryItemInput): GalleryItem;
  updateGalleryItem(id: string, input: GalleryItemInput): GalleryItem | undefined;
  deleteGalleryItem(id: string): boolean;

  listProjects(status?: ProjectStatus): ProjectItem[];
  createProject(input: ProjectItemInput): ProjectItem;
  updateProject(id: string, input: ProjectItemInput): ProjectItem | undefined;
  deleteProject(id: string): boolean;

  listFriends(): FriendLink[];
  createFriend(input: FriendLinkInput): FriendLink;
  updateFriend(id: string, input: FriendLinkInput): FriendLink | undefined;
  deleteFriend(id: string): boolean;

  createSession(token: string, expiresAt: string): void;
  findSession(token: string): AdminSessionRecord | undefined;
  deleteSession(token: string): void;
  purgeExpiredSessions(nowIso: string): void;

  getSecret(key: string): AdminSecretRecord | undefined;
  setSecret(key: string, value: string): { readonly updatedAt: string };
  deleteSecret(key: string): boolean;
}

export class ConflictError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}
