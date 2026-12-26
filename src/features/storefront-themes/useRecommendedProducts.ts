import { useEffect, useRef, useState } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { apiGetPublicStoreProducts, type PublicStoreProduct } from '@/api/services/store';
import { dropSsr, peekSsr, wantSsr } from '@/utils/ssrData';
import { useProductPage } from './productContext';

export type RecommendationSource = 'related' | 'complementary' | 'category' | 'collection' | 'manual';
const SOURCES: readonly RecommendationSource[] = ['related', 'complementary', 'category', 'collection', 'manual'];

const list = (r: { data?: { products?: PublicStoreProduct[] } }) => r.data?.products ?? [];

interface Query {
  source: RecommendationSource; productId?: string; categoryId?: string; subCategoryId?: string; limit: number;
  ids: string[]; onlyPicks?: boolean; settingsCategoryId?: string; settingsCollectionId?: string;
}

/** The products one recommendations section shows (already without the viewed product, at most `limit`). */
export async function fetchRecommended(storeId: string, q: Query): Promise<PublicStoreProduct[]> {
  const { source, productId, categoryId, subCategoryId, limit, ids, settingsCategoryId, settingsCollectionId } = q;
  const final = (rows: PublicStoreProduct[]) => rows.filter(p => p._id !== productId).slice(0, limit);
  // Like Shopify, a recommendation that cannot be bought is not shown.
  if (source === 'complementary') {
    if (ids.length === 0) return [];
    return final(list(await apiGetPublicStoreProducts(storeId, { ids, limit: ids.length, availability: 'in_stock' })));
  }
  if (source === 'manual') {
    if (ids.length === 0) return [];
    return final(list(await apiGetPublicStoreProducts(storeId, { ids, limit: ids.length })));
  }
  if (source === 'category') {
    if (!settingsCategoryId) return [];
    return final(list(await apiGetPublicStoreProducts(storeId, { categoryId: settingsCategoryId, limit: limit + 1, sort: 'newest' })));
  }
  if (source === 'collection') {
    if (!settingsCollectionId) return [];
    return final(list(await apiGetPublicStoreProducts(storeId, { collectionId: settingsCollectionId, limit: limit + 1, sort: 'newest' })));
  }
  // related: the seller's picks first; then (unless "only my picks") the own subcategory, then the wider main category.
  let rows: PublicStoreProduct[] = [];
  const add = async (params: Parameters<typeof apiGetPublicStoreProducts>[1]) => {
    const more = list(await apiGetPublicStoreProducts(storeId, { availability: 'in_stock', ...params }));
    const have = new Set(rows.map(p => p._id));
    rows = [...rows, ...more.filter(p => p._id !== productId && !have.has(p._id))];
  };
  if (ids.length) await add({ ids, limit: ids.length });
  if (q.onlyPicks) return final(rows);
  if (rows.length < limit) await add({ categoryId: subCategoryId ?? categoryId, limit: limit + 1, sort: 'best_selling' });
  if (rows.length < limit && subCategoryId && categoryId && categoryId !== subCategoryId) await add({ categoryId, limit: limit + 1, sort: 'best_selling' });
  return final(rows);
}

/**
 * Products for a "Product Recommendations" (`related_products`) section — one implementation shared by every theme.
 *  related        same subcategory as the viewed product, topped up from its main category
 *  complementary  the products the seller picked on that product's own edit page
 *  category / collection / manual   the same fixed list on every page
 * `related` and `complementary` need a product page; the other three work anywhere.
 * Returns `null` while loading (or when there is nothing to show / not applicable) and a list otherwise.
 * A server-rendered page carries the list, so it is already in the first HTML and the browser's first render makes no request.
 */
export function useRecommendedProducts(settings: Record<string, any>): { items: PublicStoreProduct[] | null; applicable: boolean } { // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored section JSON
  const { store } = useStorefront();
  const product = useProductPage();
  const limit = Math.min(12, Math.max(2, Number(settings.limit) || 4));
  const source: RecommendationSource = SOURCES.find(x => x === settings.source) ?? 'related';
  const productId = product?.productId;
  const categoryId = product?.categoryId ?? undefined;
  const subCategoryId = product?.subCategoryId ?? undefined;
  const picked = (source === 'manual' ? settings.productIds : source === 'complementary' ? product?.complementaryProductIds : source === 'related' ? product?.relatedProductIds : undefined) as string[] | undefined;
  const onlyPicks = source === 'related' && product?.relatedMode === 'manual';
  const pickedKey = (picked ?? []).join(',');
  const needsProduct = source === 'related' || source === 'complementary';
  const applicable = !needsProduct || !!productId;
  // The seller may pick several (comma-joined for the API); the older single id still works.
  const joinIds = (list: unknown, one: unknown): string | undefined => {
    const ids = (Array.isArray(list) ? list : []).filter((x): x is string => typeof x === 'string' && !!x.trim());
    return ids.length ? ids.join(',') : (typeof one === 'string' && one ? one : undefined);
  };
  const settingsCategoryId = joinIds(settings.categoryIds, settings.categoryId);
  const settingsCollectionId = joinIds(settings.collectionIds, settings.collectionId);

  const query: Query = { source, productId, categoryId, subCategoryId, limit, ids: pickedKey ? pickedKey.split(',') : [], onlyPicks, settingsCategoryId, settingsCollectionId };
  const ssrKey = `recs:${store.storeId}:${JSON.stringify([source, productId ?? '', categoryId ?? '', subCategoryId ?? '', limit, pickedKey, settingsCategoryId ?? '', settingsCollectionId ?? '', onlyPicks])}`;
  const [seeded] = useState(() => peekSsr<PublicStoreProduct[]>(ssrKey));
  const skipFirst = useRef(seeded !== undefined);
  const [items, setItems] = useState<PublicStoreProduct[] | null>(seeded ?? null);
  // Server collecting pass: ask for the list (no effect runs on the server).
  if (seeded === undefined && applicable) wantSsr(ssrKey, () => fetchRecommended(store.storeId, query));

  useEffect(() => {
    if (needsProduct && !productId) return;
    if (skipFirst.current) { skipFirst.current = false; dropSsr(ssrKey); return; }
    let off = false;
    fetchRecommended(store.storeId, query)
      .then(rows => { if (!off) setItems(rows); })
      .catch(() => { if (!off) setItems([]); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.storeId, source, productId, categoryId, subCategoryId, limit, pickedKey, onlyPicks, settingsCategoryId, settingsCollectionId, needsProduct]);

  return { items: applicable ? items : null, applicable };
}
