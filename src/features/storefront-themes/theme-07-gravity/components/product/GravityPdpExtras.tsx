import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { apiGetProductById } from '@/api/services/marketplace';
import { visibleFooterBlocks } from '../../../navigation/headerOptions';
import { PaymentBadges } from '../nav/FooterParts';
import { scrollRootRef } from '@/utils/scrollRoot';
import { gravityCfg } from '../../gravitySettings';
import { GravityProductCard } from '../GravityProductCard';
import { gravityTheme as t } from '../../theme.config';
import '../../gravity-product.css';

/** "Secure checkout with" + the payment icons the store shows in its footer (nothing when the store has none). */
export function GravityPaymentRow() {
  const { theme } = useStorefront();
  const cfg = gravityCfg.pdp;
  const icons = visibleFooterBlocks(theme?.footer).filter(b => b.type === 'footer_payment_icons').flatMap(b => (Array.isArray(b.settings?.icons) ? (b.settings.icons as string[]) : []));
  if (!cfg.payment || icons.length === 0) return null;
  return (
    <div className="gxp-pay">
      <p>{cfg.paymentHeading}</p>
      <PaymentBadges icons={[...new Set(icons)]} tokens={{ fontFamily: t.fonts.body, color: '#252525', muted: '#252525', fontSize: '12px' }} border="#e6e6e6" />
    </div>
  );
}

/** "Hurry! Offer ends in" with a live d/h/m/s count down to the date the seller set in Theme settings. Hidden once it ends. */
export function GravityPdpCountdown() {
  const cfg = gravityCfg.pdp;
  const end = cfg.countdownEnd;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!cfg.countdown || !end) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [cfg.countdown, end]);
  if (!cfg.countdown || !end) return null;
  const left = Math.max(0, end - now);
  if (left === 0) return null;
  const parts = [
    [Math.floor(left / 86_400_000), ts('gv.days', 'Days')],
    [Math.floor(left / 3_600_000) % 24, ts('gv.hours', 'Hours')],
    [Math.floor(left / 60_000) % 60, ts('gv.minutes', 'Min')],
    [Math.floor(left / 1000) % 60, ts('gv.seconds', 'Sec')],
  ] as const;
  return (
    <div className="gxp-cd" role="timer" aria-label={cfg.countdownHeading}>
      <p>{cfg.countdownHeading}</p>
      <div>{parts.map(([n, label]) => <span key={label}><b>{String(n).padStart(2, '0')}</b><i>{label}</i></span>)}</div>
    </div>
  );
}

/** Gift wrap tick box (Theme settings -> Gift wrapping). The wrap product is added to the cart together with the product. */
export function GravityGiftWrapBox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const g = gravityCfg.giftWrap;
  if (!g.enabled || !g.productHandle) return null;
  return (
    <label className="gxp-wrap">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>{ts('gv.giftWrap', 'Add gift wrapping')}</span>
    </label>
  );
}

/** Adds the seller's gift wrap product (first variant) to the cart; failures never block the main add. */
export async function addGiftWrapProduct(addToCart: (productId: string, variantId: string, type: 'physical' | 'digital', qty: number) => Promise<boolean>, storeId: string): Promise<void> {
  const handle = gravityCfg.giftWrap.productHandle;
  if (!handle) return;
  try {
    const r = await apiGetProductById(handle, storeId) as { data?: { product?: { _id: string }; variants?: { _id: string }[] } };
    const productId = r.data?.product?._id;
    const variantId = r.data?.variants?.[0]?._id;
    if (productId && variantId) await addToCart(productId, variantId, 'physical', 1);
  } catch { /* the wrap is optional */ }
}

/** Bottom-right card (full width bar on phones) that appears once the real buy box has scrolled out of view. */
export function GravityStickyAtc({ targetId, image, title, price, variantLabel, disabled, busy, label, onAdd }: {
  targetId: string; image?: string; title: string; price: ReactNode; variantLabel?: string; disabled: boolean; busy: boolean; label: string; onAdd: () => void;
}) {
  const [show, setShow] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    if (!gravityCfg.pdp.sticky) return;
    const root = scrollRootRef.current;
    const check = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (!el) return;
        const r = el.getBoundingClientRect();
        setShow(r.bottom < 0 || r.top > window.innerHeight * 3);
      });
    };
    const target: HTMLElement | Window = root ?? window;
    target.addEventListener('scroll', check, { passive: true });
    check();
    return () => { target.removeEventListener('scroll', check); cancelAnimationFrame(raf.current); };
  }, [targetId]);
  if (!gravityCfg.pdp.sticky) return null;
  return (
    <div className={`gxp-sticky ${show ? 'is-on' : ''}`} aria-hidden={!show}>
      {image && <img src={image} alt={title} />}
      <div className="gxp-sticky-txt">
        <b>{title}</b>
        {variantLabel && <small>{variantLabel}</small>}
        <span>{price}</span>
      </div>
      <button type="button" className="gxl-btn" disabled={disabled || busy} tabIndex={show ? 0 : -1} onClick={onAdd}>{label}</button>
    </div>
  );
}

const RV_KEY = (storeId: string) => `sx_recently_viewed_${storeId}`;

/** "Recently viewed": the other products this browser opened in this store (read from the same list every theme writes). */
export function GravityRecentlyViewed({ currentId }: { currentId: string }) {
  const { store } = useStorefront();
  const { currency } = useCurrencyPreference();
  const [items, setItems] = useState<PublicStoreProduct[]>([]);
  useEffect(() => {
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem(RV_KEY(store.storeId)) ?? '[]'); } catch { ids = []; }
    ids = Array.isArray(ids) ? ids.filter(id => id !== currentId).slice(0, 8) : [];
    if (ids.length === 0) return;
    let off = false;
    apiGetPublicStoreProducts(store.storeId, { ids, limit: 8 })
      .then(r => { if (!off) setItems((r.data?.products ?? []).filter(p => p._id !== currentId).slice(0, 4)); })
      .catch(() => { if (!off) setItems([]); });
    return () => { off = true; };
  }, [store.storeId, currentId]);
  if (items.length === 0) return null;
  return (
    <section className="gxh-sec" style={{ paddingTop: 40, paddingBottom: 40 }}>
      <div className="gxh-head"><h3 style={{ textTransform: 'none' }}>{ts('gv.recentlyViewed', 'Recently viewed')}</h3></div>
      <div className="gxfc-grid" style={{ ['--gxfc-cols' as string]: 4, ['--gxfc-mob' as string]: 2 }}>
        {items.map(p => <GravityProductCard key={p._id} product={p} currency={currency} panel="glass" />)}
      </div>
      <p style={{ display: 'none' }}><Link to="/">.</Link></p>
    </section>
  );
}
