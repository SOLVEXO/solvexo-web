import { useState } from 'react';
import { ts } from '../../../../utils/tStatic';

/** Headless "Name your price" state for digital products (the server re-checks the minimum). */
// It is a hook (useState): call it BEFORE any early `return` of the page (loading / not found), with whatever is known so far.
// The product and variant may still be null while the page loads, so it must accept that instead of forcing a late call.
export function usePayWhatYouWant(product: any, variant: { price: number } | null | undefined, isDigital: boolean) {
  const [amount, setAmount] = useState('');
  const cfg = isDigital && product?.payWhatYouWant?.enabled ? product.payWhatYouWant : null;
  const min: number = cfg?.minPrice ?? 0;
  const price = variant?.price ?? 0;
  const value = amount.trim() !== '' ? Number(amount) : Math.max(price, min);
  const invalid = !!cfg && (!Number.isFinite(value) || value < min);
  return { enabled: !!cfg, min, value, invalid, amount, setAmount, suggested: Math.max(price, min) };
}

export type PayWhatYouWant = ReturnType<typeof usePayWhatYouWant>;

/** Plain, theme-neutral input (inherits the page colours). Renders nothing when the product is not pay-what-you-want. */
export function PayWhatYouWantField({ pw, currency }: { pw: PayWhatYouWant; currency?: string }) {
  if (!pw.enabled) return null;
  return (
    <div className="my-3 flex flex-col gap-1.5">
      <label htmlFor="sx-pwyw" className="text-sm font-medium">{ts('product.nameYourPrice', 'Name your price')}{currency ? ` (${currency})` : ''}</label>
      <input
        id="sx-pwyw" type="number" inputMode="decimal" min={pw.min} step="0.01" value={pw.amount} placeholder={String(pw.suggested)}
        onChange={(e) => pw.setAmount(e.target.value)} aria-invalid={pw.invalid && pw.amount.trim() !== ''} aria-describedby="sx-pwyw-help"
        className="h-11 w-full rounded-lg border border-current/30 bg-transparent px-3 text-sm outline-none focus:border-current"
      />
      <p id="sx-pwyw-help" role={pw.invalid ? 'alert' : undefined} className="m-0 text-xs opacity-70">
        {pw.invalid ? ts('product.minPriceError', 'Enter at least {{min}}', { min: pw.min }) : ts('product.minPriceHelp', 'Pay what you like, minimum {{min}}', { min: pw.min })}
      </p>
    </div>
  );
}
