import { makeProductPreview } from '../../../core/product/digitalPreview';
import { freshcartTheme as t } from '../../theme.config';

/** Freshcart: a store card with a swipeable shelf of pages. */
export const FreshcartPreview = makeProductPreview(() => ({
  box: { className: 'my-3 p-4', style: { border: `1px solid ${t.colors.border}`, borderRadius: t.cardRadiusPx } },
  heading: { className: 'mt-0 mb-3 text-base font-semibold', style: { color: t.colors.ink } },
  button: { className: 'min-h-11 w-full px-4 text-sm font-semibold', style: { background: t.colors.bgAlt, border: `1px solid ${t.colors.accent}`, color: t.colors.accent, borderRadius: t.buttonRadiusPx } },
  list: { className: 'flex snap-x gap-3 overflow-x-auto pb-2 [&>li]:w-[45%]' },
  page: { className: 'bg-transparent', style: { border: `1px solid ${t.colors.border}`, borderRadius: t.imageRadiusPx } },
  pageLabel: { className: 'mt-1 block text-center text-xs', style: { color: t.colors.ink }, format: (n) => `${n}` },
}));
