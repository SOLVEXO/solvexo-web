import { Button, Input } from '@/components/comman/ui';
import type { PaymentMode } from '@/api/services/bookings';
import type { PaymentFieldsValue } from './paymentFields';

const MAX_TIERS = 5;

interface Props { mode: PaymentMode; value: PaymentFieldsValue; onChange: (v: PaymentFieldsValue) => void; free: boolean }

/** The advance, hold time, balance date and cancellation rules of a service. Money always goes straight to the seller. */
export function ServicePaymentFields({ mode, value, onChange, free }: Props) {
  const set = (k: 'depositPercent' | 'holdHours' | 'balanceDays') => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  const advance = Number(value.depositPercent) > 0;
  const setTier = (i: number, k: 'withinHours' | 'chargePercent', v: string) => onChange({ ...value, tiers: value.tiers.map((t, j) => (j === i ? { ...t, [k]: v } : t)) });
  return (
    <div className="flex flex-col gap-3">
      {!free && mode === 'pay_later' && (
        <>
          <Input label="Advance to hold the booking (% of the price, 0 = nothing before the appointment)" type="number" min={0} max={90} value={value.depositPercent} onChange={set('depositPercent')} />
          {advance && (
            <div className="flex flex-col gap-3 rounded-lg border border-bone p-3">
              <p className="m-0 text-[12px] text-slate">
                The customer sends the advance to your bank or wallet (set up under Settings → Payments) and uploads the receipt. You check it and press Approve; only then is the booking confirmed.
                The time stays held for them meanwhile. Nothing passes through Solvexo.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Hold the time for (hours)" type="number" min={1} max={168} value={value.holdHours} onChange={set('holdHours')} />
                <Input label="Rest is due (days before the start, 0 = at the appointment)" type="number" min={0} max={60} value={value.balanceDays} onChange={set('balanceDays')} />
              </div>
            </div>
          )}
        </>
      )}
      {!free && mode === 'online' && (
        <Input label="Deposit by card when booking (% of the price, 0 = pay everything now)" type="number" min={0} max={90} value={value.depositPercent} onChange={set('depositPercent')} />
      )}
      {!free && (
        <fieldset className="m-0 flex flex-col gap-2 rounded-lg border border-bone p-3">
          <legend className="px-1 text-[12px] font-medium">Cancellation charges (optional)</legend>
          <p className="m-0 text-[12px] text-slate">Free cancellation applies until the first time below. Example: under 48 hours keeps 50%, under 24 hours keeps 100%. Leave empty to use only "Free cancellation until" above.</p>
          {value.tiers.map((t, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <Input label="Less than (hours before)" type="number" min={1} max={2160} value={t.withinHours} onChange={(e) => setTier(i, 'withinHours', e.target.value)} />
              <Input label="Store keeps (% of price)" type="number" min={0} max={100} value={t.chargePercent} onChange={(e) => setTier(i, 'chargePercent', e.target.value)} />
              <Button size="xs" variant="outline" onClick={() => onChange({ ...value, tiers: value.tiers.filter((_, j) => j !== i) })}>Remove</Button>
            </div>
          ))}
          {value.tiers.length < MAX_TIERS && (
            <div><Button size="xs" variant="outline" onClick={() => onChange({ ...value, tiers: [...value.tiers, { withinHours: '24', chargePercent: '100' }] })}>Add a rule</Button></div>
          )}
        </fieldset>
      )}
    </div>
  );
}
