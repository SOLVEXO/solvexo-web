import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { Select } from '@/components/comman/ui';
import { apiDeleteStoreFont, apiListStoreFonts, apiUploadStoreFont, type StoreFont } from '@/api/services/storeFonts';
import { setCustomFonts } from '@/utils/customFonts';

const MAX_BYTES = 2 * 1024 * 1024;
const WEIGHTS = [
  { v: 300, l: 'Light 300' }, { v: 400, l: 'Regular 400' }, { v: 500, l: 'Medium 500' },
  { v: 600, l: 'Semibold 600' }, { v: 700, l: 'Bold 700' }, { v: 800, l: 'Extra bold 800' },
];
const FAMILY_OK = /^[A-Za-z0-9][A-Za-z0-9 -]{1,59}$/;

/**
 * The store's own font files. After uploading, the font appears under "Your fonts" in every font picker. Each file is one
 * weight and style of one family (upload Regular and Bold separately under the same name).
 */
export function FontsCard({ storeId }: { storeId: string }) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fonts, setFonts] = useState<StoreFont[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [family, setFamily] = useState('');
  const [weight, setWeight] = useState(400);
  const [style, setStyle] = useState<'normal' | 'italic'>('normal');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiListStoreFonts(storeId);
      setFonts(res.data);
      setCustomFonts(res.data);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load your fonts.');
    }
  }, [storeId]);

  useEffect(() => { void load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect -- initial fetch

  const fileProblem = file && file.size > MAX_BYTES ? 'This file is over 2 MB. Use the woff2 version if you have one.'
    : file && !/\.(woff2?|ttf|otf)$/i.test(file.name) ? 'Choose a woff2, woff, ttf or otf file.' : '';
  const familyProblem = family.trim() !== '' && !FAMILY_OK.test(family.trim()) ? 'Use letters, numbers, spaces and dashes only.' : '';
  const canUpload = !!file && !fileProblem && FAMILY_OK.test(family.trim()) && !busy;

  const upload = async () => {
    if (!file || !canUpload) return;
    setBusy(true);
    try {
      await apiUploadStoreFont(storeId, file, { family: family.trim(), weight, style });
      toast.success('Font uploaded. Find it under "Your fonts" in any font picker.');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not upload that font.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (f: StoreFont) => {
    setRemoving(f._id);
    try {
      await apiDeleteStoreFont(storeId, f._id);
      toast.success('Font removed.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove that font.');
    } finally {
      setRemoving(null);
    }
  };

  const input = 'w-full min-h-[40px] rounded-lg border border-bone bg-white px-3 text-[13px] text-charcoal';
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-[12.5px] text-slate">Upload your brand font (woff2, woff, ttf or otf, up to 2 MB). Only upload fonts you have the licence to use on a website.</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-charcoal sm:col-span-2">Font file
          <input ref={fileRef} type="file" accept=".woff2,.woff,.ttf,.otf" onChange={e => setFile(e.target.files?.[0] ?? null)} className={input} aria-invalid={!!fileProblem} />
          {fileProblem && <span className="text-[11.5px] font-normal text-[#B3413A]">{fileProblem}</span>}
        </label>
        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-charcoal">Font name
          <input value={family} onChange={e => setFamily(e.target.value)} placeholder="e.g. Brand Sans" maxLength={60} className={input} aria-invalid={!!familyProblem} />
          {familyProblem && <span className="text-[11.5px] font-normal text-[#B3413A]">{familyProblem}</span>}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label htmlFor="font-weight" className="flex flex-col gap-1 text-[11.5px] font-semibold text-charcoal">Weight
            <Select id="font-weight" value={String(weight)} onChange={e => setWeight(Number(e.target.value))}>
              {WEIGHTS.map(w => <option key={w.v} value={w.v}>{w.l}</option>)}
            </Select>
          </label>
          <label htmlFor="font-style" className="flex flex-col gap-1 text-[11.5px] font-semibold text-charcoal">Style
            <Select id="font-style" value={style} onChange={e => setStyle(e.target.value as 'normal' | 'italic')}>
              <option value="normal">Normal</option><option value="italic">Italic</option>
            </Select>
          </label>
        </div>
      </div>

      <div>
        <button type="button" disabled={!canUpload} onClick={() => void upload()}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-bold text-white border-none cursor-pointer disabled:opacity-50" style={{ background: '#D97757' }}>
          {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Upload size={14} aria-hidden />} Upload font
        </button>
      </div>

      {loadError && (
        <p role="alert" className="m-0 text-[12.5px] text-[#B3413A]">{loadError} <button type="button" onClick={() => void load()} className="bg-transparent border-0 p-0 text-brand-orange font-semibold cursor-pointer">Try again</button></p>
      )}
      {fonts && fonts.length === 0 && !loadError && <p className="m-0 text-[12.5px] text-slate">No uploaded fonts yet.</p>}
      {fonts && fonts.length > 0 && (
        <ul className="m-0 p-0 list-none flex flex-col gap-2">
          {fonts.map(f => (
            <li key={f._id} className="flex items-center gap-3 rounded-lg border border-bone bg-white px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-[16px] text-charcoal" style={{ fontFamily: `'${f.family}', sans-serif`, fontWeight: f.weight, fontStyle: f.style }}>{f.family}</span>
              <span className="shrink-0 text-[11.5px] text-slate">{f.weight} {f.style} · {f.format}</span>
              <button type="button" aria-label={`Remove ${f.family} ${f.weight}`} disabled={removing === f._id} onClick={() => void remove(f)}
                className="min-h-[36px] px-2 rounded-lg border border-bone bg-white text-slate cursor-pointer disabled:opacity-50">
                {removing === f._id ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={14} aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
