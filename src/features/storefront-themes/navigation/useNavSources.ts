import { useEffect, useState } from 'react';
import { apiGetPublicStoreFilters, apiGetPublicStoreProducts } from '@/api/services/store';
import { apiGetPublicBrands } from '@/api/services/brands';
import type { NavCatalogSources } from './megaNav';

const NONE: NavCatalogSources = { vendors: [], categories: [] };

/** The store's brands (with product counts) and categories, loaded once and only for what a mega panel is set to fill itself from. */
export function useNavSources(storeId: string, needs: { vendors: boolean; categories: boolean }): NavCatalogSources {
  const [sources, setSources] = useState<NavCatalogSources>(NONE);
  const { vendors: wantVendors, categories: wantCategories } = needs;
  useEffect(() => {
    if (!wantVendors) return;
    let off = false;
    Promise.all([
      apiGetPublicStoreProducts(storeId, { limit: 1, facets: true }),
      apiGetPublicBrands(storeId).catch(() => null), // logos are optional: a brand with none just shows its name
    ])
      .then(([r, b]) => {
        if (off) return;
        const logos = new Map((b?.data ?? []).map(x => [x.nameKey, x.logoUrl]));
        const vendors = (r.data?.facets?.vendors ?? []).slice(0, 100).map(v => ({ ...v, logoUrl: logos.get(v.value.trim().toLowerCase()) ?? null }));
        setSources(s => ({ ...s, vendors }));
      })
      .catch(() => { /* the panel just stays empty */ });
    return () => { off = true; };
  }, [storeId, wantVendors]);
  useEffect(() => {
    if (!wantCategories) return;
    let off = false;
    apiGetPublicStoreFilters(storeId)
      .then(r => { if (!off) setSources(s => ({ ...s, categories: (r.data?.categories ?? []).slice(0, 100) })); })
      .catch(() => { /* the panel just stays empty */ });
    return () => { off = true; };
  }, [storeId, wantCategories]);
  return sources;
}
