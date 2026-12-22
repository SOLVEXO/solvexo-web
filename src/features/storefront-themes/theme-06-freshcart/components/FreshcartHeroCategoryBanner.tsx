import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import { usePublicCollections } from '../../core/hooks/usePublicLists';
import { freshcartTheme as t } from '../theme.config';

interface Tab { id: string; name: string; href: string; image?: string }

/** A single scrolling row of category chips (round photo + name); the current one is highlighted in the brand colour. */
export function FreshcartHeroCategoryBanner({ activeCategory }: { activeCategory?: string }) {
  const { store } = useStorefront();
  const { pathname } = useLocation();
  const { tree } = useStoreCategoryTree(store.storeId);
  const collections = usePublicCollections(store.storeId);

  const tabs = useMemo<Tab[]>(() => {
    if (tree.length > 0) return tree.slice(0, 16).map(c => ({ id: c._id, name: c.name, href: `/category/${c.slug || c._id}`, image: (c as { image?: string }).image }));
    return collections.slice(0, 16).map(c => ({ id: c._id, name: c.name, href: `/collections/${c.slug || c._id}`, image: (c as { image?: string }).image }));
  }, [tree, collections]);

  if (tabs.length === 0) return null;

  return (
    <nav aria-label="Categories" className="mx-auto mt-6 w-full max-w-screen-xl px-4">
      <ul className="m-0 flex list-none gap-3 overflow-x-auto p-0 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map(tab => {
          const on = tab.id === activeCategory || pathname.endsWith(`/${tab.id}`);
          return (
            <li key={tab.id} className="shrink-0">
              <Link
                to={tab.href}
                aria-current={on ? 'page' : undefined}
                className="flex items-center gap-2 rounded-full border py-1.5 pe-4 ps-1.5 text-sm font-semibold no-underline transition hover:-translate-y-0.5"
                style={{
                  borderColor: on ? t.colors.accent : t.colors.border,
                  background: on ? t.colors.accent : t.colors.cardBg,
                  color: on ? t.colors.accentInk : t.colors.ink,
                }}
              >
                {tab.image
                  ? <img src={tab.image} alt="" loading="lazy" className="size-9 rounded-full bg-white object-contain" />
                  : <span className="size-9 rounded-full bg-gray-100" aria-hidden />}
                <span>{tab.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
