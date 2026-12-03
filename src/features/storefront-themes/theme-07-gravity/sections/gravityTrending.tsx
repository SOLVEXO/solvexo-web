/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useLocalize } from '@/hooks/useLocalize';
import { useLoad } from '../../core/pageHooks';
import { displayMoney } from '../../core/money';
import { useCartDrawer } from '../../cartDrawerContext';
import { cased } from '../../textCase';
import { GxLink } from './gravityHero';
import '../gravity-home.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');

/** Section heading row used by every Gravity product strip: a light uppercase title and a "VIEW ALL" link whose label slides up on hover. */
export function GxHead({ heading, align = 'left', link, label }: { heading: string; align?: string; link?: any; label?: string }) {
  if (!heading && !link) return null;
  return (
    <div className={`gxh-head is-${align}`}>
      {heading && <h3>{cased('heading', heading)}</h3>}
      {link && (
        <GxLink link={link} className="gxh-viewall"><span><span>{label || ts('pg.view_all', 'View all')}</span><span aria-hidden>{label || ts('pg.view_all', 'View all')}</span></span></GxLink>
      )}
    </div>
  );
}

function TrendCard({ p, badge }: { p: PublicStoreProduct; badge: 'left' | 'right' }) {
  const { store } = useStorefront();
  const localize = useLocalize();
  const { convert, canConvert, currency } = useCurrencyPreference();
  const { addToCart } = useCartContext();
  const { openDrawer, mounted } = useCartDrawer();
  const name = localize.product(p).name;
  const inStock = p.inStock !== false;
  const base = String(store.baseCurrency ?? currency);
  const price = typeof p.defaultVariantPrice === 'number' ? displayMoney({ currency, convert, canConvert }, p.defaultVariantPrice, base, { productId: p._id, variantId: p.variantId }) : '';
  const to = `/product/${handleOf(p)}`;
  const add = async () => {
    if (!p.variantId || !inStock) return;
    const ok = await addToCart(p._id, p.variantId, p.type === 'digital' ? 'digital' : 'physical', 1);
    if (ok && mounted) openDrawer();
  };
  const off = p.compareAtPrice && p.defaultVariantPrice && p.compareAtPrice > p.defaultVariantPrice ? Math.round((1 - p.defaultVariantPrice / p.compareAtPrice) * 100) : 0;
  return (
    <article className={`gxt-card ${inStock ? '' : 'is-out'}`}>
      <Link to={to} className="gxt-media" aria-label={name}>
        {p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span className="gxt-noimg" />}
        {!inStock ? <span className={`gxt-badge is-${badge}`}>{ts('pg.sold_out', 'Sold out')}</span>
          : off > 0 ? <span className={`gxt-badge is-${badge} is-light`}>{off}% {ts('gv.off', 'OFF')}</span> : null}
        <span className="gxt-title">{cased('product', name)}</span>
      </Link>
      <div className="gxt-foot">
        <button type="button" className="gxt-add" onClick={p.variantId ? add : undefined} disabled={!inStock} aria-label={ts('ld.addToCart', 'Add to cart')}>
          <span className="gxt-add-ico"><ArrowUpRight size={18} aria-hidden /></span>
          <span className="gxt-add-txt">{ts('ld.addToCart', 'Add to cart')}</span>
        </button>
        <span className="gxt-price">{price}</span>
      </div>
    </article>
  );
}

/** Trending: five tall cards in a row; the hovered card grows and its add-to-cart button opens up. Cards come from one collection (or the newest products). */
export function GravityTrending({ settings }: { settings: Record<string, any> }) {
  const { store } = useStorefront();
  const collectionId = text(settings.collection?.collectionId) || text(settings.collection?.collectionSlug);
  const limit = Math.min(8, Math.max(2, Math.round(Number(settings.limit)) || 5));
  const { data } = useLoad(
    () => apiGetPublicStoreProducts(store.storeId, { limit, sort: 'trending', ...(collectionId ? { collectionId } : {}) }).then(r => r.data?.products ?? []),
    [store.storeId, limit, collectionId],
    `products:${store.storeId}:trending:${collectionId}:${limit}`,
  );
  if (data && data.length === 0) return null;
  const viewAll = settings.showViewAll === 'no' ? undefined : (settings.collection ?? { linkType: 'collection' });
  const badge = settings.badgePosition === 'right' ? 'right' : 'left';
  return (
    <section className="gxh-sec gxt" style={{ ['--gxt-h' as string]: `${Math.min(900, Math.max(300, Number(settings.cardHeight) || 740))}px`, paddingTop: Number(settings.spacingTop ?? 30), paddingBottom: Number(settings.spacingBottom ?? 100) }}>
      <div className="gxh-wrap">
        <GxHead heading={text(settings.heading) || 'TRENDING // NOW'} align={String(settings.headingAlign || 'left')} link={viewAll} />
        <div className="gxt-row">
          {data === null
            ? Array.from({ length: limit }, (_, i) => <div key={i} className="gxt-card gxt-skel" />)
            : data.map(p => <TrendCard key={p._id} p={p} badge={badge} />)}
        </div>
      </div>
    </section>
  );
}
