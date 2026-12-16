import {
  DEFAULT_FRIENDS_IMAGE_URL,
  DEFAULT_HERO_IMAGE_URL,
  DEFAULT_NOTEBOOK_IMAGE_URL,
  type SiteProfile,
} from '@xiey/shared';
import {
  type ChangeEvent,
  type ReactElement,
  type SyntheticEvent,
  useEffect,
  useState,
} from 'react';
import { resolveMediaUrl } from '@/lib/api';
import { type AspectPreset, fetchImageUrlAsFile, formatBytes } from '@/lib/imageProcessor';
import { adminApi } from './adminApi';
import { ImageCropUploadModal } from './ImageCropUploadModal';

const groups = [
  {
    title: '站点与浏览器',
    fields: [
      { key: 'siteName', label: '站点名称', limit: 64, display: false },
      { key: 'tabTitle', label: '首页标签页标题', limit: 100, display: true },
      { key: 'headerNote', label: '页眉小字', limit: 40, display: true },
    ],
  },
  {
    title: '首页与作者',
    fields: [
      { key: 'tagline', label: '站点简介', limit: 240, display: false },
      { key: 'authorName', label: '作者名称', limit: 64, display: false },
      { key: 'role', label: '作者身份', limit: 100, display: false },
      { key: 'location', label: '所在地', limit: 64, display: false },
      { key: 'email', label: '友链联系邮箱', limit: 254, display: false },
    ],
  },
  {
    title: '首页板块',
    fields: [
      { key: 'articlesIntro', label: '文章介绍', limit: 160, display: true },
      { key: 'galleryIntro', label: '画廊介绍', limit: 160, display: true },
      { key: 'projectsIntro', label: '项目集介绍', limit: 160, display: true },
      { key: 'friendsIntro', label: '友情链接介绍', limit: 160, display: true },
    ],
  },
  {
    title: '页脚',
    fields: [
      { key: 'footerNote', label: '页脚说明', limit: 120, display: true },
      { key: 'footerCredit', label: '页脚右侧文字', limit: 80, display: true },
    ],
  },
] as const;

interface ProfileImageFieldConfig {
  readonly key: 'logoUrl' | 'avatarUrl' | 'heroImageUrl' | 'notebookImageUrl' | 'friendsImageUrl';
  readonly label: string;
  readonly hint: string;
  readonly placeholder: string;
  readonly defaultValue: string;
  readonly defaultAspect: AspectPreset;
  readonly defaultMaxEdge: number;
  readonly circularPreview?: boolean;
}

const imageFields: readonly ProfileImageFieldConfig[] = [
  {
    key: 'avatarUrl',
    label: '站长头像（首页圆形头像）',
    hint: '显示在首页封面向下叠压的圆形头像位（推荐 1:1），留空时自动显示作者名首字。',
    placeholder: '/art/avatar.webp 或 https://...',
    defaultValue: '',
    defaultAspect: '1:1',
    defaultMaxEdge: 512,
    circularPreview: true,
  },
  {
    key: 'logoUrl',
    label: '站点 Logo / Favicon',
    hint: '显示在桌面端顶栏左上角与浏览器标签图标，留空时自动显示站点首字母。',
    placeholder: '/art/logo.png 或 https://...',
    defaultValue: '',
    defaultAspect: '1:1',
    defaultMaxEdge: 512,
  },
  {
    key: 'heroImageUrl',
    label: '首页顶部通栏封面图',
    hint: '撑满屏幕宽度并固定左右边缘、居中缩放对齐；图片过高时可通过下方滑块调整纵向偏移，留空则切换为无封面清透版式。',
    placeholder: DEFAULT_HERO_IMAGE_URL,
    defaultValue: DEFAULT_HERO_IMAGE_URL,
    defaultAspect: '16:9',
    defaultMaxEdge: 1920,
  },
  {
    key: 'notebookImageUrl',
    label: '首页平衡卡片插图',
    hint: '显示在文章区平衡卡片右侧（推荐 4:3），留空则仅展示动态摘要与热力图。',
    placeholder: DEFAULT_NOTEBOOK_IMAGE_URL,
    defaultValue: DEFAULT_NOTEBOOK_IMAGE_URL,
    defaultAspect: '4:3',
    defaultMaxEdge: 1200,
  },
  {
    key: 'friendsImageUrl',
    label: '友链区插图',
    hint: '显示在首页底部友链交换横幅左侧（推荐 1:1），留空则隐藏插图。',
    placeholder: DEFAULT_FRIENDS_IMAGE_URL,
    defaultValue: DEFAULT_FRIENDS_IMAGE_URL,
    defaultAspect: '1:1',
    defaultMaxEdge: 800,
  },
];

type ImageFieldKey = ProfileImageFieldConfig['key'];

interface PendingCropTask {
  readonly field: ProfileImageFieldConfig;
  readonly file: File;
}

interface ProfileTabProps {
  readonly token: string;
  readonly profile: SiteProfile;
  readonly onUpdated: (profile: SiteProfile) => void;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

export function ProfileTab({ token, profile, onUpdated, onNotify }: ProfileTabProps): ReactElement {
  const [form, setForm] = useState<SiteProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<ImageFieldKey | null>(null);
  const [pendingCrop, setPendingCrop] = useState<PendingCropTask | null>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  function handleSelectImageFile(
    field: ProfileImageFieldConfig,
    event: ChangeEvent<HTMLInputElement>,
  ): void {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }
    setPendingCrop({ field, file });
  }

  async function handleRecropExisting(field: ProfileImageFieldConfig): Promise<void> {
    const rawUrl = form.display[field.key].trim();
    if (rawUrl === '') {
      return;
    }
    setUploadingKey(field.key);
    try {
      const file = await fetchImageUrlAsFile(resolveMediaUrl(rawUrl), field.key);
      setPendingCrop({ field, file });
    } catch (err: unknown) {
      onNotify(
        'error',
        err instanceof Error ? err.message : '无法读取当前图片进行裁剪，请重新选择本地文件',
      );
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleConfirmCropUpload(
    field: ProfileImageFieldConfig,
    processedFile: File,
    meta: {
      readonly originalBytes: number;
      readonly finalBytes: number;
      readonly width: number;
      readonly height: number;
      readonly convertedToWebp: boolean;
    },
  ): Promise<void> {
    setUploadingKey(field.key);
    try {
      const uploaded = await adminApi.uploadImage(token, processedFile);
      setForm((prev) => ({
        ...prev,
        display: { ...prev.display, [field.key]: uploaded.url },
      }));
      setPendingCrop(null);
      const summary = meta.convertedToWebp
        ? `已裁剪并压缩为 WebP（${String(meta.width)}×${String(meta.height)} · ${formatBytes(meta.finalBytes)}），点击「保存站点设置」后生效`
        : `图片已上传到本地（${formatBytes(meta.finalBytes)}），点击「保存站点设置」后生效`;
      onNotify('success', summary);
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await adminApi.updateProfile(token, form);
      onUpdated(res.profile);
      onNotify('success', '站点设置已保存');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(e);
      }}
      className="geek-panel space-y-5 p-6"
    >
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">站点设置</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          标签页标题留空时使用站点名称。Logo
          与首页图片支持外链或本地上传，上传时支持手动框选裁剪并自动压缩为 WebP。
        </p>
      </div>

      <fieldset className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
        <legend className="pr-3 text-base font-semibold text-slate-900 dark:text-slate-100">
          Logo 与首页图片
        </legend>
        {imageFields.map((field) => {
          const currentValue = form.display[field.key];
          const isUploading = uploadingKey === field.key;
          return (
            <div
              key={field.key}
              className="flex flex-col justify-between gap-2.5 border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-slate-300 bg-white dark:border-slate-700 dark:bg-[#dce2ec] ${
                    field.circularPreview === true ? 'rounded-full' : ''
                  }`}
                >
                  {currentValue.trim() !== '' ? (
                    <img
                      src={resolveMediaUrl(currentValue)}
                      alt={field.label}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-mono text-xs font-semibold text-slate-400 dark:text-slate-600">
                      {field.key === 'avatarUrl'
                        ? (Array.from(form.authorName.trim())[0]?.toUpperCase() ?? '站')
                        : field.key === 'logoUrl'
                          ? (Array.from(form.siteName.trim())[0]?.toUpperCase() ?? 'LOGO')
                          : 'NONE'}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {field.label}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {currentValue.trim() !== '' ? (
                        <button
                          type="button"
                          disabled={uploadingKey !== null}
                          onClick={() => {
                            void handleRecropExisting(field);
                          }}
                          className="border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5b5bd6] hover:border-[#5b5bd6] hover:bg-[#5b5bd6]/5 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-[#a5b4fc] dark:hover:border-[#818cf8]"
                        >
                          裁剪
                        </button>
                      ) : null}
                      {field.defaultValue !== '' && currentValue !== field.defaultValue ? (
                        <button
                          type="button"
                          onClick={() => {
                            setForm({
                              ...form,
                              display: { ...form.display, [field.key]: field.defaultValue },
                            });
                          }}
                          className="border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                        >
                          恢复默认
                        </button>
                      ) : null}
                      {currentValue !== '' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setForm({
                              ...form,
                              display: { ...form.display, [field.key]: '' },
                            });
                          }}
                          className="border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 hover:border-[#ea7c9c] hover:text-[#a53b5d] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-[#ea7c9c] dark:hover:text-[#f29bb5]"
                        >
                          清空
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {field.hint}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={500}
                  placeholder={field.placeholder}
                  value={currentValue}
                  onChange={(e) => {
                    setForm({
                      ...form,
                      display: { ...form.display, [field.key]: e.target.value },
                    });
                  }}
                  className="block min-w-0 flex-1 border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                />
                <label
                  className={`shrink-0 cursor-pointer border border-slate-800 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950 ${
                    uploadingKey !== null ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  {isUploading ? '处理中...' : '上传 / 裁剪'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingKey !== null}
                    onChange={(e) => {
                      handleSelectImageFile(field, e);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
              {field.key === 'heroImageUrl' && currentValue.trim() !== '' ? (
                <div className="space-y-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      过高图片纵向偏移
                    </span>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { label: '顶 0%', value: 0 },
                          { label: '中 50%', value: 50 },
                          { label: '底 100%', value: 100 },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              display: { ...prev.display, heroImageOffsetY: preset.value },
                            }));
                          }}
                          className={`border px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                            form.display.heroImageOffsetY === preset.value
                              ? 'border-[#5b5bd6] bg-[#5b5bd6]/10 text-[#5b5bd6] dark:border-[#818cf8] dark:bg-[#818cf8]/15 dark:text-[#c7d2fe]'
                              : 'border-slate-300 bg-white text-slate-600 hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                      <span className="ml-1 min-w-[34px] text-right font-mono text-[11px] font-semibold tabular-nums text-[#5b5bd6] dark:text-[#a5b4fc]">
                        {String(form.display.heroImageOffsetY)}%
                      </span>
                    </div>
                  </div>
                  <div className="h-24 w-full overflow-hidden border border-slate-300 bg-[#0e121e] dark:border-slate-700">
                    <img
                      src={resolveMediaUrl(currentValue)}
                      alt="头图纵向偏移预览"
                      referrerPolicy="no-referrer"
                      style={{
                        objectPosition: `50% ${String(form.display.heroImageOffsetY)}%`,
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    aria-label="过高图片纵向偏移百分比"
                    value={form.display.heroImageOffsetY}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setForm((prev) => ({
                        ...prev,
                        display: { ...prev.display, heroImageOffsetY: next },
                      }));
                    }}
                    className="h-1.5 w-full cursor-pointer accent-[#5b5bd6] dark:accent-[#818cf8]"
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </fieldset>

      {pendingCrop !== null ? (
        <ImageCropUploadModal
          file={pendingCrop.file}
          title={pendingCrop.field.label}
          defaultAspect={pendingCrop.field.defaultAspect}
          defaultMaxEdge={pendingCrop.field.defaultMaxEdge}
          onCancel={() => {
            setPendingCrop(null);
          }}
          onConfirm={(processedFile, meta) =>
            handleConfirmCropUpload(pendingCrop.field, processedFile, meta)
          }
        />
      ) : null}

      {groups.map((group) => (
        <fieldset
          key={group.title}
          className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800"
        >
          <legend className="pr-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            {group.title}
          </legend>
          {group.fields.map((field) => {
            const Input = field.limit >= 120 ? 'textarea' : 'input';
            return (
              <label
                key={field.key}
                className="space-y-1 text-sm text-slate-700 dark:text-slate-300"
              >
                <span>{field.label}</span>
                <Input
                  type={field.key === 'email' ? 'email' : 'text'}
                  required={!field.display}
                  maxLength={field.limit}
                  placeholder={field.key === 'tabTitle' ? form.siteName : undefined}
                  value={field.display ? form.display[field.key] : form[field.key]}
                  onChange={(e) => {
                    const value = e.target.value;
                    setForm(
                      field.display
                        ? { ...form, display: { ...form.display, [field.key]: value } }
                        : { ...form, [field.key]: value },
                    );
                  }}
                  className="block w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                />
              </label>
            );
          })}
          {group.title === '站点与浏览器' ? (
            <div className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="profile-site-url">站点访问地址（RSS 链接域名）</label>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      display: { ...prev.display, siteUrl: window.location.origin },
                    }));
                  }}
                  className="border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                >
                  填入当前域名
                </button>
              </div>
              <input
                id="profile-site-url"
                type="url"
                maxLength={240}
                placeholder="https://example.com（留空则自动回退默认地址）"
                value={form.display.siteUrl}
                onChange={(e) => {
                  const value = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    display: { ...prev.display, siteUrl: value },
                  }));
                }}
                className="block w-full border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
              />
            </div>
          ) : null}
        </fieldset>
      ))}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[3px_3px_0_0_#090d14] dark:hover:bg-white"
        >
          {saving ? '保存中...' : '保存站点设置'}
        </button>
      </div>
    </form>
  );
}
