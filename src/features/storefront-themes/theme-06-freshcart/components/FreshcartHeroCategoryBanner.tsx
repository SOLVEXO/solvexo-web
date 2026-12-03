import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import { usePublicCollections } from '../../core/hooks/usePublicLists';

interface Tab { id: string; name: string; href: string; image?: string }

/** FreshCart (theme-1) CategorySlider: a 6-up grid of category image cards with a centered serif name. */
export function FreshcartHeroCategoryBanner({ activeCategory }: { activeCategory?: string }) {
  const { store } = useStorefront();
  const { pathname } = useLocation();
  const { tree } = useStoreCategoryTree(store.storeId);
  const collections = usePublicCollections(store.storeId);

  const tabs = useMemo<Tab[]>(() => {
    if (tree.length > 0) return tree.slice(0, 12).map(c => ({ id: c._id, name: c.name, href: `/category/${c.slug || c._id}`, image: (c as { image?: string }).image }));
    return collections.slice(0, 12).map(c => ({ id: c._id, name: c.name, href: `/collections/${c.slug || c._id}`, image: (c as { image?: string }).image }));
  }, [tree, collections]);

  if (tabs.length === 0) return null;

  return (
    <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {tabs.map(tab => {
        const on = tab.id === activeCategory || pathname.endsWith(`/${tab.id}`);
        return (
          <Link key={tab.id} to={tab.href} aria-current={on ? 'page' : undefined} className="p-1 no-underline">
            {tab.image
              ? <img src={tab.image} alt={tab.name} loading="lazy" className="h-[200px] w-full object-cover" />
              : <div className="flex h-[200px] w-full items-center justify-center bg-gray-100 text-gray-400"><span className="text-sm">{tab.name}</span></div>}
            <h3 className="mt-2 text-center text-sm text-gray-900" style={{ fontFamily: 'Georgia, serif' }}>{tab.name}</h3>
          </Link>
        );
      })}
    </div>
  );
}