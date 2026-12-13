import { type ProjectItem, type ProjectItemInput, type ProjectStatus } from '@xiey/shared';
import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { adminApi } from './adminApi';

interface ProjectsTabProps {
  readonly token: string;
  readonly projects: readonly ProjectItem[];
  readonly onReload: () => Promise<void>;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

interface ProjectFormState {
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly year: number;
  readonly status: ProjectStatus;
  readonly techStackText: string;
  readonly highlightsText: string;
  readonly repoUrl: string;
  readonly liveUrl: string;
}

function emptyProjectForm(): ProjectFormState {
  return {
    name: '',
    tagline: '',
    description: '',
    year: new Date().getFullYear(),
    status: 'active',
    techStackText: 'TypeScript, React, Bun',
    highlightsText: '',
    repoUrl: '',
    liveUrl: '',
  };
}

function projectToForm(item: ProjectItem): ProjectFormState {
  return {
    name: item.name,
    tagline: item.tagline,
    description: item.description,
    year: item.year,
    status: item.status,
    techStackText: item.techStack.join(', '),
    highlightsText: item.highlights.join('\n'),
    repoUrl: item.repoUrl ?? '',
    liveUrl: item.liveUrl ?? '',
  };
}

export function ProjectsTab({
  token,
  projects,
  onReload,
  onNotify,
}: ProjectsTabProps): ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProjectFormState>(emptyProjectForm);
  const [saving, setSaving] = useState(false);

  function startNew(): void {
    setEditingId(null);
    setForm(emptyProjectForm());
  }

  function startEdit(item: ProjectItem): void {
    setEditingId(item.id);
    setForm(projectToForm(item));
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const techStack = form.techStackText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const highlights = form.highlightsText
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const payload: ProjectItemInput = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      year: form.year,
      status: form.status,
      techStack,
      highlights,
      ...(form.repoUrl.trim() !== '' ? { repoUrl: form.repoUrl.trim() } : {}),
      ...(form.liveUrl.trim() !== '' ? { liveUrl: form.liveUrl.trim() } : {}),
    };

    setSaving(true);
    try {
      if (editingId === null) {
        await adminApi.createProject(token, payload);
        onNotify('success', '项目已创建');
        setForm(emptyProjectForm());
      } else {
        await adminApi.updateProject(token, editingId, payload);
        onNotify('success', '项目已更新');
      }
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存项目失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string): Promise<void> {
    if (!window.confirm(`确定删除项目「${name}」吗？`)) {
      return;
    }
    try {
      await adminApi.deleteProject(token, id);
      if (editingId === id) {
        startNew();
      }
      onNotify('success', '项目已删除');
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '删除失败');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.35fr]">
      <div className="geek-panel space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">项目列表 ({projects.length})</h2>
          <button
            type="button"
            onClick={startNew}
            className="geek-btn border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white"
          >
            + 新增项目
          </button>
        </div>

        {projects.length === 0 ? (
          <p className="border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
            数据库暂无项目记录。
          </p>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200">
            {projects.map((project) => (
              <div
                key={project.id}
                className={`flex items-start justify-between gap-3 p-3 ${
                  editingId === project.id ? 'bg-[#eaf7f0]/60' : 'bg-white'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{project.name}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {project.status} · {project.year}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      startEdit(project);
                    }}
                    className="border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDelete(project.id, project.name);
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
            {editingId === null ? '新增项目' : '编辑项目'}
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
          <label className="space-y-1 text-xs font-medium text-slate-700 sm:col-span-1">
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
            <span className="font-mono">YEAR</span>
            <input
              type="number"
              min={2000}
              max={2100}
              required
              value={form.year}
              onChange={(e) => {
                setForm({ ...form, year: Number(e.target.value) || 2026 });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">STATUS</span>
            <select
              value={form.status}
              onChange={(e) => {
                setForm({ ...form, status: e.target.value as ProjectStatus });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
            >
              <option value="active">active (进行中)</option>
              <option value="shipped">shipped (已发布)</option>
              <option value="experiment">experiment (实验)</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">TAGLINE</span>
          <input
            type="text"
            required
            value={form.tagline}
            onChange={(e) => {
              setForm({ ...form, tagline: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">DESCRIPTION</span>
          <textarea
            rows={2}
            required
            value={form.description}
            onChange={(e) => {
              setForm({ ...form, description: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">TECH STACK (逗号分隔)</span>
          <input
            type="text"
            required
            value={form.techStackText}
            onChange={(e) => {
              setForm({ ...form, techStackText: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">HIGHLIGHTS (每行一条)</span>
          <textarea
            rows={3}
            required
            value={form.highlightsText}
            onChange={(e) => {
              setForm({ ...form, highlightsText: e.target.value });
            }}
            placeholder="端到端类型安全&#10;SQLite 零依赖持久化"
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">REPO URL (可选)</span>
            <input
              type="url"
              value={form.repoUrl}
              onChange={(e) => {
                setForm({ ...form, repoUrl: e.target.value });
              }}
              placeholder="https://github.com/..."
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">LIVE URL (可选)</span>
            <input
              type="url"
              value={form.liveUrl}
              onChange={(e) => {
                setForm({ ...form, liveUrl: e.target.value });
              }}
              placeholder="https://..."
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? '保存中...' : editingId === null ? '添加项目' : '保存修改'}
          </button>
        </div>
      </form>
    </div>
  );
}
