import { type GalleryAspect, type GalleryItem, type GalleryItemInput } from '@xiey/shared';
import {
  type ChangeEvent,
  type DragEvent,
  type ReactElement,
  type SyntheticEvent,
  useState,
} from 'react';
import { resolveMediaUrl } from '@/lib/api';
import {
  formatGalleryFallbackTitle,
  GALLERY_CATEGORY_LABELS,
  GALLERY_CATEGORY_ORDER,
} from '@/lib/galleryCategories';
import { type AspectPreset, fetchImageUrlAsFile, formatBytes } from '@/lib/imageProcessor';
import { adminApi } from './adminApi';
import { ImageCropUploadModal } from './ImageCropUploadModal';

interface GalleryTabProps {
  readonly token: string;
  readonly items: readonly GalleryItem[];
  readonly onReload: () => Promise<void>;
  readonly onNotify: (type: 'success' | 'error', message: string) => void;
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyGalleryForm(): GalleryItemInput {
  return {
    title: '',
    caption: '',
    location: '',
    takenAt: todayDate(),
    category: 'other',
    aspect: 'landscape',
    imageUrl: '',
    cameraNote: '',
  };
}

function detectGalleryAspect(width: number, height: number): GalleryAspect {
  if (width <= 0 || height <= 0) {
    return 'landscape';
  }
  const ratio = width / height;
  if (ratio > 1.15) {
    return 'landscape';
  }
  if (ratio < 0.85) {
    return 'portrait';
  }
  return 'square';
}

export function GalleryTab({ token, items, onReload, onNotify }: GalleryTabProps): ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GalleryItemInput>(emptyGalleryForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  function defaultCropPreset(): AspectPreset {
    if (editingId === null && form.imageUrl.trim() === '') {
      return 'free';
    }
    if (form.aspect === 'portrait') {
      return '3:4';
    }
    if (form.aspect === 'square') {
      return '1:1';
    }
    return 'free';
  }

  function handleSelectImageFile(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }
    setPendingCropFile(file);
  }

  function handleDropImage(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragOver(false);
    if (uploading) {
      return;
    }
    const file = event.dataTransfer.files[0];
    if (file?.type.startsWith('image/') === true) {
      setPendingCropFile(file);
    }
  }

  async function handleRecropExisting(): Promise<void> {
    const rawUrl = form.imageUrl.trim();
    if (rawUrl === '') {
      return;
    }
    setUploading(true);
    try {
      const file = await fetchImageUrlAsFile(resolveMediaUrl(rawUrl), 'gallery');
      setPendingCropFile(file);
    } catch (err: unknown) {
      onNotify(
        'error',
        err instanceof Error ? err.message : '无法读取当前图片进行裁剪，请重新选择本地文件',
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleConfirmCropUpload(
    processedFile: File,
    meta: {
      readonly originalBytes: number;
      readonly finalBytes: number;
      readonly width: number;
      readonly height: number;
      readonly convertedToWebp: boolean;
    },
  ): Promise<void> {
    setUploading(true);
    try {
      const uploaded = await adminApi.uploadImage(token, processedFile);
      const detectedAspect =
        meta.width > 0 && meta.height > 0
          ? detectGalleryAspect(meta.width, meta.height)
          : form.aspect;
      setForm((prev) => ({
        ...prev,
        imageUrl: uploaded.url,
        aspect: detectedAspect,
      }));
      setPendingCropFile(null);
      const summary = meta.convertedToWebp
        ? `已裁剪并压缩为 WebP（${String(meta.width)}×${String(meta.height)} · ${formatBytes(meta.finalBytes)}），可直接点击「添加作品」发布`
        : `图片已上传到本地（${formatBytes(meta.finalBytes)}），可直接发布`;
      onNotify('success', summary);
    } finally {
      setUploading(false);
    }
  }

  function startNew(): void {
    setEditingId(null);
    setForm(emptyGalleryForm());
    setShowAdvanced(false);
  }

  function startEdit(item: GalleryItem): void {
    setEditingId(item.id);
    setForm({
      title: item.title,
      caption: item.caption,
      location: item.location,
      takenAt: item.takenAt,
      category: item.category,
      aspect: item.aspect,
      imageUrl: item.imageUrl,
      cameraNote: item.cameraNote,
    });
    setShowAdvanced(item.location.trim() !== '' || item.cameraNote.trim() !== '');
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (form.imageUrl.trim() === '') {
      onNotify('error', '请先上传图片或填写图片链接');
      return;
    }
    setSaving(true);
    try {
      const payload: GalleryItemInput = {
        ...form,
        title: form.title.trim(),
        caption: form.caption.trim(),
        location: form.location.trim(),
        cameraNote: form.cameraNote.trim(),
        imageUrl: form.imageUrl.trim(),
      };
      if (editingId === null) {
        await adminApi.createGalleryItem(token, payload);
        onNotify('success', '画廊作品已发布');
        setForm(emptyGalleryForm());
        setShowAdvanced(false);
      } else {
        await adminApi.updateGalleryItem(token, editingId, payload);
        onNotify('success', '画廊作品已更新');
      }
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存画廊失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: GalleryItem): Promise<void> {
    const label = formatGalleryFallbackTitle(item);
    if (!window.confirm(`确定删除画廊作品「${label}」吗？`)) {
      return;
    }
    try {
      await adminApi.deleteGalleryItem(token, item.id);
      if (editingId === item.id) {
        startNew();
      }
      onNotify('success', '画廊作品已删除');
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '删除失败');
    }
  }

  const extraFilledCount =
    (form.location.trim() !== '' ? 1 : 0) + (form.cameraNote.trim() !== '' ? 1 : 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.35fr]">
      <div className="geek-panel space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            画廊列表 ({items.length})
          </h2>
          <button
            type="button"
            onClick={startNew}
            className="geek-btn border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950"
          >
            + 新增作品
          </button>
        </div>

        {items.length === 0 ? (
          <p className="border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
            数据库暂无画廊作品。
          </p>
        ) : (
          <div className="divide-y divide-slate-200 border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {items.map((item) => (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 p-3 ${
                  editingId === item.id
                    ? 'bg-[#eaf6fd]/60 dark:bg-[#49a3df]/12'
                    : 'bg-white dark:bg-[#131822]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={resolveMediaUrl(item.imageUrl)}
                    alt={formatGalleryFallbackTitle(item)}
                    className="h-10 w-10 shrink-0 border border-slate-200 bg-slate-50 object-cover dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title.trim() !== '' ? (
                        item.title
                      ) : (
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          无题 · {GALLERY_CATEGORY_LABELS[item.category]}
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {GALLERY_CATEGORY_LABELS[item.category]} · {item.takenAt}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      startEdit(item);
                    }}
                    className="border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] text-slate-700 hover:border-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-400 dark:hover:text-white"
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void handleDelete(item);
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
        className="geek-panel space-y-5 p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingId === null ? '上传画廊图片' : '编辑画廊作品'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              只需上传图片即可发布，标题、配文、来源与设备备注全部选填。
            </p>
          </div>
          {editingId !== null ? (
            <button
              type="button"
              onClick={startNew}
              className="shrink-0 font-mono text-xs text-slate-500 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              取消编辑
            </button>
          ) : null}
        </div>

        {/* 1. Primary Image Drop / Upload Zone (ONLY required input) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
              图片 <span className="text-[#5b5bd6] dark:text-[#818cf8]">*</span>
            </span>
            <div className="flex items-center gap-1.5">
              {form.imageUrl.trim() !== '' ? (
                <>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      void handleRecropExisting();
                    }}
                    className="border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-[#5b5bd6] hover:border-[#5b5bd6] disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-[#a5b4fc] dark:hover:border-[#818cf8]"
                  >
                    重新裁剪
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => {
                      setForm((prev) => ({ ...prev, imageUrl: '' }));
                    }}
                    className="border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-500 hover:border-[#ea7c9c] hover:text-[#a53b5d] disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                  >
                    清空
                  </button>
                </>
              ) : null}
              <label
                className={`cursor-pointer border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950 ${
                  uploading ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                {uploading ? '处理中...' : '选择图片 / 裁剪'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleSelectImageFile}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => {
              setDragOver(false);
            }}
            onDrop={handleDropImage}
            className={`relative flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed p-3 transition-colors ${
              dragOver
                ? 'border-[#5b5bd6] bg-[#5b5bd6]/5 dark:border-[#818cf8] dark:bg-[#818cf8]/10'
                : 'border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/50'
            }`}
          >
            {form.imageUrl.trim() !== '' ? (
              <div className="flex w-full items-center gap-4">
                <img
                  src={resolveMediaUrl(form.imageUrl)}
                  alt={form.title !== '' ? form.title : '画廊预览'}
                  className="h-28 w-36 shrink-0 rounded-lg border border-slate-200 bg-white object-cover dark:border-slate-700 dark:bg-slate-950"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    已就绪 · 拖拽新图到此处可直接替换
                  </p>
                  <input
                    type="text"
                    required
                    value={form.imageUrl}
                    onChange={(e) => {
                      setForm({ ...form, imageUrl: e.target.value });
                    }}
                    placeholder="图片链接或上传后的本地路径"
                    className="w-full border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#5b5bd6] dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-[#818cf8]"
                  />
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col items-center gap-2.5 py-3 text-center">
                <label
                  className={`cursor-pointer rounded-lg border border-slate-900/15 bg-white px-4 py-2 font-mono text-xs font-medium text-slate-800 shadow-xs transition-colors hover:border-[#5b5bd6] hover:text-[#5b5bd6] dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-[#818cf8] dark:hover:text-[#a5b4fc] ${
                    uploading ? 'pointer-events-none opacity-60' : ''
                  }`}
                >
                  {uploading ? '处理中...' : '点击选择本地图片（或拖拽到此处）'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={handleSelectImageFile}
                    className="sr-only"
                  />
                </label>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  支持手动裁剪与自动 WebP 压缩；也可在下方直接粘贴图片外链
                </p>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => {
                    setForm({ ...form, imageUrl: e.target.value });
                  }}
                  placeholder="或粘贴图片链接：https://... 或 /art/..."
                  className="mt-1 w-full max-w-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-[#5b5bd6] dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#818cf8]"
                />
              </div>
            )}
          </div>
        </div>

        {/* 2. Quick Category Picker (defaults to 'other') */}
        <div className="space-y-2">
          <span className="block font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
            分类（默认：随手存）
          </span>
          <div className="flex flex-wrap gap-1.5">
            {GALLERY_CATEGORY_ORDER.map((cat) => {
              const active = form.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setForm({ ...form, category: cat });
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors ${
                    active
                      ? 'border-[#5b5bd6] bg-[#5b5bd6] font-medium text-white dark:border-[#818cf8] dark:bg-[#818cf8] dark:text-[#0a0c12]'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-900 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-slate-500'
                  }`}
                >
                  {GALLERY_CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Optional Title & Caption */}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>
              标题 <span className="font-normal text-slate-400">（选填）</span>
            </span>
            <input
              type="text"
              maxLength={80}
              placeholder="留空也可以直接发布"
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>
              一句话配文 <span className="font-normal text-slate-400">（选填）</span>
            </span>
            <input
              type="text"
              maxLength={200}
              placeholder="啥也不想说就留空"
              value={form.caption}
              onChange={(e) => {
                setForm({ ...form, caption: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </label>
        </div>

        {/* 4. Collapsible Extra Metadata (Location/Source, Model/Camera, Date, Aspect) */}
        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setShowAdvanced((prev) => !prev);
            }}
            className="flex items-center gap-2 font-mono text-xs text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <span>{showAdvanced ? '▾' : '▸'}</span>
            <span>
              补充信息：来源 / 模型 / 相机 / 日期（全部选填
              {extraFilledCount > 0 ? ` · 已填 ${String(extraFilledCount)} 项` : ''}）
            </span>
          </button>

          {showAdvanced ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>来源 / 地点（选填）</span>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="如：崩坏：星穹铁道 / Midjourney / 上海"
                  value={form.location}
                  onChange={(e) => {
                    setForm({ ...form, location: e.target.value });
                  }}
                  className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                />
              </label>

              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>模型 / 设备备注（选填）</span>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="如：Flux.1 / 4K 截图 / Ricoh GR IIIx"
                  value={form.cameraNote}
                  onChange={(e) => {
                    setForm({ ...form, cameraNote: e.target.value });
                  }}
                  className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
                />
              </label>

              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>日期</span>
                <input
                  type="date"
                  required
                  value={form.takenAt}
                  onChange={(e) => {
                    setForm({ ...form, takenAt: e.target.value });
                  }}
                  className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
                />
              </label>

              <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>画幅比例（上传时自动识别）</span>
                <select
                  value={form.aspect}
                  onChange={(e) => {
                    setForm({ ...form, aspect: e.target.value as GalleryAspect });
                  }}
                  className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
                >
                  <option value="landscape">横图 (landscape)</option>
                  <option value="portrait">竖图 (portrait)</option>
                  <option value="square">方图 (square)</option>
                </select>
              </label>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            {form.imageUrl.trim() === '' ? '上传图片后即可直接发布' : '已就绪，可直接发布'}
          </span>
          <button
            type="submit"
            disabled={saving || form.imageUrl.trim() === ''}
            className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[3px_3px_0_0_#090d14] dark:hover:bg-white"
          >
            {saving ? '保存中...' : editingId === null ? '发布到画廊' : '保存修改'}
          </button>
        </div>
      </form>

      {pendingCropFile !== null ? (
        <ImageCropUploadModal
          file={pendingCropFile}
          title={form.title.trim() !== '' ? `画廊作品 · ${form.title}` : '画廊图片裁剪与 WebP 压缩'}
          defaultAspect={defaultCropPreset()}
          defaultMaxEdge={1920}
          onCancel={() => {
            setPendingCropFile(null);
          }}
          onConfirm={handleConfirmCropUpload}
        />
      ) : null}
    </div>
  );
}
