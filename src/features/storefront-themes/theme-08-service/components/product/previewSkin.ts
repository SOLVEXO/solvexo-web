import { makeProductPreview } from '../../../core/product/digitalPreview';
import { svcTheme as t } from '../../theme.config';

/** Service: a navy panel with the lime action. */
export const SvcPreview = makeProductPreview(() => ({
  box: { className: 'my-4 p-5', style: { background: t.colors.dark, color: t.colors.darkInk, borderRadius: 'var(--sv-r-lg)' } },
  heading: { className: 'mt-0 mb-4 text-lg font-semibold', style: { fontFamily: t.fonts.display, color: t.colors.darkInk } },
  button: { className: 'min-h-12 w-full rounded-full border-0 px-6 text-sm font-bold', style: { background: t.colors.highlight, color: t.colors.highlightInk } },
  list: { className: 'grid grid-cols-3 gap-2' },
  page: { className: 'border-0 bg-white', style: { borderRadius: 'var(--sv-r-sm)' } },
}));
