import {
  type GithubImportCandidate,
  type GithubImportResponse,
  type GithubTokenStatus,
  type ProjectItem,
  type ProjectItemInput,
  type ProjectStatus,
} from '@xiey/shared';
import { type ReactElement, type SyntheticEvent, useEffect, useState } from 'react';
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

function projectInputToForm(item: ProjectItemInput): ProjectFormState {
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

  const [githubSource, setGithubSource] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [savedTokenStatus, setSavedTokenStatus] = useState<GithubTokenStatus | null>(null);
  const [savingToken, setSavingToken] = useState(false);
  const [includeForks, setIncludeForks] = useState(false);
  const [importLimit, setImportLimit] = useState(12);
  const [fetchingGithub, setFetchingGithub] = useState(false);
  const [importingGithub, setImportingGithub] = useState(false);
  const [importResult, setImportResult] = useState<GithubImportResponse | null>(null);
  const [selectedNames, setSelectedNames] = useState<readonly string[]>([]);

  useEffect(() => {
    let active = true;
    void adminApi
      .getGithubTokenStatus(token)
      .then((status) => {
        if (active) {
          setSavedTokenStatus(status);
        }
      })
      .catch(() => {
        if (active) {
          setSavedTokenStatus(null);
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSaveGithubToken(): Promise<void> {
    const trimmed = githubToken.trim();
    if (trimmed === '') {
      onNotify('error', '请先输入要保存的 GitHub Token');
      return;
    }

    setSavingToken(true);
    try {
      const status = await adminApi.saveGithubToken(token, trimmed);
      setSavedTokenStatus(status);
      setGithubToken('');
      onNotify('success', 'GitHub Token 已加密保存到服务端');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存 GitHub Token 失败');
    } finally {
      setSavingToken(false);
    }
  }

  async function handleDeleteGithubToken(): Promise<void> {
    setSavingToken(true);
    try {
      const status = await adminApi.deleteGithubToken(token);
      setSavedTokenStatus(status);
      onNotify('success', '已清除服务端保存的 GitHub Token');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '清除 GitHub Token 失败');
    } finally {
      setSavingToken(false);
    }
  }

  function startNew(): void {
    setEditingId(null);
    setForm(emptyProjectForm());
  }

  function startEdit(item: ProjectItem): void {
    setEditingId(item.id);
    setForm(projectInputToForm(item));
  }

  function fillFormFromCandidate(candidate: GithubImportCandidate): void {
    setEditingId(null);
    setForm(projectInputToForm(candidate.project));
    onNotify('success', `已将「${candidate.fullName}」填入表单，可微调后保存`);
  }

  function toggleSelectCandidate(fullName: string): void {
    setSelectedNames((prev) =>
      prev.includes(fullName) ? prev.filter((name) => name !== fullName) : [...prev, fullName],
    );
  }

  async function handleFetchGithub(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmedSource = githubSource.trim();
    if (trimmedSource === '') {
      onNotify('error', '请输入 GitHub 用户名、owner/repo 或仓库链接');
      return;
    }

    setFetchingGithub(true);
    try {
      const trimmedToken = githubToken.trim();
      const result = await adminApi.importGithubProjects(token, {
        source: trimmedSource,
        limit: importLimit,
        includeForks,
        useSavedToken: true,
        ...(trimmedToken !== '' ? { token: trimmedToken } : {}),
      });
      setImportResult(result);
      setSelectedNames(
        result.candidates.filter((item) => !item.alreadyExists).map((item) => item.fullName),
      );
      if (result.candidates.length === 0) {
        onNotify('error', `未在「${result.target}」下找到可导入的仓库`);
      } else {
        onNotify(
          'success',
          `已获取「${result.target}」的 ${String(result.candidates.length)} 个仓库信息`,
        );
      }
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '拉取 GitHub 信息失败');
    } finally {
      setFetchingGithub(false);
    }
  }

  async function importCandidates(targets: readonly GithubImportCandidate[]): Promise<void> {
    if (targets.length === 0) {
      onNotify('error', '请先选择要导入的仓库');
      return;
    }

    setImportingGithub(true);
    let importedCount = 0;
    const importedNames = new Set<string>();
    const failures: string[] = [];

    try {
      for (const candidate of targets) {
        try {
          await adminApi.createProject(token, candidate.project);
          importedCount += 1;
          importedNames.add(candidate.fullName);
        } catch (err: unknown) {
          const reason = err instanceof Error ? err.message : '导入失败';
          failures.push(`${candidate.fullName}: ${reason}`);
        }
      }

      if (importedCount > 0) {
        await onReload();
        setImportResult((prev) =>
          prev === null
            ? null
            : {
                ...prev,
                candidates: prev.candidates.map((item) =>
                  importedNames.has(item.fullName) ? { ...item, alreadyExists: true } : item,
                ),
              },
        );
        setSelectedNames((prev) => prev.filter((name) => !importedNames.has(name)));
      }

      if (failures.length === 0) {
        onNotify('success', `成功导入 ${String(importedCount)} 个 GitHub 项目`);
      } else if (importedCount > 0) {
        onNotify(
          'error',
          `已导入 ${String(importedCount)} 个，${String(failures.length)} 个失败（${failures[0] ?? ''}）`,
        );
      } else {
        onNotify('error', failures[0] ?? '导入 GitHub 项目失败');
      }
    } finally {
      setImportingGithub(false);
    }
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

  const selectedCandidates =
    importResult?.candidates.filter((item) => selectedNames.includes(item.fullName)) ?? [];

  return (
    <div className="space-y-6">
      <section className="geek-panel space-y-4 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              GitHub 快捷导入
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              填入 GitHub 用户名（批量获取公开/个人仓库）或单个仓库（如{' '}
              <code className="font-mono text-slate-700 dark:text-slate-200">owner/repo</code>{' '}
              或完整 GitHub 链接）。可选 Token 可手动加密保存在服务端，后续拉取自动复用。
            </p>
          </div>
          <div className="flex items-center gap-2">
            {savedTokenStatus?.configured === true ? (
              <span className="border border-[#59b285]/60 bg-[#eaf7f0] px-2 py-0.5 font-mono text-[10px] text-[#28754f] dark:border-[#59b285]/50 dark:bg-[#59b285]/15 dark:text-[#7fd3a6]">
                已存 Token: {savedTokenStatus.maskedToken ?? '••••'}
              </span>
            ) : (
              <span className="border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                未保存 Token
              </span>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            void handleFetchGithub(e);
          }}
          className="grid gap-3 md:grid-cols-[1.15fr_1.45fr_auto]"
        >
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">GITHUB 用户名 / 仓库</span>
            <input
              type="text"
              required
              value={githubSource}
              onChange={(e) => {
                setGithubSource(e.target.value);
              }}
              placeholder="例如 huntersxy 或 huntersxy/xiey-atelier"
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </label>

          <div className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <label htmlFor="github-token-input" className="block font-mono">
              GITHUB TOKEN (可选)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="github-token-input"
                type="password"
                autoComplete="off"
                value={githubToken}
                onChange={(e) => {
                  setGithubToken(e.target.value);
                }}
                placeholder={
                  savedTokenStatus?.configured === true
                    ? '留空自动使用已存 Token，或输入新 Token 替换'
                    : 'ghp_...（可仅用于本次，或点击保存）'
                }
                className="min-w-0 flex-1 border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
              />
              <button
                type="button"
                disabled={savingToken || githubToken.trim() === ''}
                onClick={() => {
                  void handleSaveGithubToken();
                }}
                className="shrink-0 border border-slate-800 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white disabled:opacity-50 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950"
              >
                {savingToken ? '处理中...' : '保存 Token'}
              </button>
              {savedTokenStatus?.configured === true ? (
                <button
                  type="button"
                  disabled={savingToken}
                  onClick={() => {
                    void handleDeleteGithubToken();
                  }}
                  className="shrink-0 border border-[#ea7c9c] bg-white px-2 py-1.5 font-mono text-xs text-[#a53b5d] hover:bg-[#fdecf1] disabled:opacity-50 dark:border-[#ea7c9c]/50 dark:bg-slate-900/80 dark:text-[#f29bb5] dark:hover:border-[#ea7c9c] dark:hover:bg-[#ea7c9c]/15"
                >
                  清除
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={fetchingGithub || importingGithub}
              className="geek-btn w-full border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 md:w-auto dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#090d14] dark:hover:bg-white"
            >
              {fetchingGithub ? '拉取中...' : '拉取仓库'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 md:col-span-3 dark:text-slate-400">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={includeForks}
                onChange={(e) => {
                  setIncludeForks(e.target.checked);
                }}
                className="accent-slate-900 dark:accent-slate-200"
              />
              <span>包含 Fork 仓库（按用户名拉取时）</span>
            </label>

            <label className="inline-flex items-center gap-1.5">
              <span>最多拉取</span>
              <select
                value={importLimit}
                onChange={(e) => {
                  setImportLimit(Number(e.target.value) || 12);
                }}
                className="border border-slate-300 bg-white px-2 py-0.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
              >
                <option value={6}>6 个</option>
                <option value={12}>12 个</option>
                <option value={20}>20 个</option>
                <option value={30}>30 个</option>
              </select>
            </label>
          </div>
        </form>

        {importResult !== null ? (
          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs text-slate-600 dark:text-slate-400">
                {importResult.mode === 'repo' ? 'REPO' : 'USER'} // {importResult.target}（共{' '}
                {importResult.candidates.length} 项）
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {importResult.candidates.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNames(
                          importResult.candidates
                            .filter((item) => !item.alreadyExists)
                            .map((item) => item.fullName),
                        );
                      }}
                      className="border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                    >
                      全选未导入
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNames([]);
                      }}
                      className="border border-slate-300 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                    >
                      清空选择
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setImportResult(null);
                    setSelectedNames([]);
                  }}
                  className="font-mono text-[11px] text-slate-400 underline hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  收起结果
                </button>
              </div>
            </div>

            {importResult.candidates.length === 0 ? (
              <p className="border border-dashed border-slate-300 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
                没有匹配到可导入的仓库。
              </p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#131822]">
                {importResult.candidates.map((candidate) => {
                  const checked = selectedNames.includes(candidate.fullName);
                  return (
                    <div
                      key={candidate.fullName}
                      className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            toggleSelectCandidate(candidate.fullName);
                          }}
                          className="mt-1 accent-slate-900 dark:accent-slate-200"
                        />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {candidate.fullName}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              ★ {candidate.stars} · Forks {candidate.forks}
                            </span>
                            {candidate.alreadyExists ? (
                              <span className="border border-[#59b285]/60 bg-[#eaf7f0] px-1.5 py-0.5 font-mono text-[10px] text-[#28754f] dark:border-[#59b285]/50 dark:bg-[#59b285]/15 dark:text-[#7fd3a6]">
                                已存在
                              </span>
                            ) : null}
                            {candidate.isPrivate ? (
                              <span className="border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                PRIVATE
                              </span>
                            ) : null}
                            {candidate.archived ? (
                              <span className="border border-[#df9f3d]/60 bg-[#fdf5e6] px-1.5 py-0.5 font-mono text-[10px] text-[#946218] dark:border-[#df9f3d]/50 dark:bg-[#df9f3d]/15 dark:text-[#f0c06c]">
                                ARCHIVED
                              </span>
                            ) : null}
                          </div>
                          <p className="line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                            {candidate.project.tagline}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {candidate.project.techStack.map((tech) => (
                              <span
                                key={tech}
                                className="border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-400"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      </label>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            fillFormFromCandidate(candidate);
                          }}
                          className="border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
                        >
                          填入表单
                        </button>
                        <button
                          type="button"
                          disabled={importingGithub}
                          onClick={() => {
                            void importCandidates([candidate]);
                          }}
                          className="border border-slate-900 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                        >
                          直接导入
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {importResult.candidates.length > 0 ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={importingGithub || selectedCandidates.length === 0}
                  onClick={() => {
                    void importCandidates(selectedCandidates);
                  }}
                  className="geek-btn border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-50 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#090d14] dark:hover:bg-white"
                >
                  {importingGithub
                    ? '导入中...'
                    : `批量导入已选 (${String(selectedCandidates.length)})`}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.35fr]">
        <div className="geek-panel space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              项目列表 ({projects.length})
            </h2>
            <button
              type="button"
              onClick={startNew}
              className="geek-btn border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950"
            >
              + 新增项目
            </button>
          </div>

          {projects.length === 0 ? (
            <p className="border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
              数据库暂无项目记录。
            </p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className={`flex items-start justify-between gap-3 p-3 ${
                    editingId === project.id
                      ? 'bg-[#eaf7f0]/60 dark:bg-[#59b285]/12'
                      : 'bg-white dark:bg-[#131822]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {project.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {project.status} · {project.year}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        startEdit(project);
                      }}
                      className="border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleDelete(project.id, project.name);
                      }}
                      className="border border-[#ea7c9c] bg-white px-2 py-1 font-mono text-[11px] text-[#a53b5d] hover:bg-[#fdecf1] dark:border-[#ea7c9c]/50 dark:bg-slate-900/80 dark:text-[#f29bb5] dark:hover:border-[#ea7c9c] dark:hover:bg-[#ea7c9c]/15"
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
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId === null ? '新增项目' : '编辑项目'}
            </h2>
            {editingId !== null ? (
              <button
                type="button"
                onClick={startNew}
                className="font-mono text-xs text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              >
                取消编辑
              </button>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-slate-700 sm:col-span-1 dark:text-slate-300">
              <span className="font-mono">NAME</span>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                }}
                className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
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
                className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="font-mono">STATUS</span>
              <select
                value={form.status}
                onChange={(e) => {
                  setForm({ ...form, status: e.target.value as ProjectStatus });
                }}
                className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
              >
                <option value="active">active (进行中)</option>
                <option value="shipped">shipped (已发布)</option>
                <option value="experiment">experiment (实验)</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">TAGLINE</span>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => {
                setForm({ ...form, tagline: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">DESCRIPTION</span>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">TECH STACK (逗号分隔)</span>
            <input
              type="text"
              required
              value={form.techStackText}
              onChange={(e) => {
                setForm({ ...form, techStackText: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
            />
          </label>

          <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">HIGHLIGHTS (每行一条)</span>
            <textarea
              rows={3}
              required
              value={form.highlightsText}
              onChange={(e) => {
                setForm({ ...form, highlightsText: e.target.value });
              }}
              placeholder="端到端类型安全&#10;SQLite 零依赖持久化"
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="font-mono">REPO URL (可选)</span>
              <input
                type="url"
                value={form.repoUrl}
                onChange={(e) => {
                  setForm({ ...form, repoUrl: e.target.value });
                }}
                placeholder="https://github.com/..."
                className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="font-mono">LIVE URL (可选)</span>
              <input
                type="url"
                value={form.liveUrl}
                onChange={(e) => {
                  setForm({ ...form, liveUrl: e.target.value });
                }}
                placeholder="https://..."
                className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[3px_3px_0_0_#090d14] dark:hover:bg-white"
            >
              {saving ? '保存中...' : editingId === null ? '添加项目' : '保存修改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
