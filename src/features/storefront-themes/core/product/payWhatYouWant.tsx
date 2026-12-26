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

/** Card "quick add" for a pay-what-you-want product: the buyer has to name a price, which only the product page offers.
 *  Follows the card's own product link instead of adding at the suggested price. Returns true when it did (the caller stops);
 *  false = not such a product, or the card has no link around the button, so the normal quick add runs. */
export function sendToPriceChoice(e: { currentTarget: unknown }, product: { type?: string; payWhatYouWant?: { enabled?: boolean } | null }): boolean {
  if (product.type !== 'digital' || !product.payWhatYouWant?.enabled) return false;
  const link = (e.currentTarget as HTMLElement | null)?.closest?.('a');
  if (!link) return false;
  link.click();
  return true;
}

/** "Members only" notice: shown when the product is sold to members of one plan (the server refuses the cart/checkout anyway). */
export function MembersOnlyNote({ product }: { product: any }) {
  const m = product?.membersOnly;
  if (!m?.name) return null;
  return (
    <div role="note" className="my-3 rounded-lg border border-current/30 p-3 text-sm">
      <p className="m-0">{ts('product.membersOnly', 'Members only: available to members of {{plan}}.', { plan: m.name })}</p>
      <a href="/memberships" className="mt-1 inline-block font-medium underline">{ts('product.membersOnlyJoin', 'See membership plans')}</a>
    </div>
  );
}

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

/** The seller sells by the licence (e.g. one per teacher): says what the quantity means. */
export function LicenceNote({ product }: { product: any }) {
  if (!product?.digital?.multiLicense) return null;
  return <p role="note" className="my-2 text-sm opacity-80">{ts('product.licenceNote', 'One licence per person: choose the quantity for the number of people who will use it.')}</p>;
}
