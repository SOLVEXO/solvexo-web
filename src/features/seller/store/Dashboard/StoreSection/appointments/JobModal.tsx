import { inStoreZone } from '@/utils/storeTimeZone';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiBookingJob, apiBookingJobPhotoRemove, apiBookingJobPhotoUpload, apiBookingJobStatus, type BookingRow, type JobView } from '@/api/services/bookings';
import { Badge, Button, Modal } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';

export const JOB_STEPS: { id: string; label: string }[] = [
  { id: 'scheduled', label: 'Scheduled' }, { id: 'on_the_way', label: 'On the way' }, { id: 'arrived', label: 'Arrived' },
  { id: 'in_progress', label: 'Work started' }, { id: 'done', label: 'Done' },
];
const KINDS = [{ id: 'before', label: 'Before' }, { id: 'after', label: 'After' }, { id: 'other', label: 'Other (only you see it)' }];

/** The job tracker of a visit: move it forward, add before / after photos, see the customer's sign-off. */
export function JobModal({ storeId, booking, onClose, onChanged }: { storeId: string; booking: BookingRow; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [job, setJob] = useState<JobView | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [kind, setKind] = useState('before');
  const file = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try { setJob(await apiBookingJob(storeId, booking._id)); setErr(''); } catch (e) { setErr(errorMessage(e)); }
  }, [storeId, booking._id]);
  useEffect(() => { void load(); }, [load]);

  async function run(key: string, fn: () => Promise<unknown>, done: string) {
    setBusy(key);
    try { await fn(); toast.success(done); await load(); onChanged(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(''); }
  }
  const idx = JOB_STEPS.findIndex((s) => s.id === (job?.jobStatus ?? 'scheduled'));
  const next = JOB_STEPS[idx + 1];

  return (
    <Modal title={'Job: ' + booking.serviceName} onClose={onClose} width={560}>
      {err && <p role="alert" className="m-0 mb-2 text-[13px] text-red-600">{err} <Button size="xs" variant="outline" onClick={() => void load()}>Retry</Button></p>}
      {!job && !err && <p className="m-0 text-[13px] text-slate">Loading…</p>}
      {job && (
        <div className="flex flex-col gap-3 text-[13px]">
          <ol className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {JOB_STEPS.map((s, i) => <li key={s.id}><Badge color={i < idx ? 'green' : i === idx ? 'orange' : 'gray'}>{s.label}</Badge></li>)}
          </ol>
          {next
            ? <Button size="sm" loading={busy === 'status'} onClick={() => void run('status', () => apiBookingJobStatus(storeId, booking._id, next.id), 'Marked: ' + next.label + '. The customer was told.')}>Mark as "{next.label}"</Button>
            : <p className="m-0 font-medium text-green-700">The job is done.</p>}
          <div className="flex flex-col gap-2 rounded-lg border border-bone p-3">
            <p className="m-0 font-medium">Photos ({job.photos.length}/12)</p>
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Photo type" value={kind} onChange={(e) => setKind(e.target.value)} className="h-9 rounded-lg border border-bone bg-white px-2 text-[13px]">
                {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Choose photo" onChange={(e) => {
                const f = e.target.files?.[0]; e.target.value = '';
                if (f) void run('photo', () => apiBookingJobPhotoUpload(storeId, booking._id, f, kind), 'Photo added');
              }} />
              <Button size="xs" variant="outline" loading={busy === 'photo'} onClick={() => file.current?.click()}>Add photo</Button>
            </div>
            {job.photos.length > 0 && (
              <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
                {job.photos.map((p) => (
                  <li key={p.id} className="flex flex-col gap-1">
                    {p.url ? <img src={p.url} alt={p.kind + ' photo'} className="aspect-square w-full rounded-md object-cover" /> : <div className="aspect-square rounded-md bg-bone" />}
                    <span className="flex items-center justify-between text-[11px] text-slate">{p.kind}<button type="button" className="text-red-600 underline" onClick={() => void run('rm' + p.id, () => apiBookingJobPhotoRemove(storeId, booking._id, p.id), 'Photo removed')}>Remove</button></span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="m-0">{job.signOff ? 'Customer signed off: ' + job.signOff.name + ' (' + new Date(job.signOff.at).toLocaleString(undefined, inStoreZone(job.signOff.at)) + ')' : 'The customer can sign off after the job is done, from their booking link.'}</p>
        </div>
      )}
    </Modal>
  );
}
