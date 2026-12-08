import { Button, Input, Select } from '@/components/comman/ui';
import type { BookableService, ServiceAddon, ServiceInput, ServiceQuestion } from '@/api/services/bookings';

export interface Extras {
  questions: (ServiceQuestion & { optionsText: string })[];
  addons: (ServiceAddon & { priceText: string })[];
  cancellationPolicy: string;
  lateCancelPolicy: 'block' | 'allow';
  noShowFeePercent: string;
  maxPartySize: string;
  images: string[];
}

export const BLANK_EXTRAS: Extras = { questions: [], addons: [], cancellationPolicy: '', lateCancelPolicy: 'block', noShowFeePercent: '0', maxPartySize: '1', images: [] };

export function extrasFrom(s: BookableService): Extras {
  return {
    questions: (s.questions ?? []).map((q) => ({ ...q, optionsText: (q.options ?? []).join(', ') })),
    addons: (s.addons ?? []).map((a) => ({ ...a, priceText: String(a.price) })),
    cancellationPolicy: s.cancellationPolicy ?? '',
    lateCancelPolicy: s.lateCancelPolicy ?? 'block',
    noShowFeePercent: String(s.noShowFeePercent ?? 0),
    maxPartySize: String(s.maxPartySize ?? 1),
    images: [...(s.images ?? [])],
  };
}

/** The API fields for these settings, or an error message when something is half filled in. */
export function extrasInput(e: Extras): { error: string } | { input: Partial<ServiceInput> } {
  const questions: ServiceQuestion[] = [];
  for (const q of e.questions) {
    if (!q.label.trim()) continue;
    const options = q.type === 'choice' ? q.optionsText.split(',').map((o) => o.trim()).filter(Boolean) : [];
    if (q.type === 'choice' && options.length < 2) return { error: `The question "${q.label}" needs at least 2 choices, separated by commas.` };
    questions.push({ ...(q.id ? { id: q.id } : {}), label: q.label.trim(), type: q.type, required: q.required, options });
  }
  const addons: ServiceAddon[] = [];
  for (const a of e.addons) {
    if (!a.name.trim()) continue;
    const price = Number(a.priceText);
    if (!(price >= 0)) return { error: `The extra "${a.name}" needs a price (0 or more).` };
    addons.push({ ...(a.id ? { id: a.id } : {}), name: a.name.trim(), price });
  }
  return {
    input: {
      images: e.images.slice(0, 10), questions, addons, cancellationPolicy: e.cancellationPolicy.trim(), lateCancelPolicy: e.lateCancelPolicy,
      noShowFeePercent: Math.min(100, Math.max(0, Math.floor(Number(e.noShowFeePercent) || 0))),
      maxPartySize: Math.min(50, Math.max(1, Math.floor(Number(e.maxPartySize) || 1))),
    },
  };
}

/** Questions, paid extras, cancellation policy / no-show fee and group size for one service. */
export function ServiceExtrasFields({ value, onChange }: { value: Extras; onChange: (v: Extras) => void }) {
  const setQ = (i: number, p: Partial<Extras['questions'][number]>) => onChange({ ...value, questions: value.questions.map((q, j) => (j === i ? { ...q, ...p } : q)) });
  const setA = (i: number, p: Partial<Extras['addons'][number]>) => onChange({ ...value, addons: value.addons.map((a, j) => (j === i ? { ...a, ...p } : a)) });
  return (
    <details className="rounded-lg border border-bone p-3 text-[13px]">
      <summary className="cursor-pointer font-medium text-carbon">More options: questions, extras, cancellation policy, groups</summary>
      <div className="mt-3 flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="m-0 font-medium">Questions before booking</p>
          <p className="m-0 text-[12px] text-slate">For example "Age", "Any allergies?", "Hair length". The answers show on the booking.</p>
          {value.questions.map((q, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-lg border border-bone p-2">
              <Input label="Question" value={q.label} maxLength={120} onChange={(e) => setQ(i, { label: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Select aria-label="Answer type" value={q.type} onChange={(e) => setQ(i, { type: e.target.value as ServiceQuestion['type'] })}>
                  <option value="text">Short text</option><option value="longtext">Long text</option><option value="choice">Pick one</option><option value="yesno">Yes / No</option><option value="consent">Consent (typed signature)</option><option value="file">File or photo upload</option>
                </Select>
                <label className="flex items-center gap-2"><input type="checkbox" checked={q.required} onChange={(e) => setQ(i, { required: e.target.checked })} /> Required</label>
              </div>
              {q.type === 'consent' && <p className="m-0 text-[12px] text-slate">The customer must type their full name to agree. Write the statement as the question, for example "I have read and accept the treatment terms." The signed name and the time are saved on the booking. Always required.</p>}
              {q.type === 'file' && <p className="m-0 text-[12px] text-slate">The client attaches up to 3 photos or PDFs (5 MB each, kept private). You open them from the appointment. Tick Required if the booking needs one.</p>}
              {q.type === 'choice' && <Input label="Choices (separated by commas)" value={q.optionsText} onChange={(e) => setQ(i, { optionsText: e.target.value })} />}
              <div><Button size="xs" variant="outline" onClick={() => onChange({ ...value, questions: value.questions.filter((_, j) => j !== i) })}>Remove question</Button></div>
            </div>
          ))}
          {value.questions.length < 8 && <div><Button size="xs" variant="outline" onClick={() => onChange({ ...value, questions: [...value.questions, { label: '', type: 'text', required: false, options: [], optionsText: '' }] })}>Add a question</Button></div>}
        </div>

        <div className="flex flex-col gap-2">
          <p className="m-0 font-medium">Paid extras</p>
          <p className="m-0 text-[12px] text-slate">For example "Hair wash +5", "Lab test +20". The customer ticks the ones they want and the price adds up.</p>
          {value.addons.map((a, i) => (
            <div key={i} className="grid grid-cols-[1fr_110px_auto] items-end gap-2">
              <Input label="Name" value={a.name} maxLength={60} onChange={(e) => setA(i, { name: e.target.value })} />
              <Input label="Price" type="number" min={0} step="0.01" value={a.priceText} onChange={(e) => setA(i, { priceText: e.target.value })} />
              <Button size="xs" variant="outline" onClick={() => onChange({ ...value, addons: value.addons.filter((_, j) => j !== i) })}>Remove</Button>
            </div>
          ))}
          {value.addons.length < 10 && <div><Button size="xs" variant="outline" onClick={() => onChange({ ...value, addons: [...value.addons, { name: '', price: 0, priceText: '0' }] })}>Add an extra</Button></div>}
        </div>

        <div className="flex flex-col gap-2">
          <p className="m-0 font-medium">Cancellation policy</p>
          <textarea aria-label="Cancellation policy" value={value.cancellationPolicy} maxLength={1000} rows={3} placeholder="e.g. Free cancellation up to 24 hours before. After that, 50% of the price is charged."
            onChange={(e) => onChange({ ...value, cancellationPolicy: e.target.value })} className="rounded-lg border border-bone px-3 py-2 outline-none focus:ring-2 focus:ring-brand-orange/30" />
          <p className="m-0 text-[12px] text-slate">When you write a policy, the customer must tick "I accept" before booking.</p>
          <label className="flex flex-col gap-1 text-[12px]">A customer cancels inside the free-cancellation time
            <Select value={value.lateCancelPolicy} onChange={(e) => onChange({ ...value, lateCancelPolicy: e.target.value as 'block' | 'allow' })}>
              <option value="block">Not allowed (they must contact you)</option>
              <option value="allow">Allowed, but the fee below is noted for you to collect</option>
            </Select>
          </label>
          <Input label="Fee after a no-show or late cancel (% of the price)" type="number" min={0} max={100} value={value.noShowFeePercent} onChange={(e) => onChange({ ...value, noShowFeePercent: e.target.value })} />
          <p className="m-0 text-[12px] text-slate">Solvexo notes the amount on the booking. You collect it yourself (the card is not charged automatically). What the client already paid is counted.</p>
        </div>

        <Input label="People per booking (1 = one person, more for a class or family)" type="number" min={1} max={50} value={value.maxPartySize} onChange={(e) => onChange({ ...value, maxPartySize: e.target.value })} />
      </div>
    </details>
  );
}
