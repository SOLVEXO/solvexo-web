import { type ChangeEvent, type KeyboardEvent, useEffect, useId, useRef, useState, lazy, Suspense } from 'react';
import { Camera, Plus, Upload, Loader2, X, File as FileIcon, FolderOpen, Link2 } from 'lucide-react';
import { clsx } from 'clsx';
import {
  DndContext, closestCenter, MouseSensor, TouchSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useUpload, friendlyUploadError } from '@/hooks/upload/useUpload';
import { isNetworkError } from '@/api/client';
import type { PrivateUploadData } from '@/api/upload';
import { apiUploadMediaAsset, apiUploadMediaAssetFromUrl } from '@/api/services/mediaLibrary';
import { compressImage } from './imageCompress';

export type { PrivateUploadData };

// Lazy — most `ImageUpload` call sites never pass `storeId`, so the Files
// Library picker (and its own API calls) shouldn't be in every bundle chunk
// that happens to render a plain logo/product-image uploader.
/** Matches the backend image ceiling (upload-file-validation.ts). */
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

const MediaLibraryPickerModal = lazy(() =>
  import('@/features/seller/store/Dashboard/OnlineStore/builder/MediaLibraryPickerModal').then(m => ({ default: m.MediaLibraryPickerModal })),
);

// ── ImageUpload ───────────────────────────────────────────────────────────────

function SortableImageTile({ id, url, isCover, draggable, onRemove, tag }: {
  id: string; url: string; isCover: boolean; draggable: boolean; onRemove: () => void; tag?: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: !draggable });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...(draggable ? listeners : {})}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1, zIndex: isDragging ? 10 : undefined }}
      className={clsx(
        'relative w-[88px] h-[88px] rounded-lg overflow-hidden border group select-none',
        isCover ? 'border-brand-orange' : 'border-bone',
        draggable && 'cursor-grab active:cursor-grabbing',
      )}
      aria-label={draggable ? `Image ${Number(id) + 1}${isCover ? ' (cover)' : ''} — drag to reorder` : undefined}
    >
      <img loading="lazy" decoding="async" src={url} alt="" draggable={false} className="w-full h-full object-cover pointer-events-none" />
      {tag && (
        <span className="absolute top-1 left-1 max-w-[70%] truncate rounded bg-charcoal/80 px-1.5 py-[1px] text-[10px] font-semibold text-white pointer-events-none">{tag}</span>
      )}
      {isCover && (
        <span className="absolute bottom-0 inset-x-0 bg-brand-orange text-white text-[10px] font-semibold text-center py-[2px] pointer-events-none">Cover</span>
      )}
      <button
        type="button"
        onClick={onRemove}
        onPointerDown={e => e.stopPropagation()}
        aria-label="Remove image"
        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
      >
        <X size={10} />
      </button>
    </div>
  );
}

interface ImageUploadProps {
  value:      string[];
  onChange:   (urls: string[]) => void;
  maxFiles?:  number;
  accept?:    string;
  className?: string;
  /** When set, uploads through this widget are tracked into that store's
   *  Files Library, and a "Browse Library" option lets the seller reuse a
   *  previously-uploaded file instead of uploading a duplicate. Omit for
   *  call sites with no store context (e.g. a buyer review photo) — nothing
   *  changes for them. */
  storeId?: string;
  /** Multi mode: mark the first image with a "Cover" badge (product images). Images can always be dragged to reorder. */
  showCover?: boolean;
  /** Multi mode: a short label per photo URL (for example the colour it belongs to), shown on the tile. */
  tags?: Record<string, string>;
}

// The image field the seller touched last. The Customize rail's media library
// hands its pick to it through insertIntoActiveImage().
const imageTargets = new Map<string, (url: string) => boolean>();
let activeImageId: string | null = null;
export function insertIntoActiveImage(url: string): boolean {
  const fn = activeImageId ? imageTargets.get(activeImageId) : undefined;
  return fn ? fn(url) : false;
}

export function ImageUpload(props: ImageUploadProps) {
  const id = useId();
  return (
    <div style={{ display: 'contents' }} onPointerDownCapture={() => { activeImageId = id; }} onFocusCapture={() => { activeImageId = id; }}>
      <ImageUploadInner {...props} uploadId={id} />
    </div>
  );
}

function ImageUploadInner({
  value, onChange, maxFiles = 1, accept = 'image/png,image/jpeg,image/webp', className, storeId, showCover = false, tags, uploadId,
}: ImageUploadProps & { uploadId: string }) {
  const { upload, uploadUrl, uploading: plainUploading, error: plainError } = useUpload('public');
  const [libraryUploading, setLibraryUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  // "Paste a URL" is the alternative to the default file picker below — off
  // by default, every call site still opens straight to a file dialog.
  const [urlMode, setUrlMode] = useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);
  // Focus the URL box when the seller opens it (instead of the autoFocus prop).
  useEffect(() => { if (urlMode) urlInputRef.current?.focus(); }, [urlMode]);
  const [urlValue, setUrlValue] = useState('');
  const [urlError, setUrlError] = useState('');
  // Several files can be picked at once in multi mode, so "uploading" is tracked
  // for the whole batch (useUpload's own flag flips off as soon as the first
  // file in the batch finishes).
  const [batchUploading, setBatchUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const uploading = plainUploading || libraryUploading || batchUploading;
  const error = plainError || urlError || notice;

  const addUrl = (url: string) => {
    if (maxFiles === 1) onChange([url]);
    else onChange([...value, url].slice(0, maxFiles));
  };
  const addUrlRef = useRef(addUrl);
  addUrlRef.current = addUrl;
  useEffect(() => {
    imageTargets.set(uploadId, url => { addUrlRef.current(url); return true; });
    return () => { imageTargets.delete(uploadId); if (activeImageId === uploadId) activeImageId = null; };
  }, [uploadId]);

  const uploadOne = async (original: File): Promise<string> => {
    const file = await compressImage(original);
    const send = () => storeId
      ? apiUploadMediaAsset(storeId, file).then(res => res.data.url)
      : upload(file).then(data => data.url);
    // A dropped connection ("Network Error") is transient — retry twice before giving up.
    for (let attempt = 0; ; attempt++) {
      try { return await send(); }
      catch (e) {
        if (attempt >= 2 || !isNetworkError(e)) throw e;
        await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
      }
    }
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;
    setNotice('');

    // Single-image widgets (logo, cover, …) keep the original one-file behaviour.
    if (maxFiles === 1) {
      if (storeId) setLibraryUploading(true);
      // The plain (no store) path already shows its error through useUpload; the
      // media-library path has no such state, so say what happened here.
      uploadOne(picked[0]).then(addUrl)
        .catch((err: unknown) => { if (storeId) setNotice(friendlyUploadError(err, 'Upload failed. Please try again.')); })
        .finally(() => setLibraryUploading(false));
      return;
    }

    const room = maxFiles - value.length;
    const candidates = picked.slice(0, Math.max(0, room));
    const tooBig = candidates.filter(f => f.size > MAX_IMAGE_BYTES);
    const files = candidates.filter(f => f.size <= MAX_IMAGE_BYTES);
    const notes: string[] = [];
    if (picked.length > candidates.length) {
      notes.push(`Only ${maxFiles} images are allowed — ${picked.length - candidates.length} extra ${picked.length - candidates.length === 1 ? 'file was' : 'files were'} skipped.`);
    }
    if (tooBig.length > 0) {
      notes.push(`${tooBig.map(f => `"${f.name}" (${(f.size / 1048576).toFixed(1)} MB)`).join(', ')} ${tooBig.length === 1 ? 'is' : 'are'} too large. Each image can be up to 20 MB — please compress ${tooBig.length === 1 ? 'it' : 'them'} and try again.`);
    }
    if (notes.length > 0) setNotice(notes.join(' '));
    if (files.length === 0) return;

    setBatchUploading(true);
    // Uploaded 2 at a time (firing all 5 at once split the bandwidth so thin
    // that every request hit the timeout); results keep the picked order and
    // one failed file doesn't drop the others.
    const CONCURRENCY = 2;
    const settled: PromiseSettledResult<string>[] = new Array(files.length);
    let next = 0;
    const worker = async () => {
      while (next < files.length) {
        const i = next++;
        try { settled[i] = { status: 'fulfilled', value: await uploadOne(files[i]) }; }
        catch (reason) { settled[i] = { status: 'rejected', reason }; }
      }
    };
    Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker)).then(() => settled)
      .then(results => {
        const urls = results.flatMap(r => (r.status === 'fulfilled' ? [r.value] : []));
        const failed = results.length - urls.length;
        if (urls.length > 0) onChange([...value, ...urls].slice(0, maxFiles));
        if (failed > 0) {
          const firstErr = results.find(r => r.status === 'rejected') as PromiseRejectedResult | undefined;
          const reason = firstErr?.reason instanceof Error ? friendlyUploadError(firstErr.reason, '') : '';
          setNotice(prev => [prev, `${failed} ${failed === 1 ? 'image' : 'images'} could not be uploaded${reason ? `: ${reason}` : '. Please try again.'}`].filter(Boolean).join(' '));
        }
      })
      .finally(() => setBatchUploading(false));
  };

  const submitUrl = () => {
    const trimmed = urlValue.trim();
    if (!trimmed) return;
    setUrlError('');
    const promise = storeId
      ? (() => { setLibraryUploading(true); return apiUploadMediaAssetFromUrl(storeId, trimmed).then(res => res.data).finally(() => setLibraryUploading(false)); })()
      : uploadUrl(trimmed);
    promise
      .then(data => { addUrl(data.url); setUrlValue(''); setUrlMode(false); })
      .catch((err: unknown) => setUrlError(friendlyUploadError(err, 'Could not load that image URL')));
  };

  const handleUrlKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); submitUrl(); }
    if (e.key === 'Escape') { setUrlMode(false); setUrlValue(''); setUrlError(''); }
  };

  const urlToggle = !urlMode && (
    <button
      type="button"
      onClick={() => setUrlMode(true)}
      className="text-[11px] font-semibold text-slate bg-transparent border-none cursor-pointer flex items-center gap-1 hover:text-brand-orange transition-colors"
    >
      <Link2 size={11} /> Add via URL
    </button>
  );

  const urlField = urlMode && (
    <div className="flex items-center gap-1.5 w-full max-w-[320px]">
      <input
        type="url"
        ref={urlInputRef}
        value={urlValue}
        onChange={e => setUrlValue(e.target.value)}
        onKeyDown={handleUrlKeyDown}
        placeholder="Paste image URL"
        disabled={uploading}
        className="flex-1 min-w-0 px-2.5 py-[7px] text-[12px] border border-bone rounded-md outline-none text-charcoal bg-white box-border focus:border-brand-orange"
      />
      <button
        type="button"
        onClick={submitUrl}
        disabled={uploading || !urlValue.trim()}
        className="px-2.5 py-[7px] rounded-md bg-brand-orange text-white text-[11px] font-semibold border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
      >
        {uploading ? <Loader2 size={12} className="animate-spin" /> : 'Add'}
      </button>
      <button
        type="button"
        onClick={() => { setUrlMode(false); setUrlValue(''); setUrlError(''); }}
        className="size-[26px] rounded-md flex items-center justify-center text-slate hover:text-charcoal bg-transparent border-none cursor-pointer shrink-0"
      >
        <X size={12} />
      </button>
    </div>
  );

  const remove = (i: number) => { setNotice(''); onChange(value.filter((_, idx) => idx !== i)); };

  // Drag to reorder (mouse, touch-and-hold, or keyboard). The first image is the
  // cover, so dropping a tile in slot 1 makes it the cover.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onChange(arrayMove(value, Number(active.id), Number(over.id)));
  };
  const canAdd = value.length < maxFiles;

  const libraryPicker = storeId && pickerOpen && (
    <Suspense fallback={null}>
      <MediaLibraryPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        storeId={storeId}
        onSelect={url => { addUrl(url); setPickerOpen(false); }}
        maxSelect={maxFiles > 1 ? maxFiles - value.length : undefined}
        onSelectMany={maxFiles > 1 ? (urls => { onChange([...value, ...urls].slice(0, maxFiles)); setPickerOpen(false); }) : undefined}
      />
    </Suspense>
  );

  // ── Single image (logo style) ─────────────────────────────────────────────
  if (maxFiles === 1) {
    const url = value[0] ?? null;
    return (
      <div className={clsx('flex flex-col items-start gap-1.5', className)}>
        <div className="relative isolate flex items-end gap-2">
          {url && !uploading && (
            <button
              type="button"
              aria-label="Remove image"
              onClick={() => remove(0)}
              className="absolute -top-1.5 -right-1.5 z-10 size-5 rounded-full bg-charcoal text-white flex items-center justify-center border-2 border-white cursor-pointer hover:bg-error"
            >
              <X size={11} />
            </button>
          )}
          <label className={clsx(
            'size-[72px] rounded-2xl bg-brand-pale-orange border-2 border-dashed border-brand-orange',
            'flex items-center justify-center shrink-0 overflow-hidden',
            uploading ? 'cursor-wait opacity-60' : 'cursor-pointer',
          )}>
            {uploading
              ? <Loader2 size={22} className="text-brand-orange animate-spin" />
              : url
                ? <img loading="lazy" decoding="async" src={url} alt="" className="max-w-full max-h-full object-contain" />
                : <Camera size={22} className="text-brand-orange" />}
            <input type="file" accept={accept} className="hidden" onChange={handleFile} disabled={uploading} />
          </label>
        </div>
        <div className="flex items-center gap-3">
          {storeId && (
            <button type="button" onClick={() => setPickerOpen(true)} className="text-[11px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer flex items-center gap-1">
              <FolderOpen size={11} /> Browse Library
            </button>
          )}
          {urlToggle}
        </div>
        {urlField}
        {error && <p className="text-[11px] text-error mt-1">{error}</p>}
        {libraryPicker}
      </div>
    );
  }

  // ── Multi image (product images) ──────────────────────────────────────────
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <div className="flex flex-wrap gap-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={value.map((_, i) => String(i))} strategy={rectSortingStrategy}>
            {value.map((url, i) => (
              <SortableImageTile key={i} id={String(i)} url={url} isCover={showCover && i === 0} draggable={value.length > 1} onRemove={() => remove(i)} tag={tags?.[url]} />
            ))}
          </SortableContext>
        </DndContext>
        {canAdd && (
          <label className={clsx(
            'w-[88px] h-[88px] rounded-lg border-2 border-dashed border-bone flex items-center justify-center',
            'hover:border-brand-orange hover:bg-brand-pale-orange transition-colors',
            uploading ? 'cursor-wait opacity-60' : 'cursor-pointer',
          )}>
            {uploading
              ? <Loader2 size={16} className="text-brand-orange animate-spin" />
              : <Plus size={18} className="text-slate" />}
            <input type="file" accept={accept} multiple className="hidden" onChange={handleFile} disabled={uploading} />
          </label>
        )}
      </div>
      {canAdd && (
        <div className="flex items-center gap-3">
          {storeId && (
            <button type="button" onClick={() => setPickerOpen(true)} className="text-[11px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer flex items-center gap-1 self-start">
              <FolderOpen size={11} /> Browse Library
            </button>
          )}
          {urlToggle}
        </div>
      )}
      {canAdd && urlField}
      {error && <p className="text-[11px] text-error w-full">{error}</p>}
      {libraryPicker}
    </div>
  );
}

// ── PasteImageUrl ─────────────────────────────────────────────────────────────
// A small, self-contained "Add via URL" toggle + inline input — the same
// pattern `ImageUpload` builds inline above, extracted for the handful of
// hand-rolled single-avatar uploaders in the app (Admin/Seller profile photo,
// Onboarding's store logo) that render their own custom avatar circle instead
// of using `ImageUpload` directly. Owns its own toggle/loading/error state —
// the caller only supplies the actual upload call and what to do with the
// resulting URL.
interface PasteImageUrlProps {
  upload: (url: string) => Promise<{ url: string }>;
  placeholder?: string;
  onUploaded: (url: string) => void;
  className?: string;
}

export function PasteImageUrl({ upload, onUploaded, className, placeholder = 'Paste image URL' }: PasteImageUrlProps) {
  const [mode, setMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (mode) inputRef.current?.focus(); }, [mode]);
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setMode(false); setValue(''); setError(''); };

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setError('');
    setSubmitting(true);
    upload(trimmed)
      .then(data => { onUploaded(data.url); reset(); })
      .catch((err: unknown) => setError(friendlyUploadError(err, 'Could not load that image URL')))
      .finally(() => setSubmitting(false));
  };

  if (!mode) {
    return (
      <button
        type="button"
        onClick={() => setMode(true)}
        className={clsx('text-[11px] font-semibold text-slate bg-transparent border-none cursor-pointer flex items-center gap-1 hover:text-brand-orange transition-colors', className)}
      >
        <Link2 size={11} /> Add via URL
      </button>
    );
  }

  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      <div className="flex items-center gap-1.5">
        <input
          type="url"
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } if (e.key === 'Escape') reset(); }}
          placeholder={placeholder}
          disabled={submitting}
          className="flex-1 min-w-0 px-2.5 py-[6px] text-[12px] border border-bone rounded-md outline-none text-charcoal bg-white box-border focus:border-brand-orange"
        />
        <button type="button" onClick={submit} disabled={submitting || !value.trim()}
          className="px-2.5 py-[6px] rounded-md bg-brand-orange text-white text-[11px] font-semibold border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0">
          {submitting ? <Loader2 size={12} className="animate-spin" /> : 'Add'}
        </button>
        <button type="button" onClick={reset}
          className="size-[26px] rounded-md flex items-center justify-center text-slate hover:text-charcoal bg-transparent border-none cursor-pointer shrink-0">
          <X size={12} />
        </button>
      </div>
      {error && <p className="text-[11px] text-error">{error}</p>}
    </div>
  );
}

// ── FileDropSelect ────────────────────────────────────────────────────────────
// Same visual language as FileUpload's dashed drop-zone, but hands back the raw
// `File` instead of uploading it immediately — for forms whose backend needs
// the original file (e.g. server-side dimension validation on the raw buffer),
// not a pre-uploaded URL.

interface FileDropSelectProps {
  value:      File | null;
  onChange:   (file: File | null) => void;
  accept?:    string;
  label?:     string;
  className?: string;
}

export function FileDropSelect({
  value, onChange, accept = 'image/png,image/jpeg,image/webp', label = 'Click to upload image', className,
}: FileDropSelectProps) {
  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (file) onChange(file);
  };

  return (
    <div className={className}>
      {value ? (
        <div className="flex items-center gap-3 px-4 py-3 bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg">
          {value.type.startsWith('video/') ? (
            <video src={URL.createObjectURL(value)} muted className="w-10 h-10 rounded-md object-cover shrink-0 border border-bone" />
          ) : !value.type.startsWith('image/') ? (
            // A PDF or other document has no thumbnail: show a file icon instead of a broken image.
            <span className="w-10 h-10 rounded-md shrink-0 border border-bone bg-white flex items-center justify-center"><FileIcon size={18} className="text-success" /></span>
          ) : (
            <img loading="lazy" decoding="async" src={URL.createObjectURL(value)} alt="" className="w-10 h-10 rounded-md object-cover shrink-0 border border-bone" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-charcoal truncate">{value.name}</p>
            <p className="text-[11px] text-slate mt-[1px]">{formatSize(value.size)}</p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Remove ${value.name}`}
            className="w-6 h-6 rounded-full bg-white border border-bone flex items-center justify-center text-slate hover:text-error hover:border-error transition-colors shrink-0"
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        <label className={clsx(
          'flex flex-col items-center justify-center gap-2 w-full py-6 rounded-lg border-2 border-dashed border-bone cursor-pointer',
          'hover:border-brand-orange hover:bg-brand-pale-orange transition-colors',
        )}>
          <Upload size={20} className="text-slate" />
          <span className="text-[13px] text-slate">{label}</span>
          <input type="file" accept={accept} className="hidden" onChange={handleFile} />
        </label>
      )}
    </div>
  );
}

// ── FileUpload ────────────────────────────────────────────────────────────────

interface FileUploadProps {
  value:      PrivateUploadData | null;
  onChange:   (data: PrivateUploadData | null) => void;
  accept?:    string;
  label?:     string;
  className?: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024)    return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function FileUpload({
  value, onChange, accept, label = 'Click to upload file', className,
}: FileUploadProps) {
  const { upload, uploading, error } = useUpload('private');

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    upload(file)
      .then(data => onChange(data))
      .catch(() => {});
  };

  return (
    <div className={className}>
      {value ? (
        <div className="flex items-center gap-3 px-4 py-3 bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg">
          <FileIcon size={18} className="text-success shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-charcoal truncate">{value.fileName}</p>
            <p className="text-[11px] text-slate mt-[1px]">{formatSize(value.fileSize)} · {value.mimeType}</p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="w-6 h-6 rounded-full bg-white border border-bone flex items-center justify-center text-slate hover:text-error hover:border-error transition-colors shrink-0"
          >
            <X size={12} />
          </button>
        </div>
      ) : (
        <label className={clsx(
          'flex flex-col items-center justify-center gap-2 w-full py-8 rounded-lg border-2 border-dashed border-bone',
          'hover:border-brand-orange hover:bg-brand-pale-orange transition-colors',
          uploading ? 'cursor-wait opacity-60' : 'cursor-pointer',
        )}>
          {uploading
            ? <Loader2 size={24} className="text-brand-orange animate-spin" />
            : <Upload size={24} className="text-slate" />}
          <span className="text-[13px] text-slate">{uploading ? 'Uploading…' : label}</span>
          <input type="file" accept={accept} className="hidden" onChange={handleFile} disabled={uploading} />
        </label>
      )}
      {error && <p className="text-[11px] text-error mt-1">{error}</p>}
    </div>
  );
}
