import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiManageJob, apiManageSignOff, type PublicJobView } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
const STEPS = ['scheduled', 'on_the_way', 'arrived', 'in_progress', 'done'];
const LABEL: Record<string, () => string> = {
  scheduled: () => ts('bkj.scheduled', 'Scheduled'), on_the_way: () => ts('bkj.on_the_way', 'On the way'), arrived: () => ts('bkj.arrived', 'Arrived'),
  in_progress: () => ts('bkj.in_progress', 'Work started'), done: () => ts('bkj.done', 'Done'),
};

/** Follow a visit to your address: where the team is now, before / after photos, and sign-off when it is finished. */
export function JobTracker({ token }: { token: string }) {
  const [job, setJob] = useState<PublicJobView | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = useCallback(() => { apiManageJob(token).then(setJob).catch(() => setJob(null)); }, [token]);
  useEffect(() => { load(); const t = window.setInterval(load, 60_000); return () => window.clearInterval(t); }, [load]);
  if (!job) return null;
  const idx = Math.max(0, STEPS.indexOf(job.jobStatus));

  async function sign() {
    setBusy(true); setMsg('');
    try { await apiManageSignOff(token, name); load(); } catch (e) { setMsg(errorMessage(e, ts('bkj.err', 'Could not save your sign-off.'))); } finally { setBusy(false); }
  }
  return (
    <div className="mt-3 rounded-lg border p-3 text-sm" style={border} aria-label={ts('bkj.title', 'Visit progress')}>
      <p className="m-0 mb-2 font-medium">{ts('bkj.title', 'Visit progress')}</p>
      <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
        {STEPS.map((s, i) => <li key={s} className="rounded-full border px-2.5 py-0.5 text-xs" style={{ ...border, opacity: i <= idx ? 1 : 0.5, fontWeight: i === idx ? 700 : 400 }} aria-current={i === idx ? 'step' : undefined}>{LABEL[s]()}</li>)}
      </ol>
      {job.photos.length > 0 && (
        <ul className="m-0 mt-3 grid list-none grid-cols-3 gap-2 p-0">
          {job.photos.map((p) => <li key={p.id}>{p.url && <img src={p.url} alt={p.kind === 'before' ? ts('bkj.before', 'Before') : ts('bkj.after', 'After')} className="aspect-square w-full rounded-md object-cover" />}</li>)}
        </ul>
      )}
      {job.signOff && <p className="m-0 mt-3">{ts('bkj.signed', 'You signed off this job as {{name}}.', { name: job.signOff.name })}</p>}
      {job.canSignOff && (
        <div className="mt-3 flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-xs">{ts('bkj.sign_label', 'Happy with the work? Type your name to sign off')}
            <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className="rounded-lg border bg-transparent px-3 py-2 text-sm" style={border} />
          </label>
          <button type="button" className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50" style={border} disabled={busy || name.trim().length < 2} onClick={() => void sign()}>{ts('bkj.sign', 'Sign off')}</button>
          {msg && <p role="alert" className="m-0 text-xs">{msg}</p>}
        </div>
      )}
    </div>
  );
}
