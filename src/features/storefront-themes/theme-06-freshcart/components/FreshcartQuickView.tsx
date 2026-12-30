import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { handleOf } from '@/utils/activeStoreText';
import { ts } from '@/utils/tStatic';
import { VendorLink } from '../../core/VendorLink';
import { VariantOptionPicker } from '../../core/product/VariantOptionPicker';
import { useQuickViewProduct } from '../../core/product/useQuickViewProduct';
import { baseTheme } from '../theme.base';
import { freshcartTheme as t } from '../theme.config';
import { FreshcartDialog } from '../ui/freshcartDialog';
import { PillButton } from '../ui/freshcartForm';
import { FreshcartError, FreshcartStock } from '../ui/freshcartUi';

/** Product pop-up opened from a product card: pick options and quantity and add to cart without leaving the list. */
export function FreshcartQuickView({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { loading, error, refetch, view } = useQuickViewProduct(slug, onClose);
  const step = 'grid size-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent disabled:cursor-not-allowed disabled:opacity-40';
  const block = { background: t.colors.bgAlt, borderRadius: t.cardRadiusPx };

  let body;
  if (loading) {
    body = (
      <div aria-busy="true" className="grid gap-6 sm:grid-cols-2">
        <div className="aspect-square animate-pulse" style={block} />
        <div className="flex flex-col gap-3"><div className="h-6 w-3/4 animate-pulse" style={block} /><div className="h-6 w-1/3 animate-pulse" style={block} /><div className="h-24 animate-pulse" style={block} /></div>
      </div>
    );
  } else if (error || !view) {
    body = <FreshcartError message={ts('product.loadError', 'We couldn\'t load this product.')} onRetry={refetch} />;
  } else {
    body = (
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="grid aspect-square place-items-center overflow-hidden" style={block}>
          {view.image && <img src={view.image} alt={view.product.name} className="size-full object-contain p-5" />}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            {view.product.vendor && <p className="m-0 mb-1 text-sm" style={{ color: t.colors.inkMuted }}><VendorLink name={view.product.vendor} /></p>}
            <h3 className="m-0 text-2xl font-medium leading-tight" style={{ fontFamily: t.fonts.display }}>{view.product.name}</h3>
          </div>
          <p className="m-0 flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-medium" style={{ color: view.compare ? t.colors.danger : t.colors.ink }}>{view.price}</span>
            {view.compare && <s className="text-base" style={{ color: t.colors.inkMuted }}>{view.compare}</s>}
          </p>
          {view.options.map(o => (
            <VariantOptionPicker key={o.name} name={o.name} current={o.current} values={o.values} style={view.picker.pickerStyle} shape={view.picker.shape} size={view.picker.size}
              tokens={{ ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, selected: t.colors.accent, selectedInk: '#FFFFFF', bg: t.colors.bg, radius: t.buttonRadiusPx, buttonLook: 'outlined', borderWidth: 1, legendWeight: 500 }}
              soldOutLabel={ts('product.soldOut', 'Sold out')} onPick={o.pick} />
          ))}
          {(!view.isDigital || view.stock === 'sold_out') && <FreshcartStock inStock={view.stock !== 'sold_out'} />}
          <div className="mt-auto flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full" style={{ border: `1px solid ${t.colors.border}` }}>
                <button type="button" aria-label={ts('product.decreaseQty', 'Decrease quantity')} disabled={!view.less} onClick={view.less ?? undefined} className={step} style={{ color: t.colors.ink }}><Minus size={14} aria-hidden /></button>
                <span className="w-8 text-center text-sm" aria-live="polite">{view.qty}</span>
                <button type="button" aria-label={ts('product.increaseQty', 'Increase quantity')} disabled={!view.more} onClick={view.more ?? undefined} className={step} style={{ color: t.colors.ink }}><Plus size={14} aria-hidden /></button>
              </div>
              {view.qtyHint && <span className="text-xs" style={{ color: t.colors.inkMuted }}>{view.qtyHint}</span>}
              <PillButton className="flex-1" loading={view.adding} disabled={!view.canBuy} onClick={view.add}>{view.canBuy ? ts('pg.add_to_cart', 'Add to cart') : ts('product.soldOut', 'Sold out')}</PillButton>
            </div>
            <Link to={`/product/${handleOf(view.product)}`} onClick={onClose} className="text-sm underline" style={{ color: t.colors.accent }}>{ts('pg.view_full_details', 'View full details')}</Link>
          </div>
        </div>
      </div>
    );
  }

  return <FreshcartDialog title={ts('pg.quick_view', 'Quick view')} size={{ compact: 760, standard: 880, large: 1000 }[baseTheme.quickViewSize]} onClose={onClose}>{body}</FreshcartDialog>;
}
