const inp = 'w-full h-9 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

export interface SeatSectionForm { id: string; name: string; rows: string; seatsPerRow: string; price: string }
export interface TicketForm { enabled: boolean; startsAt: string; venue: string; seats: SeatSectionForm[] }

/** Server sections -> editable rows (numbers become text for the inputs). */
export const seatSectionsInput = (list: { id: string; name: string; rows: number; seatsPerRow: number; price?: number | null }[] | null | undefined): SeatSectionForm[] =>
  (list ?? []).map((s) => ({ id: s.id, name: s.name, rows: String(s.rows), seatsPerRow: String(s.seatsPerRow), price: s.price ? String(s.price) : '' }));

const SECTION_IDS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const seatTotal = (seats: SeatSectionForm[]) => seats.reduce((n, s) => n + (Number(s.rows) || 0) * (Number(s.seatsPerRow) || 0), 0);

/** ISO date from the server -> the value a datetime-local input needs (local time). */
export const ticketStartsAtInput = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const ticketPayload = (t: TicketForm) => ({
  enabled: t.enabled, startsAt: t.startsAt ? new Date(t.startsAt).toISOString() : null, venue: t.venue.trim(),
  seatSections: t.seats.map((s) => ({ id: s.id, name: s.name.trim(), rows: Number(s.rows), seatsPerRow: Number(s.seatsPerRow), price: s.price.trim() ? Number(s.price) : null })),
});

/** "Sell as event ticket": every unit bought gets its own QR code; staff check it in once at the door (Digital > Tickets). */
export function TicketFields({ value, onChange }: { value: TicketForm; onChange: (v: TicketForm) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-[13px] font-medium">
        <input type="checkbox" checked={value.enabled} onChange={(e) => onChange({ ...value, enabled: e.target.checked })} /> Sell as event ticket
      </label>
      <p className="text-[12px] text-slate">Each unit a customer buys becomes a ticket with its own QR code, shown in their account. Use &quot;Limit the number of copies&quot; for the number of places, or add a seat map below so buyers pick their own seats.</p>
      {value.enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input aria-label="Event date and time" type="datetime-local" value={value.startsAt} onChange={(e) => onChange({ ...value, startsAt: e.target.value })} className={inp} />
          <input aria-label="Venue or online link" value={value.venue} maxLength={200} onChange={(e) => onChange({ ...value, venue: e.target.value })} placeholder="Venue (e.g. Hall 1, Lahore)" className={inp} />
        </div>
      )}
      {value.enabled && (
        <div className="flex flex-col gap-2 rounded-lg border border-bone p-3">
          <p className="m-0 text-[13px] font-medium">Seat map (optional)</p>
          <p className="m-0 text-[12px] text-slate">Add blocks of seats (for example Stalls, Balcony). Buyers pick exact seats, each ticket shows its seat, and a seat can only be sold once. Leave empty for open admission. Give a block its own seat price (leave it empty to use the ticket price); a buyer pays for seats from one price block per order.</p>
          {value.seats.map((s, i) => {
            const set = (patch: Partial<SeatSectionForm>) => onChange({ ...value, seats: value.seats.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <div key={s.id} className="grid grid-cols-[1fr_72px_72px_96px_auto] items-center gap-2">
                <input aria-label={`Section ${i + 1} name`} value={s.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} placeholder="Section name" className={inp} />
                <input aria-label={`Section ${i + 1} rows`} type="number" min={1} max={60} value={s.rows} onChange={(e) => set({ rows: e.target.value })} placeholder="Rows" className={inp} />
                <input aria-label={`Section ${i + 1} seats per row`} type="number" min={1} max={60} value={s.seatsPerRow} onChange={(e) => set({ seatsPerRow: e.target.value })} placeholder="Per row" className={inp} />
                <input aria-label={`Section ${i + 1} seat price`} type="number" min={0} step="any" value={s.price} onChange={(e) => set({ price: e.target.value })} placeholder="Price" className={inp} />
                <button type="button" aria-label={`Remove section ${i + 1}`} onClick={() => onChange({ ...value, seats: value.seats.filter((_, j) => j !== i) })} className="h-9 px-2 text-[13px] text-red-600">Remove</button>
              </div>
            );
          })}
          <div className="flex items-center gap-3">
            <button
              type="button" disabled={value.seats.length >= 20}
              onClick={() => { const id = SECTION_IDS.split('').find((c) => !value.seats.some((x) => x.id === c)) ?? String(value.seats.length + 1); onChange({ ...value, seats: [...value.seats, { id, name: `Section ${id}`, rows: '10', seatsPerRow: '12', price: '' }] }); }}
              className="h-9 rounded-lg border border-bone px-3 text-[13px] disabled:opacity-50"
            >Add section</button>
            {value.seats.length > 0 && <span className="text-[12px] text-slate">{seatTotal(value.seats)} seats in total</span>}
          </div>
          {value.seats.length > 0 && <SeatLayoutPreview seats={value.seats} />}
        </div>
      )}
    </div>
  );
}

/** A small picture of the hall as buyers will see it (one dot per seat, capped so a big hall stays light). */
function SeatLayoutPreview({ seats }: { seats: SeatSectionForm[] }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-cream/60 p-3" aria-label="Seat map preview">
      <p className="m-0 text-[11px] font-medium uppercase tracking-wide text-slate">Preview</p>
      <div className="mx-auto w-3/4 rounded-b-xl bg-slate/20 py-1 text-center text-[11px] text-slate">Stage</div>
      {seats.map((s) => {
        const rows = Math.min(60, Math.max(0, Number(s.rows) || 0));
        const per = Math.min(60, Math.max(0, Number(s.seatsPerRow) || 0));
        if (!rows || !per) return null;
        return (
          <div key={s.id} className="flex flex-col items-center gap-1 overflow-x-auto">
            <span className="text-[12px] font-medium">{s.name || 'Section'} <span className="font-normal text-slate">({rows * per} seats{s.price.trim() ? `, ${s.price} each` : ''})</span></span>
            <div className="flex flex-col gap-[3px]" aria-hidden="true">
              {Array.from({ length: rows }, (_, r) => (
                <div key={r} className="flex gap-[3px]">
                  {Array.from({ length: per }, (_, c) => <span key={c} className="size-[7px] rounded-[2px] bg-slate/50" />)}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
