import { useCallback, useEffect, useId, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Heart, Link2, Mail, Ruler, Share2, Store } from 'lucide-react';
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
import { freshcartTheme } from '../../theme.config';
import { Dialog } from '../../ui/freshcartDialog';

type Settings = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Soft pill used by the small action buttons (wishlist, share, size chart): Freshcart's grey pill. */
const pill = (): CSSProperties => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer',
  fontFamily: t.fonts.body, fontSize: 14, fontWeight: 400, color: t.colors.ink, background: t.colors.bgAlt,
  border: `1px solid ${t.colors.border}`, borderRadius: t.buttonRadiusPx, padding: '10px 20px', transition: 'background-color .2s',
});

const card = (): CSSProperties => ({ background: t.colors.bgAlt, borderRadius: t.productCardRadiusPx, fontFamily: t.fonts.body, color: t.colors.ink });

/** "Buy it now": adds this variant and goes straight to checkout. */
export function FreshcartBuyNow({ settings, disabled, loading, onBuy }: { settings: Settings; disabled: boolean; loading: boolean; onBuy: () => void }) {
  const { t: tr } = useTranslation('storefront');
  return (
    <button type="button" onClick={onBuy} disabled={disabled || loading} aria-busy={loading || undefined} className="h-12 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
      style={{ background: 'transparent', color: t.colors.accent, border: `1px solid ${t.colors.accent}`, borderRadius: t.buttonRadiusPx, fontFamily: t.fonts.body, fontSize: 15 }}>
      {loading ? tr('common.pleaseWait', 'Please wait…') : str(settings.label) || tr('product.buyNow', 'Buy it now')}
    </button>
  );
}

export function FreshcartWishlist({ productId, variantId }: { productId: string; variantId?: string | null }) {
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

function ShareDialog({ url, title, image, settings, onClose }: { url: string; title: string; image?: string; settings?: Settings; onClose: () => void }) {
  const { t: tr } = useTranslation('storefront');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt(tr('pg.copy_this_link', 'Copy this link'), url); }
  };
  const targets = shareTargets(url, title, image).filter(s => {
    const own = settings?.[s.key];
    return own === 'show' || (own !== 'hide' && t.share[s.key as keyof typeof t.share] !== false);
  });
  return (
    <Dialog title={tr('pg.copy_link', 'Copy link')} onClose={onClose}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Link2 size={16} aria-hidden className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2" style={{ color: t.colors.inkMuted }} />
          <input readOnly value={url} dir="ltr" aria-label={tr('pg.copy_link', 'Copy link')} onFocus={e => e.currentTarget.select()} className="h-12 w-full ps-11 pe-4 text-sm"
            style={{ border: `1px solid ${t.colors.border}`, borderRadius: freshcartTheme.fieldRadiusPx, background: t.colors.bgAlt, color: t.colors.ink }} />
        </div>
        <button type="button" onClick={() => void copy()} className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 px-6 text-sm"
          style={{ background: t.colors.accent, color: t.colors.accentInk, border: 0, borderRadius: t.buttonRadiusPx }}>
          {copied && <Check size={14} aria-hidden />}{copied ? tr('product.linkCopied', 'Link copied') : tr('pg.copy', 'Copy')}
        </button>
      </div>
      {targets.length > 0 && (
        <>
          <p className="mb-2 mt-5 text-xs font-medium" style={{ color: t.colors.inkMuted }}>{tr('product.share', 'Share')}</p>
          <div className="flex flex-wrap gap-2">
            {targets.map(s => (
              <a key={s.key} href={s.href} {...(s.key === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })} aria-label={s.label} title={s.label}
                className="inline-flex items-center gap-2 no-underline" style={{ ...pill(), padding: '8px 16px', fontSize: 13 }}>
                {s.key === 'email' ? <Mail size={15} aria-hidden /> : null}{s.label}
              </a>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}

/** Opens the share popup (or the phone's own share sheet). */
export function FreshcartShare({ title, image, variantId, settings }: { title: string; image?: string; variantId?: string; settings?: Settings }) {
  const { t: tr } = useTranslation('storefront');
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const onClick = () => {
    const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator.share({ title, url: shareUrl(variantId) }).catch(() => { /* dismissed */ });
      return;
    }
    setOpen(true);
  };
  return (
    <>
      <button type="button" onClick={onClick} style={pill()} aria-haspopup="dialog"><Share2 size={15} aria-hidden />{tr('product.share', 'Share')}</button>
      {open && <ShareDialog url={shareUrl(variantId)} title={title} image={image} settings={settings} onClose={close} />}
    </>
  );
}

export function FreshcartSku({ sku }: { sku?: string | null }) {
  const { t: tr } = useTranslation('storefront');
  if (!sku) return null;
  return <p className="m-0 text-[13px]" style={{ fontFamily: t.fonts.body, color: t.colors.inkMuted }}>{tr('product.sku', 'SKU')}: <span style={{ color: t.colors.ink }}>{sku}</span></p>;
}

const SPEC_TOKENS: PartTokens = { fonts: { body: t.fonts.body, display: t.fonts.display }, colors: { ink: t.colors.ink, inkMuted: t.colors.inkMuted, border: t.colors.border, accent: t.colors.accent, bgAlt: t.colors.bgAlt } } as PartTokens;

/** `product_specs` block: the product's public custom fields as a specifications table (nothing while empty or failed). */
export function FreshcartSpecs({ storeId, productId }: { storeId: string; productId: string }) {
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

/** "Collapsible tab" block: a title that opens to plain text. */
export function FreshcartCollapsibleTab({ settings }: { settings: Settings }) {
  const { t: tr } = useTranslation('storefront');
  const [open, setOpen] = useState(settings.openByDefault === true);
  const panelId = useId();
  const title = str(settings.title) || tr('product.moreInfo', 'More information');
  const content = str(settings.content);
  if (!content) return null;
  return (
    <div style={card()}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls={panelId}
        className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-5 py-4 text-start text-[15px]" style={{ color: t.colors.ink }}>
        <span>{title}</span>
        <ChevronDown size={16} aria-hidden style={{ color: t.colors.inkMuted, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {open && <div id={panelId} role="region" className="whitespace-pre-line px-5 pb-5 text-sm leading-[1.75]" style={{ color: t.colors.inkMuted }}>{content}</div>}
    </div>
  );
}

/** "Size chart" block: a pill that opens a dialog with the seller's text and/or image. */
export function FreshcartSizeChart({ settings }: { settings: Settings }) {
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

/** "Pickup availability": where the shopper can collect this item, from the store's active Local pickup options. Nothing when the item cannot be bought or there is no pickup. */
export function FreshcartPickup({ storeId, storeName, settings, available }: { storeId: string; storeName: string; settings: Settings; available: boolean }) {
  const { t: tr } = useTranslation('storefront');
  const { currency } = useCurrencyPreference();
  const [places, setPlaces] = useState<ShippingZone[]>([]);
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
  return (
    <div className="flex flex-col gap-3 p-4" style={card()} role="group" aria-label={heading}>
      <p className="m-0 flex items-center gap-2 text-[15px]"><Store size={16} aria-hidden />{heading}</p>
      {places.map(z => {
        const place = z.name?.trim() || z.pickupAddress?.trim() || storeName;
        return (
          <div key={z._id} className="text-sm">
            <p className="m-0"><bdi>{tr('product.pickupAvailable', 'Pickup available at {{place}}', { place })}</bdi></p>
            {z.pickupAddress && z.pickupAddress.trim() !== place && <p className="m-0" style={{ color: t.colors.inkMuted }}><bdi>{z.pickupAddress}</bdi></p>}
            {z.pickupInstructions && <p className="m-0 mt-1" style={{ color: t.colors.inkMuted }}><bdi>{z.pickupInstructions}</bdi></p>}
          </div>
        );
      })}
    </div>
  );
}

const TEXT_SIZE: Record<string, string> = { small: '13px', medium: '15px', large: '18px' };

/** "Text" block: a short seller note anywhere in the buy box. */
export function FreshcartTextBlock({ settings }: { settings: Settings }) {
  const text = str(settings.text).trim();
  if (!text) return null;
  return <p className="m-0 whitespace-pre-line leading-[1.7]" style={{ fontFamily: t.fonts.body, color: t.colors.inkMuted, fontSize: TEXT_SIZE[str(settings.size)] ?? TEXT_SIZE.medium }}><bdi>{text}</bdi></p>;
}
