import { useEffect, useState } from 'react';
import { apiListBookableServices, type BookableService } from '@/api/services/bookings';

/** Pick which appointment services a "Book an appointment" section shows (none ticked = all active services). */
export function ServicePickerField({ value, storeId, onChange }: { value: unknown; storeId: string; onChange: (ids: string[]) => void }) {
  const [services, setServices] = useState<BookableService[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let off = false;
    apiListBookableServices(storeId).then((r) => { if (!off) setServices(r.filter((s) => s.status === 'active')); }).catch(() => { if (!off) { setServices([]); setFailed(true); } });
    return () => { off = true; };
  }, [storeId]);
  const chosen = Array.isArray(value) ? (value as string[]) : [];
  if (services === null) return <p className="m-0 text-[12px] text-slate">Loading services…</p>;
  if (failed) return <p className="m-0 text-[12px] text-slate">Could not load your services. Add them under Appointments.</p>;
  if (!services.length) return <p className="m-0 text-[12px] text-slate">You have no active services yet. Add one under Appointments.</p>;
  const toggle = (id: string) => onChange(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id].slice(0, 12));
  return (
    <div className="flex flex-col gap-1.5">
      {services.map((s) => (
        <label key={s._id} className="flex items-center gap-2 text-[12.5px]"><input type="checkbox" checked={chosen.includes(s._id)} onChange={() => toggle(s._id)} /> {s.name}</label>
      ))}
      <p className="m-0 text-[11px] text-slate">{chosen.length ? 'Only the ticked services are shown.' : 'Nothing ticked: all your active services are shown.'}</p>
    </div>
  );
}
