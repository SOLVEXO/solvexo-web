import { useId, useRef, useState, type ChangeEvent } from 'react';
import { Loader2, Play, Upload, X } from 'lucide-react';
import { useUpload } from '@/hooks/upload/useUpload';
import { parseProductVideo, splitVideoTrim, withVideoTrim, type ProductVideoKind } from '@/utils/productVideo';

const MAX_VIDEO_MB = 100;
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'];

export interface ProductVideoValue { videoUrl: string; videoFirst: boolean; moreVideos?: string[] }

const MAX_MORE = 5;

/** Optional product video, shown with the photos: upload a file or paste any https link. The seller decides whether it comes first (cover) in the gallery. */
export function ProductVideoField({ value, onChange, bare = false, title = 'Video', hint }: {
  value: ProductVideoValue;
  onChange: (v: ProductVideoValue) => void;
  /** Inside a variant: no top border and no "make the video the cover" option (the video simply shows when that variant is chosen). */
  bare?: boolean;
  title?: string;
  hint?: string;
}) {
  const { upload, uploading, error: uploadError, clearError } = useUpload('public');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const linkId = useId();
  const parsed = parseProductVideo(value.videoUrl);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage(''); clearError();
    if (!VIDEO_TYPES.includes(file.type)) { setMessage('Please choose an MP4, WebM or MOV video.'); return; }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) { setMessage(`The video is larger than ${MAX_VIDEO_MB} MB. Compress it, or paste a link to it instead.`); return; }
    upload(file).then(data => onChange({ ...value, videoUrl: data.url })).catch(() => {});
  };

  const addLink = () => {
    setMessage('');
    const text = link.trim();
    if (!text) return;
    if (!parseProductVideo(text)) { setMessage('The link must start with https:// — paste the full address of the video.'); return; }
    onChange({ ...value, videoUrl: text });
    setLink('');
  };

  const kindLabel = parsed?.kind === 'youtube' ? 'YouTube video' : parsed?.kind === 'vimeo' ? 'Vimeo video' : parsed?.kind === 'file' ? 'Video file' : 'Video link';

  return (
    <div className={bare ? '' : 'mt-5 pt-4 border-t border-bone'}>
      <p className="text-[13px] font-semibold text-charcoal">{title} <span className="font-normal text-slate">(optional)</span></p>
      <p className="text-[12px] text-slate mb-3">
        {hint ?? `Upload a video (MP4, WebM or MOV, up to ${MAX_VIDEO_MB} MB) or paste any https link. It is shown in the product gallery next to the photos.`}
      </p>

      {parsed ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className={`relative w-[88px] h-[88px] rounded-lg overflow-hidden border bg-black shrink-0 ${value.videoFirst ? 'border-brand-orange' : 'border-bone'}`}>
              {parsed.poster && <img src={parsed.poster} alt="" className="w-full h-full object-cover" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />}
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="size-8 rounded-full bg-black/60 text-white flex items-center justify-center"><Play size={14} fill="currentColor" /></span>
              </span>
              {value.videoFirst && <span className="absolute bottom-0 inset-x-0 bg-brand-orange text-white text-[10px] font-semibold text-center py-[2px]">Cover</span>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-charcoal">{kindLabel}</p>
              <p className="text-[11.5px] text-slate truncate">{value.videoUrl}</p>
            </div>
            <button
              type="button"
              onClick={() => { const more = value.moreVideos ?? []; onChange({ videoUrl: more[0] ?? '', videoFirst: false, moreVideos: more.slice(1) }); }}
              className="shrink-0 flex items-center gap-1 px-3 py-[7px] rounded-[9px] text-[12px] font-semibold border border-bone bg-white text-charcoal cursor-pointer"
            >
              <X size={12} /> Remove
            </button>
          </div>
          <VideoTrimInputs url={value.videoUrl} kind={parsed.kind} onChange={u => onChange({ ...value, videoUrl: u })} />
          {!bare && (
            <label className="flex items-center gap-2 text-[13px] text-charcoal cursor-pointer">
              <input type="checkbox" checked={value.videoFirst} onChange={e => onChange({ ...value, videoFirst: e.target.checked })} />
              Make the video the cover — it opens first in the gallery
            </label>
          )}
          {!bare && value.videoFirst && <p className="text-[11.5px] text-slate -mt-1">Shop pages and search results still use your first photo as the thumbnail.</p>}
          {!bare && <MoreVideos value={value} onChange={onChange} />}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <input ref={fileRef} type="file" accept={VIDEO_TYPES.join(',')} onChange={handleFile} className="hidden" aria-label="Upload product video" />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-2 px-4 py-[9px] rounded-[10px] text-[12.5px] font-semibold border border-bone bg-white text-charcoal disabled:opacity-60 cursor-pointer"
            >
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? 'Uploading video…' : 'Upload video'}
            </button>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor={linkId} className="block text-[12px] font-medium text-graphite mb-1">Or paste a video link</label>
              <input
                id={linkId}
                value={link}
                onChange={e => setLink(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }}
                placeholder="https://…"
                className="w-full px-3 py-[9px] rounded-[10px] border border-bone bg-white text-[13px] text-charcoal outline-none focus:border-brand-orange"
              />
            </div>
            <button type="button" onClick={addLink} className="shrink-0 px-4 py-[9px] rounded-[10px] text-[12.5px] font-semibold border border-bone bg-white text-charcoal cursor-pointer">Add</button>
          </div>
        </div>
      )}

      {(message || uploadError) && <p role="alert" className="mt-2 text-[12px] text-error">{message || uploadError}</p>}
    </div>
  );
}

/** "Play only this part": start second, stop second, progress bar. Saved inside the video link itself (see `withVideoTrim`). */
function VideoTrimInputs({ url, kind, onChange, compact = false }: { url: string; kind: ProductVideoKind; onChange: (url: string) => void; compact?: boolean }) {
  const { trim } = splitVideoTrim(url);
  const id = useId();
  if (kind === 'link') return null; // a page that opens in a new tab has no player to trim
  const set = (patch: Partial<typeof trim>) => onChange(withVideoTrim(url, { ...trim, ...patch }));
  const num = (v: string) => (v.trim() === '' ? 0 : Math.max(0, Math.min(86400, Math.floor(Number(v)) || 0)));
  const box = 'w-[88px] rounded-[8px] border border-bone bg-white px-2 py-[5px] text-[12.5px] text-charcoal outline-none focus:border-brand-orange';
  const hasHash = /#/.test(splitVideoTrim(url).url);
  return (
    <div className={compact ? 'mt-1' : ''}>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor={`${id}-s`} className="mb-1 block text-[11.5px] font-medium text-graphite">Start at (seconds)</label>
          <input id={`${id}-s`} type="number" min={0} max={86400} value={trim.start || ''} placeholder="0" disabled={hasHash} onChange={e => set({ start: num(e.target.value) })} className={box} />
        </div>
        <div>
          <label htmlFor={`${id}-e`} className="mb-1 block text-[11.5px] font-medium text-graphite">Stop at (seconds)</label>
          <input id={`${id}-e`} type="number" min={0} max={86400} value={trim.end || ''} placeholder="End" disabled={hasHash} onChange={e => set({ end: num(e.target.value) })} className={box} />
        </div>
        <label className="flex items-center gap-2 pb-[6px] text-[12.5px] text-charcoal">
          <input type="checkbox" checked={trim.progress} disabled={hasHash || kind !== 'file'} onChange={e => set({ progress: e.target.checked })} />
          Show a progress bar
        </label>
      </div>
      <p className="m-0 mt-1 text-[11.5px] text-slate">
        {hasHash ? 'This link already has a # part, so a start / stop time cannot be added to it.' : 'Empty = the whole video (90 = 1:30). The progress bar works for uploaded files and .mp4 links; YouTube and Vimeo show their own bar. Vimeo supports the start time only.'}
      </p>
    </div>
  );
}

/** Extra product videos after the first one: they sit in the gallery after the photos, in this order. */
function MoreVideos({ value, onChange }: { value: ProductVideoValue; onChange: (v: ProductVideoValue) => void }) {
  const more = value.moreVideos ?? [];
  const { upload, uploading, error: uploadError, clearError } = useUpload('public');
  const [link, setLink] = useState('');
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const setMore = (next: string[]) => onChange({ ...value, moreVideos: next });
  const add = (url: string) => { if (url === value.videoUrl || more.includes(url)) { setMessage('This video is already added.'); return; } setMore([...more, url]); };
  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage(''); clearError();
    if (!VIDEO_TYPES.includes(file.type)) { setMessage('Please choose an MP4, WebM or MOV video.'); return; }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) { setMessage(`The video is larger than ${MAX_VIDEO_MB} MB. Compress it, or paste a link to it instead.`); return; }
    upload(file).then(data => add(data.url)).catch(() => {});
  };
  const addLink = () => {
    setMessage('');
    const text = link.trim();
    if (!text) return;
    if (!parseProductVideo(text)) { setMessage('The link must start with https:// — paste the full address of the video.'); return; }
    add(text);
    setLink('');
  };
  const move = (i: number, dir: -1 | 1) => {
    const k = i + dir;
    if (k < 0 || k >= more.length) return;
    const next = [...more];
    [next[i], next[k]] = [next[k], next[i]];
    setMore(next);
  };
  return (
    <div className="mt-1 pt-3 border-t border-bone">
      <p className="text-[13px] font-semibold text-charcoal">More videos <span className="font-normal text-slate">({more.length}/{MAX_MORE})</span></p>
      <p className="text-[12px] text-slate mb-2">Extra videos appear in the gallery after the photos, in this order.</p>
      {more.length > 0 && (
        <ul className="m-0 mb-3 flex list-none flex-col gap-2 p-0">
          {more.map((u, i) => {
            const p = parseProductVideo(u);
            return (
              <li key={u} className="flex items-center gap-3">
                <div className="relative size-[56px] shrink-0 overflow-hidden rounded-lg border border-bone bg-black">
                  {p?.poster && <img src={p.poster} alt="" className="size-full object-cover" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />}
                  <span className="absolute inset-0 flex items-center justify-center"><span className="flex size-6 items-center justify-center rounded-full bg-black/60 text-white"><Play size={11} fill="currentColor" /></span></span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-[12px] text-slate">{splitVideoTrim(u).url}</p>
                  <VideoTrimInputs url={u} kind={p?.kind ?? 'link'} compact onChange={nu => setMore(more.map((x, j) => (j === i ? nu : x)))} />
                </div>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="cursor-pointer rounded-md border border-bone bg-white px-2 py-1 text-[12px] disabled:opacity-40">↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === more.length - 1} aria-label="Move down" className="cursor-pointer rounded-md border border-bone bg-white px-2 py-1 text-[12px] disabled:opacity-40">↓</button>
                <button type="button" onClick={() => setMore(more.filter((_, j) => j !== i))} className="flex cursor-pointer items-center gap-1 rounded-[9px] border border-bone bg-white px-3 py-[6px] text-[12px] font-semibold text-charcoal"><X size={12} /> Remove</button>
              </li>
            );
          })}
        </ul>
      )}
      {more.length < MAX_MORE && (
        <div className="flex flex-wrap items-end gap-2">
          <input ref={fileRef} type="file" accept={VIDEO_TYPES.join(',')} onChange={handleFile} className="hidden" aria-label="Upload another product video" />
          <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()}
            className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-bone bg-white px-4 py-[9px] text-[12.5px] font-semibold text-charcoal disabled:opacity-60">
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? 'Uploading video…' : 'Upload another video'}
          </button>
          <input value={link} onChange={e => setLink(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }}
            placeholder="Or paste a video link (https://…)" aria-label="Another video link"
            className="min-w-[200px] flex-1 rounded-[10px] border border-bone bg-white px-3 py-[9px] text-[13px] text-charcoal outline-none focus:border-brand-orange" />
          <button type="button" onClick={addLink} className="shrink-0 cursor-pointer rounded-[10px] border border-bone bg-white px-4 py-[9px] text-[12.5px] font-semibold text-charcoal">Add</button>
        </div>
      )}
      {(message || uploadError) && <p role="alert" className="mt-2 text-[12px] text-error">{message || uploadError}</p>}
    </div>
  );
}
