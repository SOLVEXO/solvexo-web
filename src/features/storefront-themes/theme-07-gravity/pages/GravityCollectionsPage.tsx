import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicCollections } from '@/api/services/collections';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useLoad } from '../../core/pageHooks';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import { GravityBox, GravityError, GravitySkeleton } from '../ui/gravityUi';
import '../gravity-content.css';

const PER_PAGE = 16;

/** Numbered round pager (dark = current page, arrow for the next one). */
export function GravityPager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="gxl-pager" aria-label={ts('pg.pagination', 'Pagination')}>
      {Array.from({ length: pages }, (_, i) => i + 1).map(n => (
        <button key={n} type="button" className={n === page ? 'is-on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n}</button>
      ))}
      <button type="button" disabled={page >= pages} aria-label={ts('pg.next_page', 'Next page')} onClick={() => onPage(page + 1)}><ChevronRight size={14} aria-hidden /></button>
    </nav>
  );
}

/** `/collections`: a grid of portrait photo tiles, each with a frosted name bar, 16 per page. */
export function GravityCollectionsPage() {
  const { store } = useStorefront();
  const [page, setPage] = useState(1);
  // Same wording as the crawler document, so Google and the browser agree (the store's tagline is not a description of this page).
  useStorefrontSeo({ title: ts('nav.collections', 'Collections'), description: `Browse every collection at ${store.name}.` });
  useGravityPageTitle(ts('nav.collections', 'Collections'));
  const { data, loading, error, retry } = useLoad(() => apiGetPublicCollections(store.storeId).then(r => r.data ?? []), [store.storeId], `collections:${store.storeId}`);
  const pages = data ? Math.max(1, Math.ceil(data.length / PER_PAGE)) : 1;
  const shown = data ? data.slice((page - 1) * PER_PAGE, page * PER_PAGE) : [];

  return (
    <div className="gxl-wrap">
      <GravityBox>
        {loading ? (
          <ul className="gxl-cols">{[0, 1, 2, 3].map(i => <li key={i}><GravitySkeleton h={460} /></li>)}</ul>
        ) : error ? (
          <GravityError message={ts('pg.we_couldn_t_load_this_collection', "We couldn't load this collection.")} onRetry={retry} />
        ) : !data || data.length === 0 ? (
          <div className="gxl-empty">{ts('pg.nothing_here_yet', 'Nothing here yet.')}</div>
        ) : (
          <>
            <ul className="gxl-cols">
              {shown.map(c => (
                <li key={c._id}>
                  <Link to={`/collections/${handleOf(c)}`} className="gxl-col">
                    {c.image ? <img src={c.image} alt="" loading="lazy" decoding="async" /> : <span className="gxl-col-empty" aria-hidden>{c.name.slice(0, 1)}</span>}
                    <span className="gxl-col-name">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <GravityPager page={page} pages={pages} onPage={setPage} />
          </>
        )}
      </GravityBox>
    </div>
  );
}
