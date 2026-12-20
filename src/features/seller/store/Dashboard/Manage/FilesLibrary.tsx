import { useState, useCallback, useEffect, useRef } from 'react';
import { Image as ImageIcon, Upload, Search, Trash2, Loader2, AlertTriangle, Video, FileText as FileIcon, Copy, Check } from 'lucide-react';
import { useStoreWorkspace, StorePageHeader } from '@/components/layouts/StoreLayout';
import { SkeletonBox, EmptyState, Modal, PasteImageUrl } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';
import { useToast } from '@/contexts/ToastContext';
import { ConfirmDialog } from '@/features/seller/store/Dashboard/OnlineStore/builder/ConfirmDialog';
import {
  apiBrowseMediaLibrary, apiUploadMediaAsset, apiUploadMediaAssetFromUrl, apiUpdateMediaAsset, apiDeleteMediaAsset, apiGetMediaAssetUsage,
  type MediaAsset, type MediaAssetUsage,
} from '@/api/services/mediaLibrary';

function formatSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function AssetDetailModal({ asset, storeId, onClose, onSaved, onDeleted }: {
  asset: MediaAsset; storeId: string; onClose: () => void; onSaved: (a: MediaAsset) => void; onDeleted: (id: string) => void;
}) {
  const toast = useToast();
  const [altText, setAltText] = useState(asset.altText);
  const [tagsInput, setTagsInput] = useState(asset.tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [checkingUsage, setCheckingUsage] = useState(false);
  const [usage, setUsage] = useState<MediaAssetUsage[] | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy the link — copy it from the address bar instead.');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
      const res = await apiUpdateMediaAsset(storeId, asset._id, { altText, tags });
      onSaved(res.data);
      toast.success('File details updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update file.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    setCheckingUsage(true);
    try {
      const res = await apiGetMediaAssetUsage(storeId, asset._id);
      setUsage(res.data);
    } catch {
      // Never fall through to the plain "safe to delete" prompt when the check itself failed.
      setUsage([{ type: 'unknown', label: "Couldn't check where this file is used — it may still be in use." }]);
    } finally {
      setCheckingUsage(false);
      setConfirmingDelete(true);
    }
  };

  const handleConfirmDelete = async (force: boolean) => {
    setDeleting(true);
    try {
      await apiDeleteMediaAsset(storeId, asset._id, force);
      onDeleted(asset._id);
      toast.success('File deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete file.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal title={asset.filename || 'File details'} width={520} onClose={onClose} mobileSheet>
      <div className="flex flex-col gap-4">
        <div className="rounded-lg overflow-hidden border border-bone bg-cream max-h-[280px] flex items-center justify-center">
          {asset.resourceType === 'video'
            ? <video src={asset.url} controls className="max-h-[280px] max-w-full" />
            : asset.resourceType === 'image'
            ? <img src={asset.url} alt={asset.altText} className="max-h-[280px] max-w-full object-contain" />
            : <div className="flex flex-col items-center gap-2 py-14"><FileIcon size={36} className="text-slate" /><span className="text-[11.5px] text-slate">No preview available</span></div>}
        </div>
        <p className="text-[11px] text-slate">
          {asset.width && asset.height ? `${asset.width}×${asset.height} · ` : ''}{formatSize(asset.sizeBytes)}{asset.mimeType ? ` · ${asset.mimeType}` : ''}
        </p>

        <button type="button" onClick={handleCopyUrl}
          className="flex items-center gap-1.5 self-start px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-charcoal bg-cream border border-bone cursor-pointer hover:bg-bone/60 transition-colors">
          {copied ? <><Check size={13} className="text-success" /> Copied</> : <><Copy size={13} /> Copy URL</>}
        </button>

        <div>
          <label className="text-[12px] font-medium text-charcoal block mb-1.5">Alt text</label>
          <input value={altText} onChange={e => setAltText(e.target.value)} placeholder="Describe this image for accessibility and SEO"
            className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white" />
        </div>
        <div>
          <label className="text-[12px] font-medium text-charcoal block mb-1.5">Tags (comma-separated)</label>
          <input value={tagsInput} onChange={e => setTagsInput(e.target.value)}
            className="w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white" />
        </div>

        {confirmingDelete && (
          <div className="rounded-lg border border-error-border bg-error-bg p-3 flex flex-col gap-2">
            {usage && usage.length > 0 ? (
              <>
                <p className="text-[12.5px] font-semibold text-error flex items-center gap-1.5"><AlertTriangle size={13} /> This file is still in use:</p>
                <ul className="text-[12px] text-error list-disc pl-4">
                  {usage.map((u, i) => <li key={i}>{u.label}</li>)}
                </ul>
                <div className="flex gap-2 mt-1">
                  <Button variant="danger" size="sm" loading={deleting} onClick={() => handleConfirmDelete(true)}>Delete anyway</Button>
                  <Button variant="outline" size="sm" onClick={() => setConfirmingDelete(false)}>Cancel</Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[12.5px] text-error">Delete this file permanently? This cannot be undone.</p>
                <div className="flex gap-2">
                  <Button variant="danger" size="sm" loading={deleting} onClick={() => handleConfirmDelete(false)}>Delete</Button>
                  <Button variant="outline" size="sm" onClick={() => setConfirmingDelete(false)}>Cancel</Button>
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-bone">
          <button type="button" onClick={handleDeleteClick} disabled={checkingUsage || confirmingDelete}
            className="text-[12.5px] font-semibold text-error bg-transparent border-none cursor-pointer flex items-center gap-1.5">
            {checkingUsage ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Delete
          </button>
          <Button size="sm" loading={saving} onClick={handleSave}>Save</Button>
        </div>
      </div>
    </Modal>
  );
}

// The seller-facing Files Library — real cross-content asset browsing,
// search, alt text/tag management, and safe deletion (checked live against
// Product/Category/Collection/Store/Banner/Page/Theme references before
// removing anything). Populated automatically by every `ImageUpload` call
// site that was given this store's `storeId`, plus direct uploads here.

/** Real frame of a Cloudinary video (first second) as a still; falls back to the icon when the URL is not a Cloudinary one or fails to load. */
function VideoThumb({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  const still = url.includes('/video/upload/') ? url.replace('/video/upload/', '/video/upload/so_0,w_480,c_fill,q_auto/').replace(/\.[a-z0-9]+(\?.*)?$/i, '.jpg') : null;
  if (!still || failed) return <div className="w-full h-full flex items-center justify-center"><Video size={24} className="text-slate" /></div>;
  return (
    <div className="relative w-full h-full">
      <img src={still} alt="" className="w-full h-full object-cover" loading="lazy" onError={() => setFailed(true)} />
      <span className="absolute inset-0 grid place-items-center"><span className="grid size-9 place-items-center rounded-full bg-black/55 text-white"><Video size={16} /></span></span>
    </div>
  );
}

export default function FilesLibrary() {
  const { storeId } = useStoreWorkspace();
  const toast = useToast();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [total, setTotal] = useState(0);
  // Bulk select + delete (Shopify Files). Files still used somewhere are kept.
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const togglePick = (id: string) => setPicked(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const bulkDelete = async () => {
    setBulkBusy(true);
    const ids = [...picked];
    const done: string[] = [];
    let kept = 0;
    for (const id of ids) {
      try { await apiDeleteMediaAsset(storeId, id, false); done.push(id); } catch { kept += 1; }
    }
    setItems(prev => prev.filter(i => !done.includes(i._id)));
    setTotal(t => Math.max(0, t - done.length));
    setPicked(new Set());
    setConfirmBulk(false);
    setBulkBusy(false);
    if (done.length) toast.success(`${done.length} file${done.length === 1 ? '' : 's'} deleted.`);
    if (kept) toast.error(`${kept} file${kept === 1 ? ' is' : 's are'} still used on your store and ${kept === 1 ? 'was' : 'were'} kept. Open a file to see where it is used.`);
  };
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'image' | 'video' | 'raw' | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError('');
    setPage(1);
    apiBrowseMediaLibrary(storeId, { search: search || undefined, type: typeFilter, limit: 100, page: 1 })
      .then(res => { setItems(res.data.items); setTotal(res.data.total); })
      .catch(err => setLoadError(err instanceof Error ? err.message : 'Could not load your files.'))
      .finally(() => setLoading(false));
  }, [storeId, search, typeFilter]);

  /** The library holds more files than one page — fetch the next page and append it. */
  const loadMore = () => {
    setLoadingMore(true);
    apiBrowseMediaLibrary(storeId, { search: search || undefined, type: typeFilter, limit: 100, page: page + 1 })
      .then(res => { setItems(prev => [...prev, ...res.data.items.filter(n => !prev.some(p => p._id === n._id))]); setTotal(res.data.total); setPage(page + 1); })
      .catch(err => setLoadError(err instanceof Error ? err.message : 'Could not load more files.'))
      .finally(() => setLoadingMore(false));
  };

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const handleUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    Promise.allSettled(Array.from(files).map(f => apiUploadMediaAsset(storeId, f)))
      .then(results => {
        const failed = results.filter(r => r.status === 'rejected').length;
        if (failed > 0) toast.error(`${failed} file${failed > 1 ? 's' : ''} failed to upload.`);
        else toast.success('Files uploaded.');
        load();
      })
      .finally(() => setUploading(false));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleUpload(e.dataTransfer.files);
  };

  return (
    <>
      <StorePageHeader
        title="Files"
        subtitle={`${total} file${total !== 1 ? 's' : ''} — reusable across your Theme, products, pages, and banners.`}
        actions={
          <div className="flex items-center gap-3">
            <Button icon={uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? 'Uploading…' : 'Upload files'}
            </Button>
            <PasteImageUrl placeholder="Paste image or video URL" upload={url => apiUploadMediaAssetFromUrl(storeId, url).then(res => res.data)} onUploaded={load} />
          </div>
        }
      />
      <input ref={fileRef} type="file" multiple accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" className="hidden" onChange={e => { handleUpload(e.target.files); e.target.value = ''; }} />

      <div
        className="px-4 lg:px-7 pt-5 pb-8 relative"
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {dragOver && (
          <div className="absolute inset-4 lg:inset-7 z-10 rounded-2xl border-2 border-dashed border-brand-orange bg-brand-pale-orange/70 flex items-center justify-center pointer-events-none">
            <p className="text-[14px] font-bold text-brand-deep-orange flex items-center gap-2"><Upload size={16} /> Drop files to upload</p>
          </div>
        )}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-[320px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search files…"
              className="w-full pl-9 pr-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white" />
          </div>
          <div className="flex gap-1">
            {(['all', 'image', 'video', 'raw'] as const).map(t => (
              <button key={t} type="button" onClick={() => setTypeFilter(t === 'all' ? undefined : t)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold border cursor-pointer ${((t === 'all' && !typeFilter) || t === typeFilter) ? 'border-brand-orange bg-brand-pale-orange text-brand-deep-orange' : 'border-bone bg-white text-slate'}`}>
                {t === 'all' ? 'All' : t === 'image' ? 'Images' : t === 'video' ? 'Videos' : 'Files'}
              </button>
            ))}
          </div>
        </div>

        {picked.size > 0 && (
          <div className="flex items-center gap-3 mb-3 px-3 py-2 rounded-lg border border-bone bg-white" role="status">
            <span className="text-[12.5px] font-semibold text-charcoal">{picked.size} selected</span>
            <button type="button" onClick={() => setPicked(new Set(items.map(i => i._id)))} className="text-[12px] font-semibold text-charcoal bg-transparent border-none cursor-pointer p-0 hover:underline">Select all shown</button>
            <button type="button" onClick={() => setPicked(new Set())} className="text-[12px] font-semibold text-slate bg-transparent border-none cursor-pointer p-0 hover:underline">Clear</button>
            <button type="button" onClick={() => setConfirmBulk(true)} className="ml-auto text-[12px] font-semibold px-3 py-1.5 rounded-lg border border-error/40 text-error bg-white cursor-pointer">Delete</button>
          </div>
        )}
        {confirmBulk && (
          <ConfirmDialog title={`Delete ${picked.size} file${picked.size === 1 ? '' : 's'}?`} message="Files that are still used on your store (theme, products, pages) are kept. This cannot be undone." loading={bulkBusy}
            onCancel={() => setConfirmBulk(false)} onConfirm={() => { void bulkDelete(); }} />
        )}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, i) => <SkeletonBox key={i} height={120} rounded="10px" />)}
          </div>
        ) : loadError && items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <p className="text-[13px] text-slate">{loadError}</p>
            <button type="button" onClick={load} className="px-4 py-2 rounded-lg text-[13px] font-semibold border border-bone bg-white cursor-pointer">Try again</button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ImageIcon size={28} className="text-brand-orange opacity-55" />}
            title={search ? 'No matches' : 'No files yet'}
            description={search ? 'Try a different search term.' : 'Drag and drop, or upload images, videos, and documents here to reuse them across your Theme, products, and pages.'}
            action={search ? undefined : { label: 'Upload files', onClick: () => fileRef.current?.click(), icon: <Upload size={14} /> }}
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {items.map(item => (
              <div key={item._id} className="relative">
              <input type="checkbox" checked={picked.has(item._id)} onChange={() => togglePick(item._id)} aria-label={`Select ${item.filename || 'file'}`}
                className="absolute top-2 left-2 z-[1] w-4 h-4 cursor-pointer" />
              <button type="button" onClick={() => setSelected(item)}
                className={`group relative w-full aspect-square rounded-lg overflow-hidden border ${picked.has(item._id) ? 'border-brand-orange ring-2 ring-brand-orange/30' : 'border-bone'} hover:border-brand-orange transition-colors bg-cream text-left`}>
                {item.resourceType === 'video' ? (
                  <VideoThumb url={item.url} />
                ) : item.resourceType === 'image' ? (
                  <img src={item.url} alt={item.altText} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"><FileIcon size={24} className="text-slate" /></div>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] px-2 py-1 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                  {item.filename || 'Untitled'}
                </span>
              </button>
              </div>
            ))}
          </div>
        )}
        {!loading && items.length > 0 && items.length < total && (
          <div className="flex justify-center pt-2">
            <button type="button" onClick={loadMore} disabled={loadingMore} className="px-5 py-2 rounded-lg text-[13px] font-semibold border border-bone bg-white cursor-pointer disabled:opacity-60">
              {loadingMore ? 'Loading…' : `Load more (${items.length} of ${total})`}
            </button>
          </div>
        )}
        {loadError && items.length > 0 && <p className="text-[12px] text-error text-center">{loadError}</p>}
      </div>

      {selected && (
        <AssetDetailModal
          asset={selected}
          storeId={storeId}
          onClose={() => setSelected(null)}
          onSaved={a => { setItems(prev => prev.map(i => i._id === a._id ? a : i)); setSelected(null); }}
          onDeleted={id => { setItems(prev => prev.filter(i => i._id !== id)); setTotal(t => Math.max(0, t - 1)); setSelected(null); }}
        />
      )}
    </>
  );
}
