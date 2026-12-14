import { useMemo } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';

export interface BrowseCategoryRow {
  id: string;
  label: string;
  href: string;
  /** 0 = main category, 1 = subcategory. */
  depth: number;
  count?: number;
  /** The category the shopper is on right now. */
  active: boolean;
}

/** Headless: the store's categories + subcategories as link rows for a listing's filter sidebar.
 *  A main category shows its subcategories only once the shopper is inside it (or one of its children). */
export function useBrowseCategories(categoryId?: string): BrowseCategoryRow[] {
  const { store } = useStorefront();
  const { tree } = useStoreCategoryTree(store.storeId);
  return useMemo(() => {
    const rows: BrowseCategoryRow[] = [];
    const isCurrent = (c: { _id: string; slug?: string }) => !!categoryId && (c._id === categoryId || c.slug === categoryId);
    for (const parent of tree) {
      const inside = isCurrent(parent) || (parent.children ?? []).some(isCurrent);
      rows.push({ id: parent._id, label: parent.name, href: `/category/${parent.slug || parent._id}`, depth: 0, count: parent.productCount, active: isCurrent(parent) });
      if (inside) {
        for (const child of parent.children ?? []) {
          rows.push({ id: child._id, label: child.name, href: `/category/${child.slug || child._id}`, depth: 1, count: child.productCount, active: isCurrent(child) });
        }
      }
    }
    return rows;
  }, [tree, categoryId]);
}
