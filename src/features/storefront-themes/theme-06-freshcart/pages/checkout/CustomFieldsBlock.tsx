import { ts } from '@/utils/tStatic';
import { Field, SelectInput, TextInput } from '../../ui/freshcartForm';
import type { CheckoutCustomField } from '../../../core/checkout/useCheckoutForm';
import { useCheckoutCustomFields } from '../../../core/checkout/useCheckoutCustomFields';

/** The seller's own extra checkout questions (text, choice list, tick box). Answers go onto the order. */
export function CustomFieldsBlock({ checkoutId, fields, initial }: { checkoutId: string; fields: CheckoutCustomField[]; initial?: Record<string, string> }) {
  const c = useCheckoutCustomFields(checkoutId, fields, initial);
  return (
    <div className="flex flex-col gap-4">
      {fields.map(f => f.type === 'checkbox' ? (
        <label key={f.id} className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={c.values[f.id] === 'true'} onChange={e => c.set(f.id, e.target.checked ? 'true' : '', true)} />
          <span>{f.label}{f.required ? ' *' : ''}</span>
        </label>
      ) : (
        <Field key={f.id} label={f.label} required={f.required}>
          {p => f.type === 'select' ? (
            <SelectInput {...p} value={c.values[f.id] ?? ''} onChange={e => c.set(f.id, e.target.value, true)}>
              <option value="">{ts('checkout.chooseOption', 'Choose...')}</option>
              {f.options.map(o => <option key={o} value={o}>{o}</option>)}
            </SelectInput>
          ) : (
            <TextInput {...p} maxLength={200} value={c.values[f.id] ?? ''} onChange={e => c.set(f.id, e.target.value)} onBlur={() => { void c.save(); }} />
          )}
        </Field>
      ))}
      {c.state === 'error' && <p role="status" className="m-0 text-xs">{ts('checkout.noteError', 'Could not save the note.')}</p>}
    </div>
  );
}
