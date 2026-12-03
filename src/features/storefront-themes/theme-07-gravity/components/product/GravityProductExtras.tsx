import { useEffect, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Heart, Ruler } from 'lucide-react';
import { apiGetShippingZones, type ShippingZone } from '@/api/services/shipping';
import { apiGetPublicMetafieldValues } from '@/api/services/metafields';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useWishlistContext } from '@/contexts/WishlistContext';
import { tt } from '@/utils/tStatic';
import { shareTargets } from '../../../core/content/blogUtils';
import { useLoad } from '../../../core/pageHooks';
import { SpecsTable, type PartTokens } from '../../../ProductPageParts';
import { specRows } from '../../../specsLook';
import { baseTheme as t } from '../../theme.base';
import { Dialog } from '../../ui/gravityDialog';
import { GravityDrawer } from '../../ui/GravityDrawer';
import '../../gravity-product.css';

type Settings = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Soft pill used by the small action buttons (wishlist, share, size chart): Gravity's grey pill. */
const pill = (): CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer',
  fontFamily: t.fonts.body, fontSize: 14, fontWeight: 400, color: t.colors.ink, background: t.colors.bgAlt,
  border: `1px solid ${t.colors.border}`, borderRadius: t.buttonRadiusPx, padding: '10px 20px', transition: 'background-color .2s',
});


/** "Buy it now": adds this variant and goes straight to checkout. */
export function GravityBuyNow({ settings, disabled, loading, onBuy }: { settings: Settings; disabled: boolean; loading: boolean; onBuy: () => void }) {
  const { t: tr } = useTranslation('storefront');
  return (
    <button type="button" onClick={onBuy} disabled={disabled || loading} aria-busy={loading || undefined} className="h-12 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
      style={{ background: 'transparent', color: t.colors.accent, border: `1px solid ${t.colors.accent}`, borderRadius: t.buttonRadiusPx, fontFamily: t.fonts.body, fontSize: 15 }}>
      {loading ? tr('common.pleaseWait', 'Please wait…') : str(settings.label) || tr('product.buyNow', 'Buy it now')}
    </button>
  );
}

export function GravityWishlist({ productId, variantId }: { productId: string; variantId?: string | null }) {
  const { t: tr } = useTranslation('storefront');
  const { isWishlisted, toggleWishlist, wishlisting } = useWishlistContext();
  if (!variantId) return null;
  const saved = isWishlisted(productId, variantId);
  const busy = wishlisting === variantId;
  return (
    <button type="button" onClick={() => toggleWishlist(productId, variantId)} disabled={busy} aria-pressed={saved} style={{ ...pill(), opacity: busy ? 0.6 : 1 }}>
      <Heart size={15} fill={saved ? t.colors.danger : 'none'} color={saved ? t.colors.danger : t.colors.ink} aria-hidden />
      {saved ? tr('product.savedToWishlist', 'Saved to wishlist') : tr('product.addToWishlist', 'Add to wishlist')}
    </button>
  );
}

/** This page's address without the hash, carrying the chosen variant so the receiver sees the same option. */
function shareUrl(variantId?: string) {
  const u = new URL(window.location.href);
  u.hash = '';
  if (variantId) u.searchParams.set('variant', variantId);
  return u.toString();
}

/** Share row: the word "Share:" and a round dark link for each network the store has switched on. */
export function GravityShare({ title, image, variantId, settings }: { title: string; image?: string; variantId?: string; settings?: Settings }) {
  const { t: tr } = useTranslation('storefront');
  if (typeof window === 'undefined') return null;
  const glyph: Record<string, string> = { facebook: 'f', x: 'X', pinterest: 'P', whatsapp: 'W', linkedin: 'in', telegram: 'T' };
  const targets = shareTargets(shareUrl(variantId), title, image).filter(x => {
    const own = settings?.[x.key];
    // Gravity shows Facebook, X and Pinterest; the seller can switch another network on in Theme Settings.
    const standard = x.key === 'facebook' || x.key === 'x' || x.key === 'pinterest';
    const on = own === 'show' || (own !== 'hide' && standard && t.share[x.key as keyof typeof t.share] !== false);
    return on && x.key !== 'email';
  });
  if (targets.length === 0) return null;
  return (
    <div className="gxp-share">
      <span>{tr('product.shareLabel', 'Share:')}</span>
      {targets.map(x => <a key={x.key} href={x.href} target="_blank" rel="noopener noreferrer" aria-label={x.label} title={x.label}>{glyph[x.key] ?? x.key[0].toUpperCase()}</a>)}
    </div>
  );
}

export function GravitySku({ sku }: { sku?: string | null }) {
  const { t: tr } = useTranslation('storefront');
  if (!sku) return null;
  return <p className="m-0 text-[13px]" style={{ fontFamily: t.fonts.body, color: t.colors.inkMuted }}>{tr('product.sku', 'SKU')}: <span style={{ color: t.colors.ink }}>{sku}</span></p>;
}

const SPEC_TOKENS: PartTokens = { fonts: { body: t.fonts.body, display: t.fonts.display }, colors: { ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent, bgAlt: t.colors.bgAlt } } as PartTokens;

/** `product_specs` block: the product's public custom fields as a specifications table (nothing while empty or failed). */
export function GravitySpecs({ storeId, productId }: { storeId: string; productId: string }) {
  const { data } = useLoad(() => apiGetPublicMetafieldValues(storeId, 'product', productId).then(r => r.data ?? []), [storeId, productId]);
  const rows = data ? specRows(data) : [];
  if (rows.length === 0) return null;
  return (
    <div>
      <p className="m-0 mb-2.5 text-[16px]" style={{ fontFamily: t.fonts.body, color: t.colors.ink }}>{tt('product.specifications', 'Specifications')}</p>
      <SpecsTable rows={rows} tokens={SPEC_TOKENS} look={t.specs} />
    </div>
  );
}

/** "Collapsible tab" block: a Gravity accordion row (a plus that turns into a minus) that opens to plain text. */
export function GravityCollapsibleTab({ settings }: { settings: Settings }) {
  const { t: tr } = useTranslation('storefront');
  const title = str(settings.title) || tr('product.moreInfo', 'More information');
  const content = str(settings.content);
  if (!content) return null;
  return (
    <div className="gxp-acc" style={{ marginTop: 0, borderTop: 0 }}>
      <details open={settings.openByDefault === true}>
        <summary>{title}</summary>
        <div className="gxp-acc-body" style={{ whiteSpace: 'pre-line' }}>{content}</div>
      </details>
    </div>
  );
}

/** "Size chart" block: a pill that opens a dialog with the seller's text and/or image. */
export function GravitySizeChart({ settings }: { settings: Settings }) {
  const { t: tr } = useTranslation('storefront');
  const [open, setOpen] = useState(false);
  const label = str(settings.label) || tr('product.sizeChart', 'Size chart');
  const title = str(settings.title) || label;
  const content = str(settings.content);
  const imageUrl = /^https:\/\//i.test(str(settings.imageUrl)) ? str(settings.imageUrl) : '';
  if (!content && !imageUrl) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={{ ...pill(), alignSelf: 'flex-start' }}><Ruler size={15} aria-hidden /> {label}</button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)} size="lg">
          {imageUrl && <img src={imageUrl} alt={title} className="h-auto w-full" style={{ borderRadius: t.productCardRadiusPx, marginBottom: content ? 16 : 0 }} />}
          {content && <p className="m-0 whitespace-pre-line text-sm leading-[1.75]" style={{ color: t.colors.inkMuted }}>{content}</p>}
        </Dialog>
      )}
    </>
  );
}

/** "Pickup availability": a grey card ("Pickup available at ...", usually ready in 24 hours) and a "View all stores" button that opens a drawer. Nothing when the item cannot be bought or the store has no pickup. */
export function GravityPickup({ storeId, storeName, settings, available }: { storeId: string; storeName: string; settings: Settings; available: boolean }) {
  const { t: tr } = useTranslation('storefront');
  const { currency } = useCurrencyPreference();
  const [places, setPlaces] = useState<ShippingZone[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!available) return;
    let off = false;
    apiGetShippingZones(storeId, currency)
      .then(r => { if (!off) setPlaces((r.data ?? []).filter(z => z.zoneType === 'pickup' && z.status === 'active' && !z.isDelete)); })
      .catch(() => { if (!off) setPlaces([]); });
    return () => { off = true; };
  }, [storeId, currency, available]);
  if (!available || places.length === 0) return null;
  const heading = str(settings.heading) || tr('product.pickup', 'Pickup');
  const nameOf = (z: ShippingZone) => z.name?.trim() || z.pickupAddress?.trim() || storeName;
  const first = places[0];
  return (
    <div className="gxp-pick" role="group" aria-label={heading}>
      <div>
        <p className="gxp-pick-l"><i aria-hidden /><bdi>{tr('product.pickupAvailable', 'Pickup available at {{place}}', { place: nameOf(first) })}</bdi></p>
        <p className="gxp-pick-s"><bdi>{first.pickupInstructions?.trim() || tr('product.pickupReady', 'Usually ready in 24 hours')}</bdi></p>
      </div>
      <button type="button" className="gxp-pick-btn" onClick={() => setOpen(true)}>{tr('product.viewStores', 'View all stores')}</button>
      <GravityDrawer open={open} onClose={() => setOpen(false)} title={heading}>
        <div className="gv-root gxp-pick-list">
          {places.map(z => (
            <div key={z._id}>
              <p className="gxp-pick-l"><i aria-hidden /><bdi>{nameOf(z)}</bdi></p>
              <p className="gxp-pick-s"><bdi>{z.pickupInstructions?.trim() || tr('product.pickupReady', 'Usually ready in 24 hours')}</bdi></p>
              {z.pickupAddress && z.pickupAddress.trim() !== nameOf(z) && <p className="gxp-pick-a"><bdi>{z.pickupAddress}</bdi></p>}
            </div>
          ))}
        </div>
      </GravityDrawer>
    </div>
  );
}

const TEXT_SIZE: Record<string, string> = { small: '13px', medium: '15px', large: '18px' };

/** "Text" block: a short seller note anywhere in the buy box. */
export function GravityTextBlock({ settings }: { settings: Settings }) {
  const text = str(settings.text).trim();
  if (!text) return null;
  return <p className="m-0 whitespace-pre-line leading-[1.7]" style={{ fontFamily: t.fonts.body, color: t.colors.inkMuted, fontSize: TEXT_SIZE[str(settings.size)] ?? TEXT_SIZE.medium }}><bdi>{text}</bdi></p>;
}
