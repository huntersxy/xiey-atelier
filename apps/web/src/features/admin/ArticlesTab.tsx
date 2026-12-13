import { type ArticleInput, type ArticleRecord, type ArticleSection } from '@xiey/shared';
import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { adminApi } from './adminApi';

interface ArticlesTabProps {
  readonly token: string;
  readonly articles: readonly ArticleRecord[];
  readonly onReload: () => Promise<void>;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

interface SectionDraft {
  readonly id: string;
  readonly heading: string;
  readonly paragraphsText: string;
}

interface ArticleFormState {
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly category: string;
  readonly tagsText: string;
  readonly publishedAt: string;
  readonly readingMinutes: number;
  readonly featured: boolean;
  readonly sections: readonly SectionDraft[];
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyArticleForm(): ArticleFormState {
  return {
    slug: '',
    title: '',
    excerpt: '',
    category: '工程实践',
    tagsText: 'TypeScript',
    publishedAt: todayDate(),
    readingMinutes: 5,
    featured: false,
    sections: [{ id: 'intro', heading: '正文', paragraphsText: '' }],
  };
}

function recordToForm(record: ArticleRecord): ArticleFormState {
  return {
    slug: record.slug,
    title: record.title,
    excerpt: record.excerpt,
    category: record.category,
    tagsText: record.tags.join(', '),
    publishedAt: record.publishedAt,
    readingMinutes: record.readingMinutes,
    featured: record.featured,
    sections: record.sections.map((sec) => ({
      id: sec.id,
      heading: sec.heading,
      paragraphsText: sec.paragraphs.join('\n\n'),
    })),
  };
}

function splitCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function ArticlesTab({
  token,
  articles,
  onReload,
  onNotify,
}: ArticlesTabProps): ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ArticleFormState>(emptyArticleForm);
  const [saving, setSaving] = useState(false);

  function startNew(): void {
    setEditingId(null);
    setForm(emptyArticleForm());
  }

  function startEdit(record: ArticleRecord): void {
    setEditingId(record.id);
    setForm(recordToForm(record));
  }

  function updateSection(index: number, patch: Partial<SectionDraft>): void {
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.map((sec, idx) => (idx === index ? { ...sec, ...patch } : sec)),
    }));
  }

  function addSection(): void {
    setForm((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: `section-${String(prev.sections.length + 1)}`,
          heading: '',
          paragraphsText: '',
        },
      ],
    }));
  }

  function removeSection(index: number): void {
    setForm((prev) => {
      if (prev.sections.length <= 1) {
        return prev;
      }
      return {
        ...prev,
        sections: prev.sections.filter((_, idx) => idx !== index),
      };
    });
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const tags = splitCommaList(form.tagsText);
    const sections: ArticleSection[] = form.sections.map((sec) => ({
      id: sec.id.trim(),
      heading: sec.heading.trim(),
      paragraphs: sec.paragraphsText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0),
    }));

    const payload: ArticleInput = {
      slug: form.slug.trim(),
      title: form.title.trim(),
      excerpt: form.excerpt.trim(),
      category: form.category.trim(),
      tags,
      publishedAt: form.publishedAt,
      readingMinutes: form.readingMinutes,
      featured: form.featured,
      sections,
    };

    setSaving(true);
    try {
      if (editingId === null) {
        await adminApi.createArticle(token, payload);
        onNotify('success', '文章已发布到数据库');
        setForm(emptyArticleForm());
      } else {
        await adminApi.updateArticle(token, editingId, payload);
        onNotify('success', '文章已更新');
      }
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存文章失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, title: string): Promise<void> {
    if (!window.confirm(`确定删除文章「${title}」吗？`)) {
      return;
    }
    try {
      await adminApi.deleteArticle(token, id);
      if (editingId === id) {
        startNew();
      }
      onNotify('success', '文章已删除');
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '删除文章失败');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.35fr]">
      <div className="geek-panel space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">文章列表 ({articles.length})</h2>
          <button
            type="button"
            onClick={startNew}
            className="geek-btn border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white"
          >
            + 新建文章
          </button>
        </div>

        {articles.length === 0 ? (
          <p className="border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
            数据库暂无文章，请在右侧表单创建第一篇文章。
          </p>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200">
            {articles.map((article) => (
              <div
                key={article.id}
                className={`flex items-start justify-between gap-3 p-3 ${
                  editingId === article.id ? 'bg-[#fdecf1]/50' : 'bg-white'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{article.title}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    /{article.slug} · {article.publishedAt}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      startEdit(article);
                    }}
                    className="border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDelete(article.id, article.title);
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
            {editingId === null ? '发布新文章' : '编辑文章'}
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

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">SLUG (小写字母/数字/连字符)</span>
            <input
              type="text"
              required
              pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
              value={form.slug}
              onChange={(e) => {
                setForm({ ...form, slug: e.target.value });
              }}
              placeholder="my-first-post"
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">CATEGORY</span>
            <input
              type="text"
              required
              value={form.category}
              onChange={(e) => {
                setForm({ ...form, category: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">TITLE</span>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => {
              setForm({ ...form, title: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium text-slate-700">
          <span className="font-mono">EXCERPT</span>
          <textarea
            rows={2}
            required
            value={form.excerpt}
            onChange={(e) => {
              setForm({ ...form, excerpt: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-medium text-slate-700">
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

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">PUBLISHED AT</span>
            <input
              type="date"
              required
              value={form.publishedAt}
              onChange={(e) => {
                setForm({ ...form, publishedAt: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            <span className="font-mono">MINUTES</span>
            <input
              type="number"
              min={1}
              required
              value={form.readingMinutes}
              onChange={(e) => {
                setForm({ ...form, readingMinutes: Number(e.target.value) || 1 });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
            />
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => {
              setForm({ ...form, featured: e.target.checked });
            }}
          />
          <span>设为精选文章 (featured)</span>
        </label>

        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-semibold text-slate-700">
              SECTIONS ({form.sections.length})
            </span>
            <button
              type="button"
              onClick={addSection}
              className="border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900"
            >
              + 添加章节
            </button>
          </div>

          {form.sections.map((section, idx) => (
            <div key={idx} className="space-y-2 border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-slate-500">SECTION #{idx + 1}</span>
                {form.sections.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeSection(idx);
                    }}
                    className="font-mono text-[11px] text-[#a53b5d] underline"
                  >
                    移除
                  </button>
                ) : null}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  value={section.id}
                  onChange={(e) => {
                    updateSection(idx, { id: e.target.value });
                  }}
                  placeholder="section-id"
                  className="border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 outline-none focus:border-slate-900"
                />
                <input
                  type="text"
                  required
                  value={section.heading}
                  onChange={(e) => {
                    updateSection(idx, { heading: e.target.value });
                  }}
                  placeholder="章节标题"
                  className="border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <textarea
                rows={3}
                required
                value={section.paragraphsText}
                onChange={(e) => {
                  updateSection(idx, { paragraphsText: e.target.value });
                }}
                placeholder="章节正文（空一行分隔多个段落）"
                className="w-full border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? '保存中...' : editingId === null ? '发布文章' : '保存修改'}
          </button>
        </div>
      </form>
    </div>
  );
}
