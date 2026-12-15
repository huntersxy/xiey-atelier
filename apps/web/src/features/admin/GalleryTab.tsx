import {
  type GalleryAspect,
  type GalleryCategory,
  type GalleryItem,
  type GalleryItemInput,
} from '@xiey/shared';
import { type ChangeEvent, type ReactElement, type SyntheticEvent, useState } from 'react';
import { resolveMediaUrl } from '@/lib/api';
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
    category: 'landscape',
    aspect: 'landscape',
    imageUrl: '',
    cameraNote: '',
  };
}

export function GalleryTab({ token, items, onReload, onNotify }: GalleryTabProps): ReactElement {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GalleryItemInput>(emptyGalleryForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);

  function galleryAspectToPreset(aspect: GalleryAspect): AspectPreset {
    if (aspect === 'portrait') {
      return '3:4';
    }
    if (aspect === 'square') {
      return '1:1';
    }
    return '4:3';
  }

  function handleSelectImageFile(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) {
      return;
    }
    setPendingCropFile(file);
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
      setForm((prev) => ({ ...prev, imageUrl: uploaded.url }));
      setPendingCropFile(null);
      const summary = meta.convertedToWebp
        ? `已裁剪并压缩为 WebP（${String(meta.width)}×${String(meta.height)} · ${formatBytes(meta.finalBytes)}），保存作品后生效`
        : `图片已上传到本地（${formatBytes(meta.finalBytes)}），保存作品后生效`;
      onNotify('success', summary);
    } finally {
      setUploading(false);
    }
  }

  function startNew(): void {
    setEditingId(null);
    setForm(emptyGalleryForm());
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
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId === null) {
        await adminApi.createGalleryItem(token, form);
        onNotify('success', '画廊作品已添加');
        setForm(emptyGalleryForm());
      } else {
        await adminApi.updateGalleryItem(token, editingId, form);
        onNotify('success', '画廊作品已更新');
      }
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '保存画廊失败');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, title: string): Promise<void> {
    if (!window.confirm(`确定删除画廊作品「${title}」吗？`)) {
      return;
    }
    try {
      await adminApi.deleteGalleryItem(token, id);
      if (editingId === id) {
        startNew();
      }
      onNotify('success', '画廊作品已删除');
      await onReload();
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : '删除失败');
    }
  }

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
                    alt={item.title}
                    className="h-10 w-10 shrink-0 border border-slate-200 bg-slate-50 object-cover dark:border-slate-700 dark:bg-slate-800"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.category} · {item.takenAt}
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
                      void handleDelete(item.id, item.title);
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
            {editingId === null ? '新增画廊作品' : '编辑画廊作品'}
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

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">TITLE</span>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => {
                setForm({ ...form, title: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
            />
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">LOCATION</span>
            <input
              type="text"
              required
              placeholder="拍摄地点"
              value={form.location}
              onChange={(e) => {
                setForm({ ...form, location: e.target.value });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="font-mono">CAPTION</span>
          <textarea
            rows={2}
            required
            value={form.caption}
            onChange={(e) => {
              setForm({ ...form, caption: e.target.value });
            }}
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">CATEGORY</span>
            <select
              value={form.category}
              onChange={(e) => {
                setForm({ ...form, category: e.target.value as GalleryCategory });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
            >
              <option value="landscape">landscape (风光)</option>
              <option value="street">street (街拍)</option>
              <option value="minimal">minimal (极简)</option>
              <option value="studio">studio (静物)</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">ASPECT</span>
            <select
              value={form.aspect}
              onChange={(e) => {
                setForm({ ...form, aspect: e.target.value as GalleryAspect });
              }}
              className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:focus:border-slate-400"
            >
              <option value="landscape">landscape</option>
              <option value="portrait">portrait</option>
              <option value="square">square</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span className="font-mono">TAKEN AT</span>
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
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
              IMAGE URL（支持外链或本地裁剪转 WebP）
            </span>
            <div className="flex items-center gap-1.5">
              {form.imageUrl.trim() !== '' ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    void handleRecropExisting();
                  }}
                  className="border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-[#5b5bd6] hover:border-[#5b5bd6] disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-[#a5b4fc] dark:hover:border-[#818cf8]"
                >
                  裁剪当前
                </button>
              ) : null}
              <label
                className={`cursor-pointer border border-slate-800 bg-white px-2.5 py-1 font-mono text-xs text-slate-900 hover:bg-slate-900 hover:text-white dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-200 dark:hover:bg-slate-100 dark:hover:text-slate-950 ${
                  uploading ? 'pointer-events-none opacity-60' : ''
                }`}
              >
                {uploading ? '处理中...' : '上传 / 裁剪'}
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
          <div className="flex items-center gap-3">
            {form.imageUrl.trim() !== '' ? (
              <img
                src={resolveMediaUrl(form.imageUrl)}
                alt={form.title !== '' ? form.title : '画廊预览'}
                className="h-12 w-12 shrink-0 border border-slate-300 bg-slate-50 object-cover dark:border-slate-700 dark:bg-slate-800"
              />
            ) : null}
            <input
              type="text"
              required
              value={form.imageUrl}
              onChange={(e) => {
                setForm({ ...form, imageUrl: e.target.value });
              }}
              placeholder="/art/gallery-01.jpg 或 https://... 或点击右上角上传"
              className="min-w-0 flex-1 border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
            />
          </div>
        </div>

        <label className="block space-y-1 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="font-mono">CAMERA NOTE</span>
          <input
            type="text"
            required
            value={form.cameraNote}
            onChange={(e) => {
              setForm({ ...form, cameraNote: e.target.value });
            }}
            placeholder="Ricoh GR IIIx · 40mm"
            className="w-full border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="geek-btn border border-slate-900 bg-slate-900 px-5 py-2 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[3px_3px_0_0_#090d14] dark:hover:bg-white"
          >
            {saving ? '保存中...' : editingId === null ? '添加作品' : '保存修改'}
          </button>
        </div>
      </form>

      {pendingCropFile !== null ? (
        <ImageCropUploadModal
          file={pendingCropFile}
          title={form.title.trim() !== '' ? `画廊作品 · ${form.title}` : '画廊作品图片'}
          defaultAspect={galleryAspectToPreset(form.aspect)}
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
