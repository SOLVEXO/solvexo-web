const inp = 'w-full h-9 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

export interface TicketForm { enabled: boolean; startsAt: string; venue: string }

/** ISO date from the server -> the value a datetime-local input needs (local time). */
export const ticketStartsAtInput = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const ticketPayload = (t: TicketForm) => ({ enabled: t.enabled, startsAt: t.startsAt ? new Date(t.startsAt).toISOString() : null, venue: t.venue.trim() });

/** "Sell as event ticket": every unit bought gets its own QR code; staff check it in once at the door (Digital > Tickets). */
export function TicketFields({ value, onChange }: { value: TicketForm; onChange: (v: TicketForm) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-[13px] font-medium">
        <input type="checkbox" checked={value.enabled} onChange={(e) => onChange({ ...value, enabled: e.target.checked })} /> Sell as event ticket
      </label>
      <p className="text-[12px] text-slate">Each unit a customer buys becomes a ticket with its own QR code, shown in their account. Use &quot;Limit the number of copies&quot; for the number of seats.</p>
      {value.enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input aria-label="Event date and time" type="datetime-local" value={value.startsAt} onChange={(e) => onChange({ ...value, startsAt: e.target.value })} className={inp} />
          <input aria-label="Venue or online link" value={value.venue} maxLength={200} onChange={(e) => onChange({ ...value, venue: e.target.value })} placeholder="Venue (e.g. Hall 1, Lahore)" className={inp} />
        </div>
      )}
    </div>
  );
}
