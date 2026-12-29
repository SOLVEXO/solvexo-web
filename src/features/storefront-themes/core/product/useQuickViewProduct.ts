import { useMemo, useState } from 'react';
import type { ProductVariant } from '@/api/services/marketplace';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { useCartContext } from '@/contexts/CartContext';
import { useCurrencyPreference } from '@/contexts/CurrencyPreferenceContext';
import { useProductById } from '@/hooks/marketplace/useProductById';
import { useLocalize } from '@/hooks/useLocalize';
import { displayMoney, saleInfo } from '../money';
import { useCartDrawer } from '../../cartDrawerContext';
import { clampQty, qtyRuleHint, resolveQtyRules } from '../../sellingRules';
import { stockState, variantCanBuy, variantMaxQty } from '../../variantAvailability';
import { useProductPickerSettings } from './pickerSettings';
import { buildOptionValues } from './variantOptions';

/** Everything a quick view pop-up needs (data, chosen variant, quantity, add to cart). Each theme draws its own window. */
export function useQuickViewProduct(slug: string, onClose: () => void) {
  const { store } = useStorefront();
  const { addToCart, adding } = useCartContext();
  const { openDrawer, mounted: drawerMounted } = useCartDrawer();
  const { currency, convert, canConvert, fixedPriceFor } = useCurrencyPreference();
  const localize = useLocalize();
  const { detail, loading, error, refetch } = useProductById(slug);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const picker = useProductPickerSettings(store.storeId, detail?.product.templateKey);
  const [qty, setQty] = useState(1);

  const variants = useMemo(() => detail?.variants ?? [], [detail?.variants]);
  const optionNames = useMemo(() => Array.from(new Set(variants.flatMap(v => (v.options ?? []).map(o => o.name)))), [variants]);
  const variant: ProductVariant | null = useMemo(() => {
    if (!variants.length) return null;
    const exact = variants.find(v => optionNames.every(n => !picked[n] || v.options?.find(o => o.name === n)?.value === picked[n]));
    return exact ?? detail?.defaultVariant ?? variants[0];
  }, [variants, optionNames, picked, detail?.defaultVariant]);

  const state = { loading, error, refetch, detail };
  if (!detail || !variant) return { ...state, view: null };

  const isDigital = detail.product.type === 'digital' || detail.product.productType === 'digital';
  const base = String(variant.currency ?? store.baseCurrency ?? currency);
  const ref = { productId: detail.product._id, variantId: variant._id };
  const show = (n: number, compare = false) => displayMoney({ currency, convert, canConvert }, n, base, { ...ref, compare });
  const max = variantMaxQty(variant, isDigital);
  const rules = resolveQtyRules(detail.product, Number.isFinite(max) ? max : 999);
  const safeQty = clampQty(qty, rules);
  const sale = saleInfo({ currency, convert, canConvert, fixedPriceFor }, variant.price, variant.compareAtPrice, base, ref);
  const add = async () => {
    const ok = await addToCart(detail.product._id, variant._id, isDigital ? 'digital' : 'physical', safeQty);
    if (!ok) return;
    onClose();
    if (drawerMounted) openDrawer();
  };

  return {
    ...state,
    view: {
      product: localize.product(detail.product),
      image: variant.images?.find(Boolean) ?? detail.product.images?.[0],
      isDigital,
      price: show(variant.price),
      compare: sale.onSale ? show(sale.compareAmount, true) : null,
      options: optionNames.map(name => ({
        name,
        current: variant.options?.find(o => o.name === name)?.value,
        values: buildOptionValues(variants, variant, name, isDigital, detail.product.optionSwatches),
        pick: (value: string) => { setPicked(p => ({ ...p, [name]: value })); setQty(1); },
      })),
      picker,
      stock: stockState(variant, isDigital, store.lowStockThreshold),
      canBuy: variantCanBuy(variant, isDigital),
      qty: safeQty,
      qtyHint: qtyRuleHint(rules),
      less: safeQty > rules.min ? () => setQty(safeQty - rules.step) : null,
      more: safeQty + rules.step <= rules.max ? () => setQty(safeQty + rules.step) : null,
      adding: adding === variant._id,
      add,
    },
  };
}
