import { useState } from 'react';
import { apiStreamUrl, type LibraryFile } from '@/api/services/digitalLibrary';
import { errorMessage } from '@/api/errorMessage';

const isVideo = (mime: string | null | undefined) => /^video\//i.test(mime ?? '');

/**
 * Play video / audio files of a bought product right in the library (no download needed). Headless-ish: inherits the page colours.
 * The address comes from the server per click and is re-checked on every request there, so a copied link dies with the buyer's access.
 */
export function LibraryPlayer({ storeId, productId, files, recoveryToken }: { storeId: string; productId: string; files: LibraryFile[]; recoveryToken?: string }) {
  const playable = files.filter((f) => f.canStream);
  const [open, setOpen] = useState<number | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!playable.length) return null;

  async function toggle(f: LibraryFile) {
    if (open === f.fileIndex) { setOpen(null); setSrc(null); return; }
    setBusy(true); setError(null);
    try {
      const res = await apiStreamUrl(storeId, productId, f.fileIndex, recoveryToken);
      setSrc(res.url); setOpen(f.fileIndex);
    } catch (e) { setError(errorMessage(e, 'Could not start playback')); } finally { setBusy(false); }
  }

  return (
    <div className="mt-2 flex flex-col gap-3" aria-label="Play">
      {playable.map((f) => (
        <div key={f.fileIndex} className="flex flex-col gap-2 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="min-w-0 flex-1 truncate"><bdi>{f.label || f.name}</bdi></span>
            <button type="button" disabled={busy} onClick={() => void toggle(f)} aria-expanded={open === f.fileIndex}
              className="rounded-lg border px-3 py-1.5 disabled:opacity-50" style={{ borderColor: 'color-mix(in srgb, currentColor 40%, transparent)', color: 'inherit', background: 'transparent' }}>
              {open === f.fileIndex ? 'Close' : 'Play'}
            </button>
          </div>
          {open === f.fileIndex && src && (isVideo(f.mimeType)
            ? <video key={src} src={src} controls controlsList="nodownload" disablePictureInPicture playsInline preload="metadata" className="w-full max-h-[70vh] rounded-lg bg-black" onContextMenu={(e) => e.preventDefault()} />
            : <audio key={src} src={src} controls controlsList="nodownload" preload="metadata" className="w-full" />)}
        </div>
      ))}
      {error && <p role="alert" className="m-0 text-xs text-red-600">{error}</p>}
    </div>
  );
}
