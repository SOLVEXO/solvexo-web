import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Select } from '@/components/comman/ui';
import type { ServiceQuestion } from '@/api/services/bookings';

type PersonType = 'text' | 'longtext' | 'choice' | 'yesno';
export interface PersonQuestionRow { id?: string; label: string; type: PersonType; required: boolean; optionsText: string; sensitive?: boolean }

const MAX = 8;
const PLAIN: PersonType[] = ['text', 'longtext', 'choice', 'yesno'];

export const personRowsFrom = (q: ServiceQuestion[] | undefined): PersonQuestionRow[] =>
  (q ?? []).map((x) => ({ ...(x.id ? { id: x.id } : {}), label: x.label, type: (PLAIN as string[]).includes(x.type) ? (x.type as PersonType) : 'text', required: x.required, optionsText: (x.options ?? []).join(', '), ...(x.sensitive ? { sensitive: true } : {}) }));

/** The API questions, or an error message when a row is half filled in. Rows with no label are dropped. */
export function personQuestionsFrom(rows: PersonQuestionRow[]): { error: string } | { questions: ServiceQuestion[] } {
  const questions: ServiceQuestion[] = [];
  for (const r of rows) {
    const label = r.label.trim();
    if (!label) continue;
    const options = r.type === 'choice' ? r.optionsText.split(',').map((o) => o.trim()).filter(Boolean) : [];
    if (r.type === 'choice' && options.length < 2) return { error: `"${label}" needs at least 2 choices, separated by commas.` };
    questions.push({ ...(r.id ? { id: r.id } : {}), label, type: r.type, required: r.required, options, ...(r.sensitive && r.type !== 'yesno' ? { sensitive: true } : {}) });
  }
  return { questions };
}

/**
 * What to ask about EACH person on a booking: name, age, passport number, meal choice...
 * The customer fills one block per person (the quantities of the price options, or the people count). Leave it empty to ask nothing per person.
 */
export function PersonQuestionsField({ rows, onChange }: { rows: PersonQuestionRow[]; onChange: (r: PersonQuestionRow[]) => void }) {
  const set = (i: number, p: Partial<PersonQuestionRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-bone p-3 text-[13px]">
      <p className="m-0 font-medium">Details of each person <span className="font-normal text-slate">(optional)</span></p>
      <p className="m-0 text-[12px] text-slate">
        For example "Full name", "Age", "Passport number", "Meal". If a booking is for 3 people, the customer fills these in 3 times.
        The answers show on the booking. Leave it empty to ask nothing per person.
      </p>
      {rows.map((r, i) => (
        <div key={r.id ?? i} className="flex flex-col gap-2 rounded-lg border border-bone p-2">
          <Input label="Question" value={r.label} maxLength={120} onChange={(e) => set(i, { label: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Select aria-label="Answer type" value={r.type} onChange={(e) => set(i, { type: e.target.value as PersonType })}>
              <option value="text">Short text</option><option value="longtext">Long text</option><option value="choice">Pick one</option><option value="yesno">Yes / No</option>
            </Select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={r.required} onChange={(e) => set(i, { required: e.target.checked })} /> Required</label>
          </div>
          {r.type !== 'yesno' && (
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-0.5" checked={!!r.sensitive} onChange={(e) => set(i, { sensitive: e.target.checked })} />
              <span><b>Private (ID number)</b><span className="block text-[12px] text-slate">For a CNIC or passport number. Only you and staff who manage bookings can see it, and it is deleted a few days after the booking ends (set the days in Settings).</span></span>
            </label>
          )}
          {r.type === 'choice' && <Input label="Choices (separated by commas)" value={r.optionsText} onChange={(e) => set(i, { optionsText: e.target.value })} />}
          <div><Button type="button" size="xs" variant="outline" onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 size={12} /> Remove</Button></div>
        </div>
      ))}
      {rows.length < MAX && (
        <div><Button type="button" size="xs" variant="outline" onClick={() => onChange([...rows, { label: '', type: 'text', required: true, optionsText: '' }])}><Plus size={12} /> Add a question</Button></div>
      )}
    </div>
  );
}
