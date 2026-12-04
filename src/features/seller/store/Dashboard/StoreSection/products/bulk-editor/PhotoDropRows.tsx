import { useRef, useState, type DragEvent } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { checkPhotos, PHOTO_ACCEPT, uploadPhotoFiles } from '../productImageUpload';
import { emptyRow, type EditorColumn, type EditorRow } from './types';
import { titleFromFileName } from './bulkListUtils';

const MAX_DROP = 500;

/**
 * Drop many photos at once: each photo is uploaded to the Files Library (same path as the product form)
 * and becomes ONE product row with that photo and a title taken from the file name. The seller then only
 * fills price, category and the rest in the grid.
 */
export function PhotoDropRows({
  storeId, columns, onRows,
}: {
  storeId: string;
  columns: EditorColumn[];
  /** Called once with the new rows when the whole batch has finished. */
  onRows: (rows: EditorRow[]) => void;
}) {
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const run = async (picked: File[]) => {
    if (progress) return;
    const { files, notes: skipped } = checkPhotos(picked, MAX_DROP);
    setNotes(skipped);
    if (files.length === 0) return;
    const urls: (string | null)[] = new Array(files.length).fill(null);
    let done = 0;
    let failed = 0;
    let firstError = '';
    setProgress({ done: 0, total: files.length });
    await uploadPhotoFiles(storeId, files, (i, url, error) => {
      done++;
      if (url) urls[i] = url; else { failed++; if (!firstError) firstError = error; }
      setProgress({ done, total: files.length });
    });
    const rows = files.flatMap((f, i) => {
      const url = urls[i];
      if (!url) return [];
      const r = emptyRow(columns);
      r.cells['Title'] = titleFromFileName(f.name);
      r.cells['Image Src'] = url;
      return [r];
    });
    if (rows.length) onRows(rows);
    setProgress(null);
    if (failed) setNotes(n => [...n, `${failed} ${failed === 1 ? 'photo' : 'photos'} could not be uploaded${firstError ? `: ${firstError}` : '. Please try again.'}`]);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void run(Array.from(e.dataTransfer.files ?? []));
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={e => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex flex-wrap items-center gap-3 rounded-[10px] border-2 border-dashed px-4 py-3 transition-colors ${over ? 'border-brand-orange bg-brand-pale-orange' : 'border-bone bg-white'}`}
      >
        <ImagePlus size={20} className="shrink-0 text-brand-orange" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-charcoal">Drop product photos here</p>
          <p className="text-[11.5px] text-slate">Each photo becomes a product row (up to {MAX_DROP} at once). The file name becomes the title — you then fill price, category and the rest.</p>
        </div>
        <button type="button" disabled={!!progress} onClick={() => input.current?.click()}
          className="rounded-lg border border-bone bg-white px-3 py-2 text-[12.5px] font-semibold text-charcoal cursor-pointer hover:border-brand-orange disabled:opacity-60 disabled:cursor-not-allowed">
          Choose photos
        </button>
        <input ref={input} type="file" accept={PHOTO_ACCEPT} multiple className="hidden"
          onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ''; void run(files); }} />
      </div>
      {progress && (
        <p role="status" className="flex items-center gap-1.5 text-[12px] text-slate">
          <Loader2 size={13} className="animate-spin text-brand-orange" /> Uploading {progress.done} of {progress.total} photos…
        </p>
      )}
      {notes.length > 0 && <p role="status" className="rounded-lg bg-[#fef2f2] px-3 py-2 text-[12px] text-red-600">{notes.join(' ')}</p>}
    </div>
  );
}
