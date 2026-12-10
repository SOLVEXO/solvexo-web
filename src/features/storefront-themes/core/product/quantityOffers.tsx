import { ts } from '../../../../utils/tStatic';

export interface QuantityTier { qty: number; label: string; type: 'percent' | 'fixed'; value: number }

/** Same maths as the server (`common/quantity-offers.util.ts`): the highest tier whose quantity is reached. */
export function pickTier(tiers: QuantityTier[] | null | undefined, qty: number): QuantityTier | null {
  let hit: QuantityTier | null = null;
  for (const t of tiers ?? []) if (qty >= t.qty) hit = t;
  return hit;
}

export function tierUnitPrice(price: number, tier: QuantityTier): number {
  const unit = tier.type === 'fixed' ? tier.value / tier.qty : price * (1 - tier.value / 100);
  return Math.min(price, Math.round(unit * 100) / 100);
}

export interface OfferRow { tier: QuantityTier; total: number; original: number; savePct: number }

/** One row per tier: what that many units cost together, what they cost without the offer, and the saving. */
export function offerRows(tiers: QuantityTier[], price: number): OfferRow[] {
  return tiers.map((tier) => {
    const unit = tierUnitPrice(price, tier);
    const total = Math.round(unit * tier.qty * 100) / 100;
    const original = Math.round(price * tier.qty * 100) / 100;
    return { tier, total, original, savePct: original > 0 ? Math.round((1 - total / original) * 100) : 0 };
  });
}

/** Readable text colour on top of a #RRGGBB background (white on dark, near-black on light). */
export function inkOn(hex: string | undefined): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex ?? '');
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#111' : '#fff';
}

export interface OfferColors { accent?: string; accentInk?: string; border?: string; radius?: number }

/**
 * Tier cards ("SINGLE / 2 PCS - Save 5%"). Pure markup that inherits the page's text colour; each theme passes its own
 * accent, border and radius. Renders nothing without tiers. Picking a card sets the quantity; the server prices the line.
 */
export function QuantityOfferCards({ tiers, price, qty, onQty, show, colors }: {
  tiers: QuantityTier[] | undefined | null;
  price: number;
  qty: number;
  onQty: (n: number) => void;
  show: (n: number, compare?: boolean) => string;
  colors?: OfferColors;
}) {
  if (!tiers || tiers.length === 0 || !(price > 0)) return null;
  const rows = offerRows(tiers, price);
  const active = pickTier(tiers, qty);
  const accent = colors?.accent ?? 'currentColor';
  return (
    <div role="radiogroup" aria-label={ts('product.quantityOffers', 'Quantity offers')} className="my-3 grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(rows.length, 3)}, minmax(0, 1fr))` }}>
      {rows.map(({ tier, total, original, savePct }) => {
        const on = active?.qty === tier.qty;
        return (
          <button
            key={tier.qty} type="button" role="radio" aria-checked={on} onClick={() => onQty(tier.qty)}
            className="flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-1 bg-transparent px-2 py-3 text-center"
            style={{ color: 'inherit', border: `2px solid ${on ? accent : (colors?.border ?? 'rgba(128,128,128,.35)')}`, borderRadius: colors?.radius ?? 12, background: on ? 'color-mix(in srgb, currentColor 6%, transparent)' : 'transparent' }}
          >
            <span className="flex items-center gap-2 text-sm font-bold">
              {savePct > 0 && (
                <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: accent, color: colors?.accentInk ?? inkOn(colors?.accent) }}>
                  {ts('product.savePct', 'SAVE {{pct}}%', { pct: savePct })}
                </span>
              )}
              {tier.label}
            </span>
            <span className="text-sm">{show(total)}</span>
            {savePct > 0 && <span className="text-xs line-through opacity-60">{show(original)}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** One small line under a cart item that was priced by a quantity offer ("2 PCS offer applied"). */
export function CartOfferNote({ item, className }: { item: { quantityOffer?: { label: string } | null }; className?: string }) {
  if (!item.quantityOffer) return null;
  return <p className={className ?? 'm-0 mt-0.5 text-xs opacity-70'}>{ts('cart.quantityOffer', '{{label}} offer applied', { label: item.quantityOffer.label })}</p>;
}

/** Small "Save up to 10%" chip for product cards. Shows only when the server found a quantity offer for the product. */
export function OfferSaveChip({ product }: { product: { quantityOfferPct?: number | null } }) {
  const pct = product.quantityOfferPct;
  if (!pct || pct <= 0) return null;
  return (
    <span className="ms-2 inline-block whitespace-nowrap rounded border border-current px-1.5 py-px align-middle text-[10px] font-semibold opacity-80">
      {ts('product.saveUpTo', 'Save up to {{pct}}%', { pct })}
    </span>
  );
}
