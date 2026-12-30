import { useState } from 'react';
import { ts } from '@/utils/tStatic';
import { freshcartTheme as t } from '../../theme.config';
import type { TipChoice } from '../../../core/checkout/useTip';
import { Field, PillButton, TextInput } from '../../ui/freshcartForm';

/** "Add a tip": the store's percentages, the buyer's own amount, or none. */
export function TipField({ tip, money }: { tip: TipChoice; money: (amount: number) => string }) {
  const [custom, setCustom] = useState<string | null>(null);
  const percent = 'percent' in tip.intent ? tip.intent.percent : null;
  const none = percent === null && 'amount' in tip.intent && tip.intent.amount === 0 && custom === null;
  const own = custom !== null || (percent === null && !none);
  const typed = Number(custom ?? (own ? tip.amount : ''));
  const valid = Number.isFinite(typed) && typed > 0 && typed <= tip.max;
  return (
    <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
      <legend className="mb-2 p-0 text-base font-medium">{ts('checkout.addTip', 'Add a tip')}</legend>
      <div className="flex flex-wrap gap-2">
        {tip.presets.map(p => (
          <PillButton key={p.percent} variant={percent === p.percent && custom === null ? undefined : 'outline'} aria-pressed={percent === p.percent && custom === null} onClick={() => { setCustom(null); tip.choose({ percent: p.percent }); }}>
            {p.percent}% · {money(p.amount)}
          </PillButton>
        ))}
        <PillButton variant={own ? undefined : 'outline'} aria-pressed={own} onClick={() => setCustom(custom ?? '')}>{ts('checkout.tipCustom', 'Other amount')}</PillButton>
        <PillButton variant={none ? undefined : 'outline'} aria-pressed={none} onClick={() => { setCustom(null); tip.choose({ amount: 0 }); }}>{ts('checkout.tipNone', 'No tip')}</PillButton>
      </div>
      {own && (
        <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); if (valid) tip.choose({ amount: typed }); }} noValidate>
          <Field label={ts('checkout.tipAmount', 'Tip amount')}>
            {p => <TextInput {...p} type="number" inputMode="decimal" min={0} max={tip.max} step="any" value={custom ?? String(tip.amount)} onChange={e => setCustom(e.target.value)} />}
          </Field>
          <PillButton type="submit" variant="outline" disabled={!valid}>{ts('checkout.tipApply', 'Add tip')}</PillButton>
        </form>
      )}
      {tip.error && <span role="alert" className="text-xs" style={{ color: t.colors.danger }}>{tip.error}</span>}
    </fieldset>
  );
}
