import { useEffect, useRef, useState } from 'react';
import { apiSetCheckoutCustomFields } from '@/api/services/checkout';
import type { CheckoutCustomField } from './useCheckoutForm';

/** The buyer's answers to the seller's extra checkout questions. Saved shortly after typing and on blur, so they are on the checkout before payment starts. Key the caller by checkout id. */
export function useCheckoutCustomFields(checkoutId: string | undefined, fields: CheckoutCustomField[], initial: Record<string, string> | undefined) {
  const [values, setValues] = useState<Record<string, string>>(initial ?? {});
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(values);
  latest.current = values;

  async function save(next?: Record<string, string>) {
    if (!checkoutId) return;
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setState('saving');
    try { await apiSetCheckoutCustomFields(checkoutId, next ?? latest.current); setState('saved'); }
    catch { setState('error'); }
  }
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function set(id: string, value: string, now = false) {
    const next = { ...latest.current, [id]: value };
    latest.current = next;
    setValues(next);
    setState('idle');
    if (now) void save(next);
    else { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { void save(next); }, 500); }
  }
  const missing = fields.filter(f => f.required && !(values[f.id] ?? '').trim()).map(f => f.id);
  return { values, set, save, state, missing };
}
