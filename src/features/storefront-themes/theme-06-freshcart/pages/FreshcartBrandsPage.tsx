import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { apiGetPublicStoreProducts } from '@/api/services/store';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { freshcartTheme as t } from '../theme.config';

/** `/brands` - FreshCart-style grid of the store's vendors (rounded gray tiles, 6-up). */
export function FreshcartBrandsPage() {
  const { store } = useStorefront();
  const [vendors, setVendors] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ac = new AbortController();
    apiGetPublicStoreProducts(store.storeId, { limit: 50 }, ac.signal)
      .then(r => {
        const body = r as unknown as { products?: Array<{ vendor?: string }> } | Array<{ vendor?: string }>;
        const list = Array.isArray(body) ? body : (body.products ?? []);
        const seen = new Set<string>();
        const out: string[] = [];
        for (const p of list) {
          const v = (p.vendor ?? '').trim();
          if (v && !seen.has(v.toLowerCase())) { seen.add(v.toLowerCase()); out.push(v); }
        }
        setVendors(out.sort((a, b) => a.localeCompare(b)));
      })
      .catch(e => { if (e?.name !== 'AbortError') { setError(ts('pg.we_could_not_load_brands', 'We could not load brands.')); setVendors([]); } });
    return () => ac.abort();
  }, [store.storeId]);

  return (
    <div style={{ background: t.colors.bg, fontFamily: t.fonts.body, color: t.colors.ink }}>
      <div className="mx-auto w-full max-w-screen-xl px-4 py-10">
        <h1 className="m-0 mb-8 text-center text-3xl font-bold" style={{ color: t.colors.ink }}>{ts('pg.brands', 'Brands')}</h1>
        {vendors === null ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-full" style={{ background: t.colors.bgAlt }} />)}</div>
        ) : error ? (
          <p className="text-center" style={{ color: t.colors.inkMuted }}>{error}</p>
        ) : vendors.length === 0 ? (
          <p className="text-center" style={{ color: t.colors.inkMuted }}>{ts('pg.no_brands_yet', 'No brands yet.')}</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {vendors.map(v => (
              <Link key={v} to={`/search?q=${encodeURIComponent(v)}`} className="flex aspect-square items-center justify-center rounded-full p-4 text-center text-sm font-semibold no-underline transition hover:scale-105"
                style={{ background: t.colors.bgAlt, color: t.colors.ink }}>
                {v}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}