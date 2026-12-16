import { type GalleryCategory } from '@xiey/shared';

export const GALLERY_CATEGORY_LABELS: Readonly<Record<GalleryCategory, string>> = {
  other: '随手存',
  ai: 'AI 绘图',
  game: '游戏截图',
  illustration: '插画',
  landscape: '风光',
  street: '街拍',
  minimal: '极简',
  studio: '器物',
};

export const GALLERY_CATEGORY_ORDER: readonly GalleryCategory[] = [
  'ai',
  'game',
  'illustration',
  'landscape',
  'street',
  'minimal',
  'studio',
  'other',
];

export function formatGalleryFallbackTitle(item: {
  readonly title: string;
  readonly category: GalleryCategory;
  readonly takenAt: string;
}): string {
  const trimmed = item.title.trim();
  if (trimmed !== '') {
    return trimmed;
  }
  return `${GALLERY_CATEGORY_LABELS[item.category]} · ${item.takenAt}`;
}
