import { useEffect, useState } from 'react';
import { apiGetPublicStoreProducts } from '@/api/services/store';

/** The store's brands (vendors) with product counts, loaded once and only when some mega panel is set to fill itself from them. */
export function useNavVendors(storeId: string, needed: boolean): { value: string; count: number }[] {
  const [vendors, setVendors] = useState<{ value: string; count: number }[]>([]);
  useEffect(() => {
    if (!needed) return;
    let off = false;
    apiGetPublicStoreProducts(storeId, { limit: 1, facets: true })
      .then(r => { if (!off) setVendors((r.data?.facets?.vendors ?? []).slice(0, 100)); })
      .catch(() => { /* the panel just stays empty */ });
    return () => { off = true; };
  }, [storeId, needed]);
  return vendors;
}
