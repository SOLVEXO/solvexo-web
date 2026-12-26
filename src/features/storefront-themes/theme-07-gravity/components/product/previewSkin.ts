import { makeProductPreview } from '../../../core/product/digitalPreview';
import { gravityTheme as t } from '../../theme.config';

/** Gravity: square, full width pages with large thin numbers. */
export const GravityPreview = makeProductPreview(() => ({
  box: { className: 'my-3 p-3', style: { background: t.colors.bgAlt, color: t.colors.ink } },
  heading: { className: 'mt-0 mb-3 text-2xl font-light' },
  button: { className: 'min-h-12 w-full border-0 px-4 text-sm font-medium uppercase tracking-widest', style: { background: t.colors.dark, color: t.colors.darkInk, borderRadius: 0 } },
  list: { className: 'flex max-h-[70vh] flex-col gap-3 overflow-y-auto' },
  page: { className: 'border-0 bg-white', style: { borderRadius: 0 } },
  pageLabel: { className: 'mt-1 block text-right text-3xl font-light leading-none', format: (n) => String(n).padStart(2, '0') },
}));
