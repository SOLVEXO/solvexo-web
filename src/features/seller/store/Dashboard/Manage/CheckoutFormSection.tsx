import { Plus, Trash2 } from 'lucide-react';
import { SettingsCard, SettingsRow } from '@/components/comman/settings';

export type CheckoutFieldKey = 'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode' | 'orderNote' | 'discountBox' | 'marketingBox' | 'registerPhone' | 'registerAddress';
export type CheckoutFieldMode = 'required' | 'optional' | 'hidden';
export type CheckoutFormValue = Partial<Record<CheckoutFieldKey, CheckoutFieldMode>>;
export type CheckoutLabels = Partial<Record<'phone' | 'addressLine2' | 'city' | 'state' | 'zipCode', string>>;
export interface CheckoutFieldDef { id: string; label: string; type: 'text' | 'select' | 'checkbox'; options: string[]; required: boolean }

export const CHECKOUT_FORM_DEFAULTS: Record<CheckoutFieldKey, CheckoutFieldMode> = {
  phone: 'required', addressLine2: 'optional', city: 'required', state: 'required', zipCode: 'required', orderNote: 'optional', discountBox: 'optional', marketingBox: 'optional', registerPhone: 'required', registerAddress: 'required',
};

type Row = { key: CheckoutFieldKey; label: string; hint: string; toggle?: boolean; wording?: boolean };
const ROWS: Row[] = [
  { key: 'phone', label: 'Phone number', hint: 'Needed by most couriers to call the buyer.', wording: true },
  { key: 'addressLine2', label: 'Apartment, suite, etc.', hint: 'Second address line.', wording: true },
  { key: 'city', label: 'City', hint: 'Hide only if you deliver within one city.', wording: true },
  { key: 'state', label: 'State / province', hint: 'Optional by itself in countries like Pakistan or UAE, unless you set it here.', wording: true },
  { key: 'zipCode', label: 'Postal code', hint: 'Optional by itself in countries like Pakistan or UAE, unless you set it here.', wording: true },
  { key: 'orderNote', label: 'Order note box', hint: 'Lets the buyer add a gift message or delivery instructions.', toggle: true },
  { key: 'discountBox', label: 'Discount code / gift card box', hint: 'Hide it if you do not run discounts or gift cards.', toggle: true },
  { key: 'registerPhone', label: 'Sign-up form: phone number', hint: 'When a buyer creates an account.' },
  { key: 'registerAddress', label: 'Sign-up form: address', hint: 'When a buyer creates an account.' },
  { key: 'marketingBox', label: '"Email me with offers" tick box', hint: 'Buyers who tick it join your email list.', toggle: true },
];

const INPUT = 'h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm';

interface Props {
  value: CheckoutFormValue; onChange: (v: CheckoutFormValue) => void;
  labels: CheckoutLabels; onLabels: (v: CheckoutLabels) => void;
  fields: CheckoutFieldDef[]; onFields: (v: CheckoutFieldDef[]) => void;
  thankYou: string; onThankYou: (v: string) => void;
  /** Show only these rows (default: all). */
  only?: CheckoutFieldKey[];
  /** Show the confirmation message and extra questions cards (default: yes). */
  extras?: boolean;
}

/** Shopify "Checkout > Customer information": each address field is Required, Optional or Hidden, with the seller's own wording and extra questions. */
export function CheckoutFormSection({ value, onChange, labels, onLabels, fields, onFields, thankYou, onThankYou, only, extras }: Props) {
  const setField = (i: number, patch: Partial<CheckoutFieldDef>) => onFields(fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const addField = () => onFields([...fields, { id: `f${Date.now().toString(36).slice(-6)}`, label: '', type: 'text', options: [], required: false }]);
  return (
    <>
      <SettingsCard title="Checkout address form" description="Choose which fields buyers see at checkout and what they are called. Name, country and street address are always asked.">
        {ROWS.filter(r => !only || only.includes(r.key)).map(r => (
          <SettingsRow key={r.key} label={r.label} description={r.hint}>
            <div className="flex flex-wrap items-center gap-2">
              {r.wording && (
                <input
                  aria-label={`${r.label} wording`}
                  className={`${INPUT} w-44`}
                  maxLength={40}
                  placeholder="Your own wording"
                  value={(labels as Record<string, string | undefined>)[r.key] ?? ''}
                  onChange={e => onLabels({ ...labels, [r.key]: e.target.value })}
                />
              )}
              <select
                aria-label={r.label}
                className={INPUT}
                value={value[r.key] ?? CHECKOUT_FORM_DEFAULTS[r.key]}
                onChange={e => onChange({ ...value, [r.key]: e.target.value as CheckoutFieldMode })}
              >
                {!r.toggle && <option value="required">Required</option>}
                <option value="optional">{r.toggle ? 'Shown' : 'Optional'}</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
          </SettingsRow>
        ))}
      </SettingsCard>

      {extras !== false && (<>
      <SettingsCard title="Order confirmation message" description="Shown on the thank-you page after an order, for example delivery time, WhatsApp number or return policy.">
        <textarea aria-label="Order confirmation message" className="min-h-[84px] w-full rounded-lg border border-gray-300 bg-white p-3 text-sm" maxLength={500} placeholder="Thank you! We will call you to confirm within 24 hours." value={thankYou} onChange={e => onThankYou(e.target.value)} />
      </SettingsCard>

      <SettingsCard title="Extra checkout questions" description="Ask your own questions at checkout, for example CNIC or preferred delivery time. Answers show on the order. Up to 5.">
        {fields.length === 0 && <p className="py-2 text-sm text-gray-500">No extra questions yet.</p>}
        {fields.map((f, i) => (
          <div key={f.id} className="flex flex-col gap-2 border-b border-gray-100 py-3 last:border-b-0">
            <div className="flex flex-wrap items-center gap-2">
              <input aria-label="Question" className={`${INPUT} min-w-[180px] flex-1`} maxLength={60} placeholder="Question, e.g. CNIC number" value={f.label} onChange={e => setField(i, { label: e.target.value })} />
              <select aria-label="Answer type" className={INPUT} value={f.type} onChange={e => setField(i, { type: e.target.value as CheckoutFieldDef['type'], options: e.target.value === 'select' && f.options.length < 2 ? ['', ''] : f.options })}>
                <option value="text">Short text</option>
                <option value="select">Choice list</option>
                <option value="checkbox">Tick box</option>
              </select>
              <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={f.required} onChange={e => setField(i, { required: e.target.checked })} /> Required</label>
              <button type="button" aria-label="Remove question" className="rounded-lg p-2 text-red-600 hover:bg-red-50" onClick={() => onFields(fields.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
            </div>
            {f.type === 'select' && (
              <textarea aria-label="Choices, one per line" className="min-h-[72px] rounded-lg border border-gray-300 bg-white p-3 text-sm" placeholder={'One choice per line\nMorning\nEvening'}
                value={f.options.join('\n')} onChange={e => setField(i, { options: e.target.value.split('\n').map(o => o.slice(0, 60)) })} />
            )}
          </div>
        ))}
        {fields.length < 5 && (
          <button type="button" onClick={addField} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium hover:bg-gray-50"><Plus size={15} /> Add a question</button>
        )}
      </SettingsCard>
      </>)}
    </>
  );
}
