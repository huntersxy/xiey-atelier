import { type SiteProfile } from '@xiey/shared';
import { type ReactElement, type SyntheticEvent, useEffect, useState } from 'react';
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
interface ProfileTabProps {
  readonly token: string;
  readonly profile: SiteProfile;
  readonly onUpdated: (profile: SiteProfile) => void;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

export function ProfileTab({ token, profile, onUpdated, onNotify }: ProfileTabProps): ReactElement {
  const [form, setForm] = useState<SiteProfile>(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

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
        <h2 className="text-xl font-bold">站点设置</h2>
        <p className="mt-1 text-sm text-slate-600">
          标签页标题留空时使用站点名称。页眉小字、板块介绍和页脚文字可留空隐藏。
        </p>
      </div>
      {groups.map((group) => (
        <fieldset
          key={group.title}
          className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2"
        >
          <legend className="pr-3 text-base font-semibold">{group.title}</legend>
          {group.fields.map((field) => {
            const Input = field.limit >= 120 ? 'textarea' : 'input';
            return (
              <label key={field.key} className="space-y-1 text-sm text-slate-700">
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
                  className="block w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
                />
              </label>
            );
          })}
        </fieldset>
      ))}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? '保存中...' : '保存站点设置'}
        </button>
      </div>
    </form>
  );
}
