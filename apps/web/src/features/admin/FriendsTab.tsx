import { type FriendLink, type FriendLinkInput } from '@xiey/shared';
import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { adminApi } from './adminApi';

interface FriendsTabProps {
  readonly token: string;
  readonly friends: readonly FriendLink[];
  readonly onReload: () => Promise<void>;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

interface FriendFormState {
  readonly name: string;
  readonly handle: string;
  readonly bio: string;
  readonly url: string;
  readonly initials: string;
  readonly tagsText: string;
}

function emptyFriendForm(): FriendFormState {
  return {
    name: '',
    handle: '@',
    bio: '',
    url: 'https://',
    initials: 'XY',
    tagsText: '前端, 独立开发',
  };
}

function friendToForm(item: FriendLink): FriendFormState {
  return {
    name: item.name,
    handle: item.handle,
    bio: item.bio,
    url: item.url,
    initials: item.initials,
    tagsText: item.tags.join(', '),
  };
}

export function FriendsTab({ token, friends, onReload, onNotify }: FriendsTabProps): ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FriendFormState>(emptyFriendForm);
  const [saving, setSaving] = useState(false);

  function startNew(): void {
    setEditingId(null);
    setForm(emptyFriendForm());
  }

  function startEdit(item: FriendLink): void {
    setEditingId(item.id);
    setForm(friendToForm(item));
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const tags = form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const payload: FriendLinkInput = {
      name: form.name.trim(),
      handle: form.handle.trim(),
      bio: form.bio.trim(),
      url: form.url.trim(),
      initials: form.initials.trim(),
      tags,
    };

    setSaving(true);
    try {
      if (editingId === null) {
        await adminApi.createFriend(token, payload);
        onNotify('success', '友链已添加');
        setForm(emptyFriendForm());
      } else {
        await adminApi.updateFriend(token, editingId, payload);
        onNotify('success', '友链已更新');
      }
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存友链失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string): Promise<void> {
    if (!window.confirm(`确定删除友链「${name}」吗？`)) {
      return;
    }
    try {
      await adminApi.deleteFriend(token, id);
      if (editingId === id) {
        startNew();
      }
      onNotify('success', '友链已删除');
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '删除失败');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.35fr]">
      <div className="geek-panel space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">友链列表 ({friends.length})</h2>
          <button
            type="button"
            onClick={startNew}
            className="geek-btn border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white"
          >
            + 新增友链
          </button>
        </div>

        {friends.length === 0 ? (
          <p className="border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
            数据库暂无友情链接。
          </p>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200">
            {friends.map((friend) => (
              <div
                key={friend.id}
                className={`flex items-start justify-between gap-3 p-3 ${
                  editingId === friend.id ? 'bg-[#fdf7ea]' : 'bg-white'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{friend.name}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {friend.handle} · {friend.url}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      startEdit(friend);
                    }}
                    className="border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDelete(friend.id, friend.name);
                    }}
                    className="border border-[#ea7c9c] bg-white px-2 py-1 font-mono text-[11px] text-[#a53b5d] hover:bg-[#fdecf1]"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        className="geek-panel space-y-4 p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {editingId === null ? '新增友链' : '编辑友链'}
          </h2>
          {editingId !== null ? (
            <button
              type="button"
              onClick={startNew}
              className="font-mono text-xs text-slate-500 underline"
            >
              取消编辑
            </button>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">NAME</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">HANDLE</span>
            <input
              type="text"
              required
              value={form.handle}
              onChange={(e) => {
                setForm({ ...form, handle: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">INITIALS (1-3字)</span>
            <input
              type="text"
              required
              maxLength={3}
              value={form.initials}
              onChange={(e) => {
                setForm({ ...form, initials: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">URL</span>
          <input
            type="url"
            required
            value={form.url}
            onChange={(e) => {
              setForm({ ...form, url: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">BIO</span>
          <textarea
            rows={2}
            required
            value={form.bio}
            onChange={(e) => {
              setForm({ ...form, bio: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">TAGS (逗号分隔)</span>
          <input
            type="text"
            required
            value={form.tagsText}
            onChange={(e) => {
              setForm({ ...form, tagsText: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? '保存中...' : editingId === null ? '添加友链' : '保存修改'}
          </button>
        </div>
      </form>
    </div>
  );
}
