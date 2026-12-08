import { useRef, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiPublicIntakeUpload, parseIntakeAnswer, type IntakeFileRef } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const MAX = 3;

/** The answer to a "file" question: pick photos / a PDF (up to 3, 5 MB each). Uploads at once; the booking only keeps what this store's upload returned. */
export function IntakeFileField({ storeId, value, onChange }: { storeId: string; value: string; onChange: (v: string) => void }) {
  const files: IntakeFileRef[] = parseIntakeAnswer(value) ?? [];
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = (list: IntakeFileRef[]) => onChange(list.length ? JSON.stringify(list) : '');

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { setErr(ts('bkx.file_big', 'The file is larger than 5 MB.')); return; }
    setBusy(true); setErr('');
    try {
      const up = await apiPublicIntakeUpload(storeId, f);
      save([...files, { id: up.id, name: up.name, t: up.t }]);
    } catch (x) { setErr(errorMessage(x, ts('bkx.file_err', 'Could not upload the file.'))); } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      {files.map((f, i) => (
        <div key={f.id} className="flex items-center gap-2 rounded-lg border px-3 py-2" style={border}>
          <span className="min-w-0 flex-1 truncate"><bdi>{f.name}</bdi></span>
          <button type="button" className="bg-transparent text-xs underline" style={{ border: 0, color: 'inherit', cursor: 'pointer' }} onClick={() => save(files.filter((_, j) => j !== i))}>{ts('bkx.file_remove', 'Remove')}</button>
        </div>
      ))}
      {files.length < MAX && (
        <div>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => void pick(e)} aria-label={ts('bkx.file_attach', 'Attach a photo or PDF')} />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="rounded-lg border px-3 py-2 disabled:opacity-50" style={{ ...border, background: 'transparent', color: 'inherit', cursor: 'pointer' }}>
            {busy ? ts('bkx.file_uploading', 'Uploading…') : ts('bkx.file_attach', 'Attach a photo or PDF')}
          </button>
          <span className="ms-2 text-xs opacity-70">{ts('bkx.file_hint', 'JPG, PNG, WebP or PDF, up to 5 MB.')}</span>
        </div>
      )}
      {err && <p role="alert" className="m-0 text-xs">{err}</p>}
    </div>
  );
}
