import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { useStorefront, type ResolvedStorefrontNavItem } from '@/features/storefront/StorefrontContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { displayMoney } from '../../core/money';
import { GravityDrawer } from '../ui/GravityDrawer';
import { gravityCfg } from '../gravitySettings';

/** The search drawer: one underlined field, quick links from the menu, and live results after 300ms of typing. */
export function GravitySearchPanel({ open, onClose, suggestions }: { open: boolean; onClose: () => void; suggestions: ResolvedStorefrontNavItem[] }) {
  const { store } = useStorefront();
  const { convert, canConvert, currency } = useCurrencyPreference();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicStoreProduct[] | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const [popular, setPopular] = useState<PublicStoreProduct[]>([]);
  useEffect(() => {
    if (!open || !gravityCfg.search.productsShow || popular.length > 0) return;
    let off = false;
    apiGetPublicStoreProducts(store.storeId, { sort: 'best_selling', limit: 4 })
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
  return (
    <GravityDrawer open={open} onClose={onClose} title={ts('nav.search', 'Search')}>
      <form onSubmit={submit} role="search" className="gx-search-form">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={ts('gv.searchPlaceholder', 'Search for products')} aria-label={ts('nav.search', 'Search')} autoComplete="off" />
        <button type="submit" aria-label={ts('nav.search', 'Search')}><ArrowUpRight size={22} aria-hidden /></button>
      </form>

      {results === null && gravityCfg.search.keywordsShow && (gravityCfg.search.keywords.length > 0 || suggestions.length > 0) && (
        <>
        <p className="gx-search-h">{gravityCfg.search.keywordsHeading}</p>
        <div className="gx-search-chips">
          {gravityCfg.search.keywords.length > 0 && gravityCfg.search.keywords.map(k => <Link key={k} to={`/search?q=${encodeURIComponent(k)}`} onClick={onClose}>{k}</Link>)}
          {gravityCfg.search.keywords.length === 0 && suggestions.slice(0, 8).map(s => (s.link.to
            ? <Link key={s.id} to={s.link.to} onClick={onClose}>{s.label}</Link>
            : <a key={s.id} href={s.link.href}>{s.label}</a>))}
        </div>
        </>
      )}

      {results === null && gravityCfg.search.productsShow && popular.length > 0 && (
        <>
          <p className="gx-search-h">{gravityCfg.search.productsHeading}</p>
          <ul className="gx-search-res">
            {popular.map(p => (
              <li key={p._id}>
                <Link to={`/product/${handleOf(p)}`} onClick={onClose}>
                  {p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span style={{ width: 64, height: 86, background: '#f5f5f5' }} />}
                  <span><b>{p.name}</b><small>{typeof p.defaultVariantPrice === 'number' ? displayMoney({ currency, convert, canConvert }, p.defaultVariantPrice, base, { productId: p._id, variantId: p.variantId }) : ''}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {busy && <p style={{ marginTop: 18, color: '#6b6b6b', fontSize: 14 }}>{ts('common.loading', 'Loading')}…</p>}
      {!busy && results && results.length === 0 && <p style={{ marginTop: 18, fontSize: 14 }}>{ts('gv.noResults', 'No results found.')}</p>}
      {!busy && results && results.length > 0 && (
        <>
          <ul className="gx-search-res">
            {results.map(p => (
              <li key={p._id}>
                <Link to={`/product/${handleOf(p)}`} onClick={onClose}>
                  {p.images?.[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span style={{ width: 64, height: 86, background: '#f5f5f5' }} />}
                  <span><b>{p.name}</b><small>{typeof p.defaultVariantPrice === 'number' ? displayMoney({ currency, convert, canConvert }, p.defaultVariantPrice, base, { productId: p._id, variantId: p.variantId }) : ''}</small></span>
                </Link>
              </li>
            ))}
          </ul>
          <Link to={`/search?q=${encodeURIComponent(query.trim())}`} onClick={onClose} className="gx-search-all" style={{ display: 'inline-block', marginTop: 22, fontSize: 14, color: '#252525', textDecoration: 'underline', textUnderlineOffset: 4 }}>
            {ts('gv.viewAllResults', 'View all results')}
          </Link>
        </>
      )}
    </GravityDrawer>
  );
}
