import { Button, DateField, Input, Select, TimeField } from '@/components/comman/ui';
import { MAX_PRICE_RULES, WEEKDAY_NAMES, blankRule, type PriceRuleRow } from './priceRules';

interface Props { rows: PriceRuleRow[]; onChange: (rows: PriceRuleRow[]) => void; currency: string }

/** Weekend, season, evening and last-minute pricing. Every condition of a rule must hold; matching rules add up. */
export function PriceRulesField({ rows, onChange, currency }: Props) {
  const patch = (i: number, p: Partial<PriceRuleRow>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const toggleDay = (i: number, d: number) => patch(i, { weekdays: rows[i].weekdays.includes(d) ? rows[i].weekdays.filter((x) => x !== d) : [...rows[i].weekdays, d] });
  return (
    <fieldset className="m-0 flex flex-col gap-3 rounded-lg border border-bone p-3">
      <legend className="px-1 text-[12px] font-medium">Price rules (optional)</legend>
      <p className="m-0 text-[12px] text-slate">Charge more (or less) on weekends, in peak season, in the evening or for last-minute bookings. A rule applies only when everything you set in it is true. Customers see the rule's name on the price.</p>
      {rows.map((r, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border border-bone p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div className="sm:col-span-2"><Input label="Name (shown to customers)" value={r.label} maxLength={40} onChange={(e) => patch(i, { label: e.target.value })} /></div>
            <div className="flex flex-col gap-1 text-[12px] font-medium"><span>Type</span>
              <Select aria-label="Type" value={r.kind} onChange={(e) => patch(i, { kind: e.target.value as PriceRuleRow['kind'] })}>
                <option value="surcharge">Extra charge</option><option value="discount">Discount</option>
              </Select>
            </div>
            <div className="flex gap-2">
              <Input label={r.type === 'percent' ? 'Percent' : currency} type="number" min={0} value={r.value} onChange={(e) => patch(i, { value: e.target.value })} />
              <div className="flex flex-col gap-1 text-[12px] font-medium"><span>&nbsp;</span>
                <Select aria-label="Percent or fixed amount" value={r.type} onChange={(e) => patch(i, { type: e.target.value as PriceRuleRow['type'] })}>
                  <option value="percent">%</option><option value="amount">{currency}</option>
                </Select>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Days of the week">
            <span className="text-[12px] text-slate">On days:</span>
            {WEEKDAY_NAMES.map((n, d) => (
              <label key={n} className="flex items-center gap-1 text-[12px]"><input type="checkbox" checked={r.weekdays.includes(d)} onChange={() => toggleDay(i, d)} />{n}</label>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col gap-1 text-[12px] font-medium"><span>From date</span><DateField aria-label="From date" value={r.from} onChange={(e) => patch(i, { from: e.target.value })} /></div>
            <div className="flex flex-col gap-1 text-[12px] font-medium"><span>To date</span><DateField aria-label="To date" value={r.to} onChange={(e) => patch(i, { to: e.target.value })} /></div>
            <div className="flex flex-col gap-1 text-[12px] font-medium"><span>From time</span><TimeField aria-label="From time" value={r.timeFrom} onChange={(e) => patch(i, { timeFrom: e.target.value })} /></div>
            <div className="flex flex-col gap-1 text-[12px] font-medium"><span>To time</span><TimeField aria-label="To time" value={r.timeTo} onChange={(e) => patch(i, { timeTo: e.target.value })} /></div>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={r.yearly} onChange={(e) => patch(i, { yearly: e.target.checked })} />Repeat the dates every year</label>
            <div className="w-56"><Input label="Last minute: starts within (hours)" type="number" min={1} max={720} value={r.withinHours} onChange={(e) => patch(i, { withinHours: e.target.value })} /></div>
            <Button type="button" size="xs" variant="outline" onClick={() => onChange(rows.filter((_, j) => j !== i))}>Remove rule</Button>
          </div>
        </div>
      ))}
      {rows.length < MAX_PRICE_RULES && <div><Button type="button" size="xs" variant="outline" onClick={() => onChange([...rows, blankRule()])}>Add price rule</Button></div>}
    </fieldset>
  );
}
