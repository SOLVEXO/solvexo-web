import { makeProductPreview } from '../../../core/product/digitalPreview';
import { techTheme as t } from '../../theme.config';

/** Tech: a ruled spec panel with numbered pages. */
export const TechPreview = makeProductPreview(() => ({
  box: { className: 'my-3 p-3', style: { border: `1px solid ${t.colors.border}`, borderRadius: t.cardRadiusPx } },
  heading: { className: 'mt-0 mb-3 pb-2 text-sm font-semibold uppercase tracking-wider', style: { borderBottom: `1px solid ${t.colors.border}`, color: t.colors.ink } },
  button: { className: 'min-h-11 w-full bg-transparent px-4 text-sm font-semibold', style: { border: `2px solid ${t.colors.accent}`, color: t.colors.accent, borderRadius: t.buttonRadiusPx } },
  list: { className: 'grid grid-cols-3 gap-2' },
  page: { className: 'bg-transparent', style: { border: `1px solid ${t.colors.border}`, borderRadius: t.imageRadiusPx } },
  pageLabel: { className: 'mt-1 block text-center font-mono text-xs', style: { color: t.colors.ink }, format: (n) => String(n).padStart(2, '0') },
}));
