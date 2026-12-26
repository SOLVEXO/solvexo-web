import { makeProductPreview } from '../../../core/product/digitalPreview';
import { fashionTheme as t } from '../../theme.config';

/** Maison: editorial, a quiet pill and a strip of portrait pages. */
export const FashionPreview = makeProductPreview(() => ({
  heading: { className: 'mt-0 mb-3 text-xl font-normal', style: { fontFamily: t.fonts.display, color: t.colors.ink } },
  button: { className: 'min-h-12 w-full rounded-full bg-transparent px-6 text-sm font-medium tracking-wide', style: { border: `1px solid ${t.colors.ink}`, color: t.colors.ink } },
  list: { className: 'flex snap-x gap-3 overflow-x-auto pb-2 [&>li]:w-[62%] sm:[&>li]:w-[42%]' },
  page: { className: 'rounded-2xl border-0', style: { background: t.colors.bgAlt } },
}));
