import { makeProductPreview } from '../../../core/product/digitalPreview';
import { ledupTheme as t } from '../../theme.config';

/** Ledup: an airy white card with a soft shadow and two large pages. */
export const LedupPreview = makeProductPreview(() => ({
  box: { className: 'my-4 bg-white p-5', style: { borderRadius: 24, boxShadow: '0 .1px 20px #e6e3df', color: t.colors.ink } },
  heading: { className: 'mt-0 mb-4 text-xl font-medium' },
  button: { className: 'min-h-12 w-full border-0 px-6 text-sm font-medium', style: { background: t.colors.dark, color: t.colors.darkInk, borderRadius: t.buttonRadiusPx } },
  list: { className: 'grid grid-cols-2 gap-3' },
  page: { className: 'border-0', style: { background: t.colors.bgAlt, borderRadius: t.imageRadiusPx } },
}));
