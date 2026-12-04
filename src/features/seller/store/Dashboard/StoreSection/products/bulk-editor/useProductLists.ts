import { useCallback, useEffect, useState } from 'react';
import { apiGetStoreCategoryTree } from '@/api/services/categories';
import { apiListCollections } from '@/api/services/collections';
import { apiListSuppliers } from '@/api/services/purchaseOrders';
import { apiListShippingProfiles } from '@/api/services/shipping';

/**
 * The store's REAL lists behind the product form's dropdowns, loaded once for the bulk grid so every
 * cell can offer an actual choice instead of free text. The import matches all of them by NAME.
 * A list the person may not read (staff without the permission) simply comes back empty.
 */
export interface ProductLists {
  loading: boolean;
  /** Top-level categories with their subcategory names. */
  categories: { id: string; name: string; children: string[] }[];
  /** Manual collections only (a product joins automatic ones by their rules). */
  collections: string[];
  suppliers: string[];
  /** Custom shipping profiles (the General profile is the default and is not listed). */
  shippingProfiles: string[];
  reload: () => void;
}

const EMPTY = { categories: [], collections: [], suppliers: [], shippingProfiles: [] } as const;

export function useProductLists(storeId: string): ProductLists {
  const [data, setData] = useState<Omit<ProductLists, 'loading' | 'reload'>>({ ...EMPTY, categories: [], collections: [], suppliers: [], shippingProfiles: [] });
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiGetStoreCategoryTree(storeId).then(r => r.data ?? []).catch(() => []),
      apiListCollections(storeId).then(r => r.data ?? []).catch(() => []),
      apiListSuppliers(storeId).then(r => r.data ?? []).catch(() => []),
      apiListShippingProfiles(storeId).then(r => r.data?.profiles ?? []).catch(() => []),
    ]).then(([tree, cols, sups, profiles]) => {
      if (cancelled) return;
      setData({
        categories: tree.map(c => ({ id: c._id, name: c.name, children: (c.children ?? []).map(x => x.name) })),
        collections: cols.filter(c => c.type === 'manual').map(c => c.name),
        suppliers: sups.filter(s => s.status !== 'archived').map(s => s.name),
        shippingProfiles: profiles.filter(p => !p.isGeneral).map(p => p.name),
      });
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [storeId, tick]);

  const reload = useCallback(() => { setLoading(true); setTick(t => t + 1); }, []);
  return { loading, ...data, reload };
}
