import {
  type ArticleInput,
  type ArticleRecord,
  type ArticleSection,
  countArticleChars,
  estimateReadingMinutes,
  extractExcerptFromMarkdown,
  generateSlugFromTitle,
  markdownToSections,
  parseMarkdownFileWithFrontmatter,
  sectionsToMarkdown,
  serializeArticleToMarkdownFile,
} from '@xiey/shared';
import { Link } from '@tanstack/react-router';
import {
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactElement,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MarkdownBlock } from '@/features/articles/MarkdownContent';
import { formatBytes } from '@/lib/imageProcessor';
import { adminApi } from './adminApi';
import { ImageCropUploadModal } from './ImageCropUploadModal';

interface ArticlesTabProps {
  readonly token: string;
  readonly articles: readonly ArticleRecord[];
  readonly onReload: () => Promise<void>;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

type WorkspaceMode = 'list' | 'editor';
type EditorPaneMode = 'write' | 'split' | 'preview';

interface ArticleDraft {
  readonly slug: string;
  readonly title: string;
  readonly excerpt: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly publishedAt: string;
  readonly readingMinutes: number;
  readonly autoMinutes: boolean;
  readonly featured: boolean;
  readonly markdown: string;
  readonly sourceSections: readonly ArticleSection[];
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function createEmptyDraft(): ArticleDraft {
  return {
    slug: '',
    title: '',
    excerpt: '',
    category: '随笔',
    tags: [],
    publishedAt: todayDate(),
    readingMinutes: 1,
    autoMinutes: true,
    featured: false,
    markdown: '',
    sourceSections: [],
  };
}

function recordToDraft(record: ArticleRecord): ArticleDraft {
  return {
    slug: record.slug,
    title: record.title,
    excerpt: record.excerpt,
    category: record.category,
    tags: [...record.tags],
    publishedAt: record.publishedAt,
    readingMinutes: record.readingMinutes,
    autoMinutes: false,
    featured: record.featured,
    markdown: sectionsToMarkdown(record.sections),
    sourceSections: record.sections,
  };
}

function defaultPaneMode(): EditorPaneMode {
  if (typeof window !== 'undefined' && window.innerWidth >= 1180) {
    return 'split';
  }
  return 'write';
}

export function ArticlesTab({
  token,
  articles,
  onReload,
  onNotify,
}: ArticlesTabProps): ReactElement {
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ArticleDraft>(createEmptyDraft);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  // List filters & inline confirmations
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmLeaveEditor, setConfirmLeaveEditor] = useState(false);

  // Editor UI states
  const [paneMode, setPaneMode] = useState<EditorPaneMode>(defaultPaneMode);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tagInput, setTagInput] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const excerptRef = useRef<HTMLTextAreaElement | null>(null);

  function openSettingsDrawer(focusExcerpt = false): void {
    setSettingsOpen(true);
    if (focusExcerpt) {
      window.requestAnimationFrame(() => {
        excerptRef.current?.focus();
      });
    }
  }

  function jumpToSectionHeading(heading: string): void {
    if (paneMode === 'preview') {
      setPaneMode('split');
    }
    const marker = `## ${heading}`;
    const index = draft.markdown.indexOf(marker);
    setSettingsOpen(false);
    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el === null) {
        return;
      }
      el.focus();
      if (index >= 0) {
        el.setSelectionRange(index, index + marker.length);
        const beforeLines = draft.markdown.slice(0, index).split('\n').length;
        el.scrollTop = Math.max(0, (beforeLines - 3) * 28);
      }
    });
  }

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    for (const item of articles) {
      set.add(item.category);
    }
    return [...set];
  }, [articles]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const item of articles) {
      for (const tag of item.tags) {
        set.add(tag);
      }
    }
    return [...set];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      if (categoryFilter !== 'ALL' && article.category !== categoryFilter) {
        return false;
      }
      if (featuredOnly && !article.featured) {
        return false;
      }
      if (query === '') {
        return true;
      }
      return (
        article.title.toLowerCase().includes(query) ||
        article.slug.toLowerCase().includes(query) ||
        article.category.toLowerCase().includes(query) ||
        article.excerpt.toLowerCase().includes(query) ||
        article.tags.some((t) => t.toLowerCase().includes(query))
      );
    });
  }, [articles, categoryFilter, featuredOnly, searchQuery]);

  const parsedSections = useMemo(
    () => markdownToSections(draft.markdown, draft.sourceSections),
    [draft.markdown, draft.sourceSections],
  );
  const charCount = useMemo(() => countArticleChars(draft.markdown), [draft.markdown]);
  const estimatedMinutes = useMemo(() => estimateReadingMinutes(draft.markdown), [draft.markdown]);
  const effectiveMinutes = draft.autoMinutes ? estimatedMinutes : draft.readingMinutes;

  const updateDraft = useCallback((updater: (prev: ArticleDraft) => ArticleDraft): void => {
    setDraft(updater);
    setIsDirty(true);
    setConfirmLeaveEditor(false);
  }, []);

  function openNewArticle(): void {
    setEditingId(null);
    setDraft(createEmptyDraft());
    setIsDirty(false);
    setConfirmLeaveEditor(false);
    setTagInput('');
    setPaneMode(defaultPaneMode());
    setSettingsOpen(false);
    setWorkspaceMode('editor');
  }

  function openEditArticle(record: ArticleRecord): void {
    setEditingId(record.id);
    setDraft(recordToDraft(record));
    setIsDirty(false);
    setConfirmLeaveEditor(false);
    setTagInput('');
    setPaneMode(defaultPaneMode());
    setSettingsOpen(false);
    setWorkspaceMode('editor');
  }

  function requestBackToList(): void {
    if (isDirty && !confirmLeaveEditor) {
      setConfirmLeaveEditor(true);
      return;
    }
    setConfirmLeaveEditor(false);
    setIsDirty(false);
    setWorkspaceMode('list');
  }

  function insertMarkdownSnippet(
    prefix: string,
    suffix = '',
    placeholder = '',
    newBlock = false,
  ): void {
    const el = textareaRef.current;
    if (el === null) {
      const addition = `${newBlock ? '\n\n' : ''}${prefix}${placeholder}${suffix}`;
      updateDraft((prev) => ({
        ...prev,
        markdown: `${prev.markdown}${addition}`.trimStart(),
      }));
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const value = draft.markdown;
    const selected = value.slice(start, end);
    const inner = selected !== '' ? selected : placeholder;
    const leadingNewlines =
      newBlock && start > 0 && !value.slice(0, start).endsWith('\n\n')
        ? value.slice(0, start).endsWith('\n')
          ? '\n'
          : '\n\n'
        : '';
    const inserted = `${leadingNewlines}${prefix}${inner}${suffix}`;
    const nextValue = `${value.slice(0, start)}${inserted}${value.slice(end)}`;

    updateDraft((prev) => ({ ...prev, markdown: nextValue }));

    const cursorStart = start + leadingNewlines.length + prefix.length;
    const cursorEnd = cursorStart + inner.length;
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === 'Tab') {
      event.preventDefault();
      insertMarkdownSnippet('  ');
    }
  }

  async function uploadAndInsertImage(
    file: File,
    meta?: {
      readonly finalBytes: number;
      readonly width: number;
      readonly height: number;
      readonly convertedToWebp: boolean;
    },
  ): Promise<void> {
    setUploadingImage(true);
    try {
      const uploaded = await adminApi.uploadImage(token, file);
      const alt = file.name.replace(/\.[^.]+$/, '').trim() || '文章插图';
      insertMarkdownSnippet(`![${alt}](${uploaded.url})\n\n`, '', '', true);
      setPendingCropFile(null);
      const summary =
        meta?.convertedToWebp === true
          ? `图片已裁剪并压缩为 WebP（${String(meta.width)}×${String(meta.height)} · ${formatBytes(meta.finalBytes)}）并插入正文`
          : '图片已上传至本地并插入正文';
      onNotify('success', summary);
    } finally {
      setUploadingImage(false);
    }
  }

  function handleImageFileInput(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }
    setPendingCropFile(file);
  }

  function handleEditorPaste(event: ClipboardEvent<HTMLTextAreaElement>): void {
    const items = event.clipboardData.items;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file !== null) {
          event.preventDefault();
          setPendingCropFile(file);
          return;
        }
      }
    }
  }

  async function handleImportMarkdownFile(
    event: ChangeEvent<HTMLInputElement>,
    openAsNew: boolean,
  ): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }

    try {
      const raw = await file.text();
      const parsed = parseMarkdownFileWithFrontmatter(raw, file.name);
      const nextPublishedAt = parsed.publishedAt ?? todayDate();
      const nextTitle = parsed.title ?? '';
      const nextExcerpt = parsed.excerpt ?? extractExcerptFromMarkdown(parsed.body);
      const nextSlug =
        parsed.slug ?? (nextTitle !== '' ? generateSlugFromTitle(nextTitle, nextPublishedAt) : '');

      if (openAsNew) {
        setEditingId(null);
        setDraft({
          slug: nextSlug,
          title: nextTitle,
          excerpt: nextExcerpt,
          category: parsed.category ?? '随笔',
          tags: parsed.tags ?? [],
          publishedAt: nextPublishedAt,
          readingMinutes: estimateReadingMinutes(parsed.body),
          autoMinutes: true,
          featured: parsed.featured ?? false,
          markdown: parsed.body,
          sourceSections: [],
        });
        setIsDirty(true);
        setWorkspaceMode('editor');
        setPaneMode(defaultPaneMode());
      } else {
        updateDraft((prev) => ({
          ...prev,
          title: parsed.title ?? prev.title,
          slug: parsed.slug ?? prev.slug,
          excerpt: parsed.excerpt ?? (prev.excerpt !== '' ? prev.excerpt : nextExcerpt),
          category: parsed.category ?? prev.category,
          tags: parsed.tags ?? prev.tags,
          publishedAt: parsed.publishedAt ?? prev.publishedAt,
          featured: parsed.featured ?? prev.featured,
          markdown: parsed.body,
        }));
      }
      onNotify('success', `已导入「${file.name}」，可继续编辑后发布`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '读取 Markdown 文件失败');
    }
  }

  function handleExportMarkdown(): void {
    const content = serializeArticleToMarkdownFile({
      title: draft.title.trim() || '未命名文章',
      slug: draft.slug.trim() || 'draft',
      category: draft.category.trim() || '随笔',
      tags: draft.tags,
      publishedAt: draft.publishedAt,
      excerpt: draft.excerpt.trim() || extractExcerptFromMarkdown(draft.markdown),
      featured: draft.featured,
      body: draft.markdown,
    });
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${draft.slug.trim() || 'article'}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function commitTagInput(rawValue?: string): void {
    const source = rawValue ?? tagInput;
    const incoming = source
      .split(/[,，]/)
      .map((item) => item.trim().slice(0, 24))
      .filter((item) => item.length > 0);
    if (incoming.length === 0) {
      setTagInput('');
      return;
    }
    updateDraft((prev) => {
      const next = [...prev.tags];
      for (const tag of incoming) {
        if (!next.includes(tag)) {
          next.push(tag);
        }
      }
      return { ...prev, tags: next };
    });
    setTagInput('');
  }

  function removeTag(target: string): void {
    updateDraft((prev) => ({
      ...prev,
      tags: prev.tags.filter((item) => item !== target),
    }));
  }

  const performSave = useCallback(async (): Promise<void> => {
    const trimmedTitle = draft.title.trim();
    if (trimmedTitle === '') {
      onNotify('error', '请先输入文章标题');
      return;
    }

    const sections = markdownToSections(draft.markdown, draft.sourceSections);
    if (sections.length === 0) {
      onNotify('error', '文章正文不能为空，请先写点内容');
      return;
    }

    const trimmedCategory = draft.category.trim() || '随笔';
    const pendingTags = tagInput
      .split(/[,，]/)
      .map((item) => item.trim().slice(0, 24))
      .filter((item) => item.length > 0);
    const mergedTags = [...draft.tags];
    for (const t of pendingTags) {
      if (!mergedTags.includes(t)) {
        mergedTags.push(t);
      }
    }
    const finalTags = mergedTags.length > 0 ? mergedTags : [trimmedCategory.slice(0, 24)];

    const finalSlug =
      draft.slug.trim() !== ''
        ? draft.slug.trim().toLowerCase()
        : generateSlugFromTitle(trimmedTitle, draft.publishedAt);

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(finalSlug)) {
      setSettingsOpen(true);
      onNotify('error', 'URL 路径仅支持小写字母、数字与连字符，可在右侧「文章设置」点击自动生成');
      return;
    }

    const finalExcerpt = (
      draft.excerpt.trim() !== ''
        ? draft.excerpt.trim()
        : extractExcerptFromMarkdown(draft.markdown, 180) || trimmedTitle
    ).slice(0, 280);

    const payload: ArticleInput = {
      slug: finalSlug,
      title: trimmedTitle.slice(0, 120),
      excerpt: finalExcerpt,
      category: trimmedCategory.slice(0, 32),
      tags: finalTags,
      publishedAt: draft.publishedAt,
      readingMinutes: Math.max(1, effectiveMinutes),
      featured: draft.featured,
      sections,
    };

    setSaving(true);
    try {
      let savedRecord: ArticleRecord;
      if (editingId === null) {
        const res = await adminApi.createArticle(token, payload);
        savedRecord = res.article;
        setEditingId(savedRecord.id);
        onNotify('success', '文章已发布');
      } else {
        const res = await adminApi.updateArticle(token, editingId, payload);
        savedRecord = res.article;
        onNotify('success', '文章已保存');
      }

      setDraft({
        ...recordToDraft(savedRecord),
        autoMinutes: draft.autoMinutes,
      });
      setTagInput('');
      setIsDirty(false);
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存文章失败');
    } finally {
      setSaving(false);
    }
  }, [draft, editingId, effectiveMinutes, onNotify, onReload, tagInput, token]);

  useEffect(() => {
    if (workspaceMode !== 'editor') {
      return;
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!saving) {
          void performSave();
        }
      } else if (event.key === 'Escape' && settingsOpen) {
        event.preventDefault();
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [performSave, saving, settingsOpen, workspaceMode]);

  async function handleDelete(id: string): Promise<void> {
    try {
      await adminApi.deleteArticle(token, id);
      if (editingId === id) {
        setEditingId(null);
        setDraft(createEmptyDraft());
        setWorkspaceMode('list');
      }
      setConfirmDeleteId(null);
      onNotify('success', '文章已删除');
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '删除文章失败');
    }
  }

  function handleFormSubmit(event: SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault();
    void performSave();
  }

  if (workspaceMode === 'list') {
    return (
      <div className="geek-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">文章管理</h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              共 {articles.length} 篇
              {filteredArticles.length !== articles.length
                ? ` · 筛选显示 ${String(filteredArticles.length)} 篇`
                : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="geek-btn cursor-pointer whitespace-nowrap border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white">
              导入 Markdown
              <input
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                onChange={(e) => {
                  void handleImportMarkdownFile(e, true);
                }}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={openNewArticle}
              className="geek-btn whitespace-nowrap border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] hover:bg-slate-800 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#090d14] dark:hover:bg-white"
            >
              + 写新文章
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/70 px-6 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
            placeholder="搜索标题、正文路径、分类或标签..."
            className="min-w-[220px] flex-1 border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
          />

          <select
            aria-label="按分类筛选"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
            }}
            className="border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-200 dark:focus:border-slate-400"
          >
            <option value="ALL">全部分类</option>
            {allCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <div className="flex items-center border border-slate-300 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-[#0f141d]">
            <button
              type="button"
              onClick={() => {
                setFeaturedOnly(false);
              }}
              className={`whitespace-nowrap px-2.5 py-1 transition-colors ${
                !featuredOnly
                  ? 'bg-slate-900 font-medium text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              全部
            </button>
            <button
              type="button"
              onClick={() => {
                setFeaturedOnly(true);
              }}
              className={`whitespace-nowrap px-2.5 py-1 transition-colors ${
                featuredOnly
                  ? 'bg-slate-900 font-medium text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              仅精选
            </button>
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {articles.length === 0
                ? '还没有文章，点击右上角开始写作或直接导入本地 .md 文件。'
                : '没有符合当前筛选条件的文章。'}
            </p>
            {articles.length === 0 ? (
              <button
                type="button"
                onClick={openNewArticle}
                className="geek-btn border border-slate-900 bg-slate-900 px-4 py-2 font-mono text-xs text-white hover:bg-slate-800 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
              >
                写第一篇文章
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setFeaturedOnly(false);
                }}
                className="border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400"
              >
                清除筛选条件
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredArticles.map((article) => {
              const isConfirmingDelete = confirmDeleteId === article.id;
              return (
                <div
                  key={article.id}
                  className="group flex flex-col gap-3 bg-white px-6 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between dark:bg-[#131822] dark:hover:bg-slate-800/45"
                >
                  <button
                    type="button"
                    onClick={() => {
                      openEditArticle(article);
                    }}
                    className="min-w-0 flex-1 space-y-1.5 text-left"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-[#b54569] dark:text-slate-100 dark:group-hover:text-[#f29bb5]">
                        {article.title}
                      </span>
                      {article.featured ? (
                        <span className="shrink-0 font-mono text-xs font-medium text-[#b54569] dark:text-[#f29bb5]">
                          ★ 精选
                        </span>
                      ) : null}
                    </div>
                    <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      {article.excerpt}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      <span className="text-slate-700 dark:text-slate-300">{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.readingMinutes} 分钟</span>
                      <span aria-hidden="true">·</span>
                      <span>{article.sections.length} 章节</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-400 dark:text-slate-500">/{article.slug}</span>
                      {article.tags.length > 0 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {article.tags.map((tag) => `#${tag}`).join(' ')}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to="/articles/$slug"
                      params={{ slug: article.slug }}
                      className="whitespace-nowrap border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-slate-600 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                    >
                      查看
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        openEditArticle(article);
                      }}
                      className="whitespace-nowrap border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950"
                    >
                      编辑
                    </button>
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void handleDelete(article.id);
                          }}
                          className="whitespace-nowrap border border-[#a53b5d] bg-[#a53b5d] px-2.5 py-1 font-mono text-xs text-white hover:bg-[#8d304e]"
                        >
                          确认删除
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                          }}
                          className="whitespace-nowrap border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-600 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-400"
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(article.id);
                        }}
                        className="whitespace-nowrap border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-[#a53b5d] hover:border-[#ea7c9c] hover:bg-[#fdecf1] dark:border-[#ea7c9c]/40 dark:bg-slate-900/80 dark:text-[#f29bb5] dark:hover:border-[#ea7c9c] dark:hover:bg-[#ea7c9c]/15"
                      >
                        删除
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} className="geek-panel overflow-x-clip">
      {/* Sticky Workspace Header (Ghost / Halo / Notion inspired) */}
      <div className="sticky top-[57px] z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3 backdrop-blur-sm dark:border-slate-800 dark:bg-[#131822]/95">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={requestBackToList}
            className="whitespace-nowrap border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
          >
            ← 文章列表
          </button>

          <div className="hidden items-center gap-2 font-mono text-xs tabular-nums text-slate-500 sm:flex dark:text-slate-400">
            <span className="text-slate-800 dark:text-slate-200">
              {editingId === null ? '新建文章' : '编辑文章'}
            </span>
            {isDirty ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-700 dark:text-amber-300">未保存</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{charCount} 字</span>
            <span aria-hidden="true">·</span>
            <span>约 {effectiveMinutes} 分钟</span>
            <span aria-hidden="true">·</span>
            <span>{parsedSections.length} 章节</span>
          </div>
        </div>

        {/* View Mode Segmented Switcher */}
        <div className="flex items-center border border-slate-300 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-[#0f141d]">
          {(
            [
              { id: 'write', label: '写作' },
              { id: 'split', label: '分栏预览' },
              { id: 'preview', label: '纯预览' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                setPaneMode(mode.id);
              }}
              className={`whitespace-nowrap px-3 py-1 transition-colors ${
                paneMode === mode.id
                  ? 'bg-slate-900 font-medium text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="hidden cursor-pointer whitespace-nowrap border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 sm:inline-block dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white">
            导入 .md
            <input
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              onChange={(e) => {
                void handleImportMarkdownFile(e, false);
              }}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="hidden whitespace-nowrap border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 md:inline-block dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
          >
            导出 .md
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen((prev) => !prev);
            }}
            className={`whitespace-nowrap border px-3 py-1.5 font-mono text-xs transition-colors ${
              settingsOpen
                ? 'border-slate-900 bg-slate-100 font-medium text-slate-950 dark:border-slate-300 dark:bg-slate-700 dark:text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white'
            }`}
          >
            {settingsOpen ? '收起设置' : '文章设置'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="geek-btn whitespace-nowrap border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#090d14] dark:hover:bg-white"
          >
            {saving ? '保存中...' : editingId === null ? '发布文章' : '保存修改'}
          </button>
        </div>
      </div>

      {confirmLeaveEditor ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/50 dark:text-amber-200">
          <span>当前文章有尚未保存的更改，确定放弃并返回文章列表吗？</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmLeaveEditor(false);
              }}
              className="whitespace-nowrap border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs text-amber-900 hover:border-amber-600 dark:border-amber-600/60 dark:bg-slate-900 dark:text-amber-200 dark:hover:border-amber-400"
            >
              继续编辑
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmLeaveEditor(false);
                setIsDirty(false);
                setWorkspaceMode('list');
              }}
              className="whitespace-nowrap border border-amber-800 bg-amber-800 px-2.5 py-1 font-mono text-xs text-white hover:bg-amber-900 dark:border-amber-400 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              放弃并返回
            </button>
          </div>
        </div>
      ) : null}

      {/* Main Writing Workspace + Full-Height Slide-Over Settings Drawer */}
      <div className="relative">
        <div className="min-w-0 bg-white dark:bg-[#131822]">
          {/* Notion / Ghost-style Clean Title Area */}
          <div className="border-b border-slate-200 px-6 py-5 dark:border-slate-800">
            <input
              type="text"
              required
              maxLength={120}
              value={draft.title}
              onChange={(e) => {
                updateDraft((prev) => ({ ...prev, title: e.target.value }));
              }}
              placeholder="输入文章标题..."
              className="w-full bg-transparent text-2xl font-bold tracking-tight text-slate-900 placeholder:text-slate-300 focus:outline-none sm:text-3xl dark:text-slate-100 dark:placeholder:text-slate-600"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {draft.category || '未分类'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{draft.publishedAt}</span>
                <span aria-hidden="true">·</span>
                <span>/{draft.slug.trim() !== '' ? draft.slug.trim() : '保存时自动生成路径'}</span>
                {draft.tags.length > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{draft.tags.map((t) => `#${t}`).join(' ')}</span>
                  </>
                ) : null}
                {draft.featured ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#b54569] dark:text-[#f29bb5]">★ 精选</span>
                  </>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (settingsOpen) {
                    setSettingsOpen(false);
                  } else {
                    openSettingsDrawer(true);
                  }
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border px-2.5 py-1 font-mono text-xs transition-colors ${
                  settingsOpen
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-900 hover:bg-white hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <span>{settingsOpen ? '收起摘要与属性' : '编辑摘要与属性'}</span>
              </button>
            </div>
            {draft.excerpt.trim() !== '' ? (
              <p className="mt-2 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                摘要：{draft.excerpt.trim()}
              </p>
            ) : null}
          </div>

          {/* Practical Markdown Formatting Bar */}
          {paneMode !== 'preview' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-2 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('## ', '\n\n', '新章节标题', true);
                  }}
                  title="插入二级标题（自动生成文章目录章节）"
                  className="whitespace-nowrap border border-transparent px-2 py-1 font-mono text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  H2 章节
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('### ', '\n\n', '小节标题', true);
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 font-mono text-xs text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  H3
                </button>
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('**', '**', '加粗文字');
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 text-xs font-bold text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('*', '*', '斜体文字');
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 text-xs italic text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  I
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('`', '`', 'code');
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 font-mono text-xs text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  行内代码
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('```ts\n', '\n```', '// 在此粘贴代码', true);
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 font-mono text-xs text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  代码块
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('> ', '', '引用内容', true);
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 text-xs text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  引用
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('- ', '', '列表项', true);
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 text-xs text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  列表
                </button>
                <button
                  type="button"
                  onClick={() => {
                    insertMarkdownSnippet('[', '](https://)', '链接文字');
                  }}
                  className="whitespace-nowrap border border-transparent px-2 py-1 text-xs text-slate-700 hover:border-slate-300 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  链接
                </button>
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />
                <label
                  className={`cursor-pointer whitespace-nowrap border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white ${
                    uploadingImage ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  {uploadingImage ? '图片上传中...' : '插入本地图片'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    onChange={handleImageFileInput}
                    className="sr-only"
                  />
                </label>
              </div>
              <span className="hidden font-mono text-[11px] text-slate-400 xl:inline dark:text-slate-500">
                用 ## 标题 自动分章 · 支持粘贴截图上传 · Ctrl+S 保存
              </span>
            </div>
          ) : null}

          {/* Editor & Live Preview Split Canvas */}
          <div
            className={
              paneMode === 'split'
                ? 'grid min-h-[64vh] divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-slate-800'
                : 'min-h-[64vh]'
            }
          >
            {paneMode !== 'preview' ? (
              <div className="flex flex-col">
                <textarea
                  ref={textareaRef}
                  value={draft.markdown}
                  onChange={(e) => {
                    updateDraft((prev) => ({ ...prev, markdown: e.target.value }));
                  }}
                  onKeyDown={handleEditorKeyDown}
                  onPaste={handleEditorPaste}
                  placeholder={`像在 Typora / Obsidian / Notion 中一样直接写文章...\n\n空一行自动分段；使用 ## 二级标题 会自动划分右侧目录章节（无需手动填写 section-id）。\n\n## 第一章：起因\n\n支持 **粗体**、*斜体*、\`行内代码\`、代码块、列表、引用，也支持直接粘贴截图上传到本地。`}
                  className="min-h-[64vh] w-full flex-1 resize-y bg-white px-6 py-5 font-mono text-[14px] leading-7 text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:outline-none dark:bg-[#0f141d] dark:text-slate-200 dark:placeholder:text-slate-500"
                />
              </div>
            ) : null}

            {paneMode !== 'write' ? (
              <div
                className={`overflow-y-auto bg-slate-50/35 px-6 py-6 sm:px-8 dark:bg-[#131822] ${
                  paneMode === 'preview'
                    ? 'mx-auto max-w-3xl bg-white dark:bg-[#131822]'
                    : 'max-h-[78vh]'
                }`}
              >
                {paneMode === 'preview' ? (
                  <header className="mb-8 space-y-3 border-b border-slate-200 pb-6 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {draft.category || '随笔'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{draft.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>约 {effectiveMinutes} 分钟阅读</span>
                    </div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                      {draft.title.trim() || '未命名文章'}
                    </h1>
                    {draft.excerpt.trim() !== '' ? (
                      <p className="border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
                        {draft.excerpt}
                      </p>
                    ) : null}
                  </header>
                ) : null}

                {parsedSections.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-400 dark:text-slate-500">
                    在左侧输入 Markdown 正文，这里将实时渲染前台阅读效果。
                  </p>
                ) : (
                  <div className="space-y-9">
                    {parsedSections.map((section, idx) => (
                      <section key={section.id} className="space-y-4">
                        <h2 className="flex items-baseline gap-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
                          <span className="font-mono text-xs font-semibold text-[#ea7c9c]">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{section.heading}</span>
                        </h2>
                        <div className="space-y-4 text-[15px] leading-8 text-slate-700 dark:text-slate-300">
                          {section.paragraphs.map((paragraph, pIdx) => (
                            <MarkdownBlock
                              key={`${section.id}-${String(pIdx)}`}
                              content={paragraph}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Full-Height Slide-Over Settings Drawer (Ghost / Halo Style, never squishes editor) */}
        {settingsOpen ? (
          <>
            <div
              aria-hidden="true"
              onClick={() => {
                setSettingsOpen(false);
              }}
              className="fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[1px] transition-opacity dark:bg-black/55"
            />
            <aside
              aria-label="文章属性与发布设置"
              className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[432px] flex-col border-l border-slate-200 bg-white shadow-[-16px_0_40px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-[#131822] dark:shadow-[-16px_0_40px_rgba(0,0,0,0.55)]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    文章摘要与发布设置
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    按 Esc 或点击空白处收起
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {editingId !== null && draft.slug !== '' ? (
                    <Link
                      to="/articles/$slug"
                      params={{ slug: draft.slug }}
                      className="whitespace-nowrap border border-slate-200 px-2.5 py-1 font-mono text-xs text-slate-600 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                    >
                      前台查看 ↗
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    aria-label="关闭设置面板"
                    onClick={() => {
                      setSettingsOpen(false);
                    }}
                    className="flex h-8 w-8 items-center justify-center border border-slate-200 bg-white font-mono text-sm text-slate-500 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-400 dark:hover:text-white"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                {/* 1. Excerpt (primary editorial field) */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="article-excerpt"
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      文章摘要
                    </label>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          draft.excerpt.length >= 250
                            ? 'font-semibold text-amber-700 dark:text-amber-300'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {draft.excerpt.length} / 280
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const extracted = extractExcerptFromMarkdown(draft.markdown, 180);
                          if (extracted === '') {
                            onNotify('error', '请先在左侧输入正文内容再提取摘要');
                            return;
                          }
                          updateDraft((prev) => ({ ...prev, excerpt: extracted }));
                        }}
                        className="font-mono text-[11px] text-slate-600 underline underline-offset-2 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
                      >
                        从正文提取
                      </button>
                      {draft.excerpt !== '' ? (
                        <button
                          type="button"
                          onClick={() => {
                            updateDraft((prev) => ({ ...prev, excerpt: '' }));
                          }}
                          className="font-mono text-[11px] text-slate-400 hover:text-[#a53b5d] dark:text-slate-500 dark:hover:text-[#f29bb5]"
                        >
                          清空
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <textarea
                    ref={excerptRef}
                    id="article-excerpt"
                    rows={5}
                    maxLength={280}
                    value={draft.excerpt}
                    onChange={(e) => {
                      updateDraft((prev) => ({ ...prev, excerpt: e.target.value }));
                    }}
                    placeholder="显示在首页文章列表与文章顶部导语；留空时保存会自动从正文提取。"
                    className="min-h-[124px] w-full resize-y border border-slate-300 bg-white px-3.5 py-2.5 text-[13px] leading-6 text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                  />
                </section>

                {/* 2. Slug */}
                <section className="space-y-2 border-t border-slate-100 pt-5 dark:border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="article-slug"
                      className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      文章链接 (Slug)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        updateDraft((prev) => ({
                          ...prev,
                          slug: generateSlugFromTitle(prev.title, prev.publishedAt),
                        }));
                      }}
                      className="font-mono text-[11px] text-slate-600 underline underline-offset-2 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                      自动生成
                    </button>
                  </div>
                  <div className="flex items-stretch border border-slate-300 bg-white focus-within:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:focus-within:border-slate-400">
                    <span className="flex items-center border-r border-slate-200 bg-slate-50 px-2.5 font-mono text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-500">
                      /articles/
                    </span>
                    <input
                      id="article-slug"
                      type="text"
                      pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                      value={draft.slug}
                      onChange={(e) => {
                        updateDraft((prev) => ({ ...prev, slug: e.target.value }));
                      }}
                      placeholder="留空则保存时自动生成"
                      className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-xs text-slate-900 outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>
                </section>

                {/* 3. Category & Tags */}
                <section className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800/80">
                  <div className="space-y-2">
                    <label
                      htmlFor="article-category"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      分类
                    </label>
                    <input
                      id="article-category"
                      type="text"
                      maxLength={32}
                      value={draft.category}
                      onChange={(e) => {
                        updateDraft((prev) => ({ ...prev, category: e.target.value }));
                      }}
                      placeholder="例如：工程实践 / 随笔"
                      className="w-full border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                    />
                    {allCategories.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {allCategories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              updateDraft((prev) => ({ ...prev, category: cat }));
                            }}
                            className={`whitespace-nowrap border px-2 py-0.5 text-xs transition-colors ${
                              draft.category === cat
                                ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950'
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="article-tag-input"
                      className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      标签
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="article-tag-input"
                        type="text"
                        maxLength={24}
                        value={tagInput}
                        onChange={(e) => {
                          setTagInput(e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ',') {
                            e.preventDefault();
                            commitTagInput();
                          }
                        }}
                        placeholder="输入标签后按回车添加"
                        className="min-w-0 flex-1 border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          commitTagInput();
                        }}
                        className="whitespace-nowrap border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
                      >
                        添加
                      </button>
                    </div>
                    {draft.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {draft.tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              removeTag(tag);
                            }}
                            title="点击移除该标签"
                            className="inline-flex items-center gap-1 border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-800 hover:border-[#ea7c9c] hover:bg-[#fdecf1] hover:text-[#a53b5d] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-[#ea7c9c] dark:hover:bg-[#ea7c9c]/15 dark:hover:text-[#f29bb5]"
                          >
                            <span>#{tag}</span>
                            <span aria-hidden="true">×</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {allTags.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="text-slate-400 dark:text-slate-500">常用：</span>
                        {allTags
                          .filter((tag) => !draft.tags.includes(tag))
                          .slice(0, 10)
                          .map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                commitTagInput(tag);
                              }}
                              className="font-mono text-[11px] text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-slate-950 dark:text-slate-400 dark:decoration-slate-600 dark:hover:text-slate-100"
                            >
                              +{tag}
                            </button>
                          ))}
                      </div>
                    ) : null}
                  </div>
                </section>

                {/* 4. Publishing options */}
                <section className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800/80">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="article-date"
                        className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        发布日期
                      </label>
                      <input
                        id="article-date"
                        type="date"
                        required
                        value={draft.publishedAt}
                        onChange={(e) => {
                          updateDraft((prev) => ({ ...prev, publishedAt: e.target.value }));
                        }}
                        className="w-full border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor="article-minutes"
                          className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                        >
                          阅读分钟
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            updateDraft((prev) => ({
                              ...prev,
                              autoMinutes: true,
                              readingMinutes: estimatedMinutes,
                            }));
                          }}
                          className="font-mono text-[11px] text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        >
                          自动({estimatedMinutes})
                        </button>
                      </div>
                      <input
                        id="article-minutes"
                        type="number"
                        min={1}
                        required
                        value={effectiveMinutes}
                        onChange={(e) => {
                          updateDraft((prev) => ({
                            ...prev,
                            autoMinutes: false,
                            readingMinutes: Math.max(1, Number(e.target.value) || 1),
                          }));
                        }}
                        className="w-full border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.featured}
                    onClick={() => {
                      updateDraft((prev) => ({ ...prev, featured: !prev.featured }));
                    }}
                    className="flex w-full items-center justify-between border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-left transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        设为精选文章
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        在首页文章列表中高亮展示精选标记
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center transition-colors ${
                        draft.featured
                          ? 'bg-slate-900 dark:bg-slate-100'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 bg-white transition-transform dark:bg-[#0f141d] ${
                          draft.featured ? 'translate-x-[18px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </span>
                  </button>
                </section>

                {/* 5. Clickable Auto-Detected Outline */}
                <section className="space-y-2.5 border-t border-slate-100 pt-5 dark:border-slate-800/80">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      文章目录（点击定位）
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                      {parsedSections.length} 节
                    </span>
                  </div>
                  {parsedSections.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      在正文中使用 <code className="font-mono">## 标题</code> 即可自动划分章节。
                    </p>
                  ) : (
                    <ol className="space-y-1">
                      {parsedSections.map((sec, idx) => (
                        <li key={sec.id}>
                          <button
                            type="button"
                            onClick={() => {
                              jumpToSectionHeading(sec.heading);
                            }}
                            className="flex w-full items-baseline gap-2.5 px-2 py-1.5 text-left text-xs text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"
                          >
                            <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="truncate">{sec.heading}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                  }}
                  className="whitespace-nowrap border border-slate-300 bg-white px-4 py-1.5 font-mono text-xs text-slate-700 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
                >
                  完成
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="geek-btn whitespace-nowrap border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#090d14] dark:hover:bg-white"
                >
                  {saving ? '保存中...' : editingId === null ? '发布文章' : '保存修改'}
                </button>
              </div>
            </aside>
          </>
        ) : null}
      </div>

      {pendingCropFile !== null ? (
        <ImageCropUploadModal
          file={pendingCropFile}
          title="文章插图裁剪与 WebP 压缩"
          defaultAspect="free"
          defaultMaxEdge={1920}
          onCancel={() => {
            setPendingCropFile(null);
          }}
          onConfirm={(processedFile, meta) => uploadAndInsertImage(processedFile, meta)}
        />
      ) : null}
    </form>
  );
}
