import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { handleOf } from '@/utils/activeStoreText';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicCollections } from '@/api/services/collections';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useLoad } from '../../core/pageHooks';
import { FreshcartBox, FreshcartError, FreshcartSkeleton } from '../ui/freshcartUi';

/** `/collections`: every collection of the store. */
export function FreshcartCollectionsPage() {
  const { store } = useStorefront();
  // Same wording as the crawler document, so Google and the browser agree (the store's tagline is not a description of this page).
  useStorefrontSeo({ title: ts('nav.collections', 'Collections'), description: `Browse every collection at ${store.name}.` });
  const { data, loading, error, retry } = useLoad(() => apiGetPublicCollections(store.storeId).then(r => r.data ?? []), [store.storeId], `collections:${store.storeId}`);

  return (
    <div className="py-16">
      <FreshcartBox>
        <h1 className="mb-10 text-3xl font-bold tracking-tight text-gray-900 md:text-5xl">{ts('nav.collections', 'Collections')}</h1>
        {loading ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map(i => <FreshcartSkeleton key={i} h={220} />)}</div>
        ) : error ? (
          <FreshcartError message={ts('pg.we_couldn_t_load_this_collection', "We couldn't load this collection.")} onRetry={retry} />
        ) : !data || data.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-gray-50 p-12 text-center text-gray-500">{ts('pg.nothing_here_yet', 'Nothing here yet.')}</div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {data.map(c => (
              <Link key={c._id} to={`/collections/${handleOf(c)}`} className="fc-product-card group flex flex-col justify-between p-8 no-underline">
                <div>
                  {c.image && <div className="mb-5 aspect-[4/3] overflow-hidden rounded-xl bg-gray-50"><img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /></div>}
                  <h2 className="m-0 mb-2 text-xl font-bold text-gray-900">{c.name}</h2>
                  {c.description && <p className="m-0 line-clamp-2 text-sm text-gray-500">{c.description}</p>}
                </div>
                <span className="mt-6 inline-flex items-center gap-2 border-t border-stone-100 pt-4 text-xs font-semibold text-[var(--fc-accent)]">{ts('ld.viewAllProducts', 'View all products')} <ArrowUpRight size={14} aria-hidden /></span>
              </Link>
            ))}
          </div>
        )}
      </FreshcartBox>
    </div>
  );
}
