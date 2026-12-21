import { useCallback, useEffect, useState } from 'react';
import { Field, Select } from '@/components/comman/ui';
import { apiListStorePlans, type StorePlanOption } from '@/api/services/memberships';

/**
 * "Who can see / buy this": everyone, or only members of one of the store's membership plans.
 * Used for products and pages. Loading, empty and error states are shown instead of a silent blank select.
 * `value` is the plan id ('' = everyone). A saved plan that is no longer in the active list stays visible as "(plan not available)".
 */
export function MembersOnlyField({ storeId, value, onChange, label, hint, disabled, disabledReason }: {
  storeId: string; value: string; onChange: (planId: string) => void;
  label: string; hint: string; disabled?: boolean; disabledReason?: string;
}) {
  const [plans, setPlans] = useState<StorePlanOption[] | null>(null);
  const [error, setError] = useState(false);
  const load = useCallback(() => {
    setError(false);
    apiListStorePlans(storeId).then(setPlans).catch(() => { setPlans([]); setError(true); });
  }, [storeId]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the list when the field mounts
  useEffect(() => { load(); }, [load]);

  const known = !value || !!plans?.some(p => p._id === value);
  return (
    <Field label={label} hint={disabled && disabledReason ? disabledReason : hint}>
      {plans === null ? (
        <p className="m-0 text-[12.5px] text-slate">Loading your membership plans...</p>
      ) : error ? (
        <p role="alert" className="m-0 text-[12.5px] text-error">
          Could not load your membership plans (you may not have access to Digital &gt; Plans). {value ? 'This item is currently members-only. ' : ''}
          <button type="button" className="underline" onClick={load}>Retry</button>
        </p>
      ) : (
        <>
          <Select value={value} disabled={disabled} onChange={e => onChange(e.target.value)} aria-label={label}>
            <option value="">Everyone</option>
            {plans.map(p => <option key={p._id} value={p._id}>Members of &quot;{p.name}&quot; only</option>)}
            {!known && <option value={value}>Members only (plan not available)</option>}
          </Select>
          {plans.length === 0 && !value && <p className="m-0 mt-1 text-[12px] text-slate">You have no membership plan yet. Create one in Digital &gt; Plans first.</p>}
        </>
      )}
    </Field>
  );
}
