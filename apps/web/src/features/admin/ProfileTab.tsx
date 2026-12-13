import { type SiteProfile } from '@xiey/shared';
import { type ReactElement, type SyntheticEvent, useEffect, useState } from 'react';
import { adminApi } from './adminApi';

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
      onNotify('success', '站点信息已更新并持久化到 SQLite');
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
        <h2 className="text-lg font-bold text-slate-900">站点基础信息</h2>
        <p className="text-xs text-slate-500">展示在首页 Hero 与友链交换卡片中的个人信息。</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">SITE NAME</span>
          <input
            type="text"
            required
            value={form.siteName}
            onChange={(e) => {
              setForm({ ...form, siteName: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">AUTHOR NAME</span>
          <input
            type="text"
            required
            value={form.authorName}
            onChange={(e) => {
              setForm({ ...form, authorName: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">LOCATION</span>
          <input
            type="text"
            required
            value={form.location}
            onChange={(e) => {
              setForm({ ...form, location: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">EMAIL</span>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => {
              setForm({ ...form, email: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>
      </div>

      <label className="block space-y-1 text-xs font-medium text-slate-700">
        <span className="font-mono">ROLE</span>
        <input
          type="text"
          required
          value={form.role}
          onChange={(e) => {
            setForm({ ...form, role: e.target.value });
          }}
          className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
        />
      </label>

      <label className="block space-y-1 text-xs font-medium text-slate-700">
        <span className="font-mono">TAGLINE</span>
        <textarea
          rows={3}
          required
          value={form.tagline}
          onChange={(e) => {
            setForm({ ...form, tagline: e.target.value });
          }}
          className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900"
        />
      </label>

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
