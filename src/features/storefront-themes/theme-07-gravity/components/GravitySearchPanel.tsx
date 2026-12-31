import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { useStorefront, type ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { usePublicCollections } from '../../core/hooks/usePublicLists';
import { displayMoney } from '../../core/money';
import { GravityDrawer } from '../ui/GravityDrawer';
import { gravityCfg } from '../gravitySettings';

/** The search drawer: one rounded field, quick keywords, and live collections and products after 300ms of typing. */
export function GravitySearchPanel({ open, onClose, suggestions }: { open: boolean; onClose: () => void; suggestions: ResolvedStorefrontNavItem[] }) {
  const { store } = useStorefront();
  const { convert, canConvert, currency } = useCurrencyPreference();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicStoreProduct[] | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const collections = usePublicCollections(store.storeId);
  const [popular, setPopular] = useState<PublicStoreProduct[]>([]);
  useEffect(() => {
    if (!open || !gravityCfg.search.productsShow || popular.length > 0) return;
    let off = false;
    apiGetPublicStoreProducts(store.storeId, { sort: 'best_selling', limit: 3 })
      .then(r => { if (!off) setPopular(r.data?.products ?? []); })
      .catch(() => { /* suggestions are optional */ });
    return () => { off = true; };
  }, [open, store.storeId, popular.length]);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) { setResults(null); setBusy(false); return; }
    const id = ++seq.current;
    setBusy(true);
    const timer = window.setTimeout(() => {
      apiGetPublicStoreProducts(store.storeId, { search: q, limit: 6 })
        .then(r => { if (id === seq.current) { setResults(r.data?.products ?? []); setBusy(false); } })
        .catch(() => { if (id === seq.current) { setResults([]); setBusy(false); } });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, open, store.storeId]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setQuery('');
    onClose();
  };

  const base = String(store.baseCurrency ?? currency);
  const money = (amount: number, p: PublicStoreProduct) => displayMoney({ currency, convert, canConvert }, amount, base, { productId: p._id, variantId: p.variantId });
  const row = (p: PublicStoreProduct) => (
    <li key={p._id}>
      <Link to={`/product/${handleOf(p)}`} onClick={onClose}>
        {p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span className="gx-search-ph" />}
        <span>
          <b>{p.name}</b>
          {typeof p.defaultVariantPrice === 'number' && (
            <span className="gx-search-price">
              {money(p.defaultVariantPrice, p)}
              {typeof p.compareAtPrice === 'number' && p.compareAtPrice > p.defaultVariantPrice && <s>{money(p.compareAtPrice, p)}</s>}
            </span>
          )}
          {results === null && <span className="gx-search-view">{ts('pg.view_product', 'View product')}</span>}
        </span>
      </Link>
    </li>
  );
  // With no keywords typed by the seller, offer the store's collections (menu pages such as FAQs are not searches).
  const keywords = gravityCfg.search.keywords.length > 0
    ? gravityCfg.search.keywords.map(k => ({ key: k, label: k, to: `/search?q=${encodeURIComponent(k)}` }))
    : collections.length > 0
      ? collections.slice(0, 6).map(c => ({ key: c._id, label: c.name, to: `/collections/${handleOf(c)}` }))
      : suggestions.filter(s => s.link.to?.startsWith('/collections/') || s.link.to?.startsWith('/category/')).slice(0, 6).map(s => ({ key: s.id, label: s.label, to: String(s.link.to) }));
  const term = query.trim().toLowerCase();
  const matching = term.length < 2 ? [] : collections.filter(c => c.name.toLowerCase().includes(term)).slice(0, 4);
  return (
    <GravityDrawer open={open} onClose={onClose} title={ts('nav.search', 'Search')}>
      <form onSubmit={submit} role="search" className="gx-search-form">
        <span className="gx-search-field">
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={ts('gv.searchPlaceholder', 'Search for products')} aria-label={ts('nav.search', 'Search')} autoComplete="off" />
          {query && <button type="button" className="gx-search-clear" onClick={() => setQuery('')} aria-label={ts('cart.clear', 'Clear')}><X size={18} aria-hidden /></button>}
        </span>
        <button type="submit" aria-label={ts('nav.search', 'Search')}><Search size={18} aria-hidden /></button>
      </form>

      {results === null && !busy && gravityCfg.search.keywordsShow && keywords.length > 0 && (
        <>
          <p className="gx-search-h">{gravityCfg.search.keywordsHeading}</p>
          <div className="gx-search-chips">
            {keywords.map(k => <Link key={k.key} to={k.to} onClick={onClose}>{k.label}</Link>)}
          </div>
        </>
      )}

      {results === null && !busy && gravityCfg.search.productsShow && popular.length > 0 && (
        <>
          <p className="gx-search-h is-small">{gravityCfg.search.productsHeading}</p>
          <ul className="gx-search-res">{popular.map(row)}</ul>
        </>
      )}

      {matching.length > 0 && (
        <>
          <p className="gx-search-h is-first">{ts('gv.collections', 'Collections')}</p>
          <ul className="gx-search-links">
            {matching.map(c => <li key={c._id}><Link to={`/collections/${handleOf(c)}`} onClick={onClose}>{c.name}</Link></li>)}
          </ul>
        </>
      )}

      {busy && <div className="gx-search-skel" role="status" aria-label={ts('common.loading', 'Loading')}><i /><i /><i /></div>}
      {!busy && results && results.length === 0 && matching.length === 0 && <p style={{ marginTop: 20, fontSize: 14 }}>{ts('gv.noResults', 'No results found.')}</p>}
      {!busy && results && results.length > 0 && (
        <>
          <p className="gx-search-h is-first">{ts('gv.products', 'Products')}</p>
          <ul className="gx-search-res is-live">{results.map(row)}</ul>
        </>
      )}
    </GravityDrawer>
  );
}
