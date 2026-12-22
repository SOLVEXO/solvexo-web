import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minus, Plus, X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import type { ProductVariant } from '@/api/services/marketplace';
import { buildOptionValues } from '../../core/product/variantOptions';
import { sanitizeHtml } from '@/utils/sanitizeHtml';
import '../gravity-product.css';

/** The photos stacked one under the other, each a square with a magnify icon in the corner that opens it large. */
export function GravityMediaStack({ images, alt, altFor, onPick, children }: { images: string[]; alt: string; altFor?: (src: string) => string; onPick?: (i: number) => void; children?: ReactNode }) {
  const [big, setBig] = useState<number | null>(null);
  if (images.length === 0) return <div className="gxp-media"><div className="gxp-photo gxp-photo-empty">{ts('ld.noImage', 'No image')}</div></div>;
  return (
    <div className="gxp-media">
      {children}
      {images.map((src, i) => (
        <div key={src + i} className="gxp-photo">
          <img src={src} alt={altFor ? altFor(src) : i === 0 ? alt : ''} loading={i === 0 ? 'eager' : 'lazy'} />
          <button type="button" className="gxp-zoom" aria-label={ts('product.zoom', 'Zoom image')} onClick={() => { setBig(i); onPick?.(i); }}><Maximize2 size={16} aria-hidden /></button>
        </div>
      ))}
      {big !== null && typeof document !== 'undefined' && createPortal(
        <div className="gv-root gxp-lightbox" role="dialog" aria-modal="true" onClick={() => setBig(null)}>
          <button type="button" className="gxp-lightbox-x" aria-label={ts('common.close', 'Close')} onClick={() => setBig(null)}><X size={22} aria-hidden /></button>
          <img src={images[big]} alt="" onClick={e => e.stopPropagation()} />
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Product description: first lines with an orange "Read more" that opens the rest. */
export function GravityShortText({ html, plain }: { html: string; plain?: string }) {
  const [open, setOpen] = useState(false);
  const body = html ? sanitizeHtml(html) : '';
  if (!body && !plain) return null;
  return (
    <div className="gxp-desc">
      {plain && <p className="gxp-short">{plain}</p>}
      {body && <div className={`gxp-rich ${open ? 'is-open' : ''}`} dangerouslySetInnerHTML={{ __html: body }} />}
      {body && <button type="button" className="gxp-more" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? ts('product.readLess', 'Read less') : ts('product.readMore', 'Read more')}</button>}
    </div>
  );
}

/** One heading per option ("Color: Orange"), then round swatches (the colour or the variant photo) or text chips; sold-out values are faded with a strike. */
export function GravityOptions({ variants, variant, names, isDigital, swatches, onPick }: {
  variants: ProductVariant[]; variant: ProductVariant; names: string[]; isDigital: boolean;
  swatches?: { option: string; value: string; color: string }[]; onPick: (name: string, value: string) => void;
}) {
  return (
    <div className="gxp-options">
      {names.map(name => {
        const current = variant.options?.find(o => o.name === name)?.value;
        const values = buildOptionValues(variants, variant, name, isDigital, swatches);
        const round = values.length > 0 && values.every(v => v.image || v.color);
        return (
          <div key={name} className="gxp-opt" role="group" aria-label={name}>
            <h2 className="gxp-opt-h">{name}: <span>{current}</span></h2>
            <div className="gxp-opt-vals">
              {values.map(v => round ? (
                <button key={v.value} type="button" className={`gxp-swatch ${v.value === current ? 'is-on' : ''} ${v.available ? '' : 'is-out'}`} aria-pressed={v.value === current} aria-label={v.value} title={v.value} onClick={() => onPick(name, v.value)}>
                  {v.image ? <img src={v.image} alt="" /> : <i style={{ background: v.color ?? '#ccc' }} />}
                </button>
              ) : (
                <button key={v.value} type="button" className={`gxp-chip ${v.value === current ? 'is-on' : ''} ${v.available ? '' : 'is-out'}`} aria-pressed={v.value === current} onClick={() => onPick(name, v.value)}>{v.value}</button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Quantity box (minus, number, plus) with the two big buttons side by side: Add to cart and Buy it now. */
export function GravityQtyBuy({ qty, min, max, step, onQty, canBuy, busy, preorder, onAdd, onBuyNow, showBuyNow, soldOut }: {
  qty: number; min: number; max: number; step: number; onQty: (n: number) => void; canBuy: boolean; busy: boolean; preorder: boolean;
  onAdd: () => void; onBuyNow: () => void; showBuyNow: boolean; soldOut: boolean;
}) {
  return (
    <div className="gxp-buy" id="gxp-buy-anchor">
      <div className="gxp-qty-wrap">
        <span className="gxp-qty-label">{ts('product.quantity', 'Quantity')}</span>
        <div className="gxp-qty">
          <button type="button" aria-label={ts('product.decreaseQty', 'Decrease quantity')} disabled={qty <= min} onClick={() => onQty(Math.max(min, qty - step))}><Minus size={14} aria-hidden /></button>
          <span aria-live="polite">{qty}</span>
          <button type="button" aria-label={ts('product.increaseQty', 'Increase quantity')} disabled={qty >= max} onClick={() => onQty(Math.min(max, qty + step))}><Plus size={14} aria-hidden /></button>
        </div>
      </div>
      <div className="gxp-btns">
        <button type="button" className="gxp-add" disabled={!canBuy || busy} onClick={onAdd}>
          {busy ? ts('common.loading', 'Loading') + '…' : soldOut ? ts('product.soldOut', 'Sold out') : preorder ? ts('product.preorder', 'Pre-order') : ts('product.addToCart', 'Add to cart')}
        </button>
        {showBuyNow && <button type="button" className="gxp-now" disabled={!canBuy || busy} onClick={onBuyNow}>{ts('product.buyNow', 'Buy it now')}</button>}
      </div>
    </div>
  );
}
