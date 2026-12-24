import type { Section } from '@/api/services/storefrontTypes';

/**
 * Splits a header or footer section list around the theme's own bar/panel.
 * With a `chrome_bar` marker in the list, sections before it go above the bar and sections after it below.
 * Without one (every store that never reordered) the old `sectionsPosition` rule applies: header = below the bar unless 'above',
 * footer = above the panel unless 'below'.
 */
export function splitAtBar(sections: Section[] | undefined | null, position: string | null | undefined, group: 'header' | 'footer'): { above: Section[]; below: Section[] } {
  const list = sections ?? [];
  const at = list.findIndex((s) => s.type === 'chrome_bar');
  if (at < 0) {
    const below = group === 'header' ? position !== 'above' : position === 'below';
    return below ? { above: [], below: list } : { above: list, below: [] };
  }
  return { above: list.slice(0, at), below: list.slice(at + 1).filter((s) => s.type !== 'chrome_bar') };
}
