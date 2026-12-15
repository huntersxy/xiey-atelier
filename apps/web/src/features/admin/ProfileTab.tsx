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
import { adminApi } from './adminApi';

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

const imageFields = [
  {
    key: 'logoUrl',
    label: '站点 Logo / Favicon',
    hint: '显示在顶栏左上角与浏览器标签图标，留空时自动显示站点首字母。',
    placeholder: '/art/logo.png 或 https://...',
    defaultValue: '',
  },
  {
    key: 'heroImageUrl',
    label: '首页主视觉图片',
    hint: '显示在首页顶部右侧插画框，留空则隐藏该图片区域。',
    placeholder: DEFAULT_HERO_IMAGE_URL,
    defaultValue: DEFAULT_HERO_IMAGE_URL,
  },
  {
    key: 'notebookImageUrl',
    label: '首页平衡卡片插图',
    hint: '显示在文章区平衡卡片右侧，留空则仅展示动态摘要与热力图。',
    placeholder: DEFAULT_NOTEBOOK_IMAGE_URL,
    defaultValue: DEFAULT_NOTEBOOK_IMAGE_URL,
  },
  {
    key: 'friendsImageUrl',
    label: '友链区插图',
    hint: '显示在首页底部友链交换横幅左侧，留空则隐藏插图。',
    placeholder: DEFAULT_FRIENDS_IMAGE_URL,
    defaultValue: DEFAULT_FRIENDS_IMAGE_URL,
  },
] as const;

type ImageFieldKey = (typeof imageFields)[number]['key'];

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

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  async function handleUploadImage(
    key: ImageFieldKey,
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }

    setUploadingKey(key);
    try {
      const uploaded = await adminApi.uploadImage(token, file);
      setForm((prev) => ({
        ...prev,
        display: { ...prev.display, [key]: uploaded.url },
      }));
      onNotify('success', '图片已上传到本地，点击「保存站点设置」后生效');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '图片上传失败');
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
          标签页标题留空时使用站点名称。Logo、首页图片支持填写链接或直接上传至服务端本地保存（PNG /
          JPG / WebP / GIF / ICO，单张不超过 5MB）。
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
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden border border-slate-300 bg-white dark:border-slate-700 dark:bg-[#dce2ec]">
                  {currentValue.trim() !== '' ? (
                    <img
                      src={resolveMediaUrl(currentValue)}
                      alt={field.label}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-mono text-[10px] text-slate-400 dark:text-slate-600">
                      {field.key === 'logoUrl'
                        ? (Array.from(form.siteName)[0]?.toUpperCase() ?? 'LOGO')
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
                  {isUploading ? '上传中...' : '上传本地'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon"
                    disabled={uploadingKey !== null}
                    onChange={(e) => {
                      void handleUploadImage(field.key, e);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </fieldset>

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
