/**
 * Colour schemes every theme ships with (Shopify-style: a section picks one and is painted in it).
 * Pure data, so both the theme manifests (editor picker) and the storefront section renderers can import it without cycles.
 * Ids are fixed (`<theme>-scheme-N`) so a saved section keeps pointing at the same look. A seller's own saved schemes come after these.
 * Gravity has its own richer set (`theme-07-gravity/gravitySchemes.ts`).
 */
export interface BuiltInScheme {
  id: string;
  name: string;
  bgColor: string;
  textColor: string;
  primaryColor: string;
  mutedColor?: string | null;
  borderColor?: string | null;
  saleColor?: string | null;
  extra?: Record<string, string> | null;
}

/** [name, background, text, button/accent] */
type Row = [string, string, string, string];

function set(prefix: string, rows: Row[]): BuiltInScheme[] {
  return rows.map(([name, bg, text, primary], i) => ({ id: `${prefix}-scheme-${i + 1}`, name, bgColor: bg, textColor: text, primaryColor: primary, mutedColor: null, borderColor: null, saleColor: null }));
}

export const BUILT_IN_SCHEMES: Record<string, BuiltInScheme[]> = {
  'theme-03-fashion': set('fx', [
    ['Light', '#FFFFFF', '#09090B', '#09090B'],
    ['Soft grey', '#F4F4F5', '#09090B', '#09090B'],
    ['Dark', '#0B0B0C', '#F4F4F5', '#F4F4F5'],
    ['Ink band', '#09090B', '#FFFFFF', '#FFFFFF'],
    ['Warm sand', '#F5EFE6', '#2B2118', '#7A4B2A'],
  ]),
  'theme-04-tech': set('tx', [
    ['Light', '#FFFFFF', '#020203', '#0156FF'],
    ['Soft blue', '#F2F6FF', '#020203', '#0156FF'],
    ['Midnight', '#0B1020', '#F5F7FF', '#3B82F6'],
    ['Brand blue', '#0156FF', '#FFFFFF', '#FFFFFF'],
    ['Graphite', '#18181B', '#FAFAFA', '#F97316'],
  ]),
  'theme-05-ledup': set('ld', [
    ['Light', '#FAFAFA', '#1C1917', '#4B423B'],
    ['Soft stone', '#F1EEEA', '#1C1917', '#4B423B'],
    ['Dark', '#1C1917', '#F5F5F4', '#D4A373'],
    ['Brown band', '#4B423B', '#FFFFFF', '#FFFFFF'],
    ['Sand', '#E8DDD0', '#3B322B', '#4B423B'],
  ]),
  'theme-06-freshcart': set('fc', [
    ['Light', '#FFFFFF', '#1F2937', '#16A34A'],
    ['Soft green', '#F0FDF4', '#1F2937', '#16A34A'],
    ['Dark green', '#0F2A1A', '#ECFDF5', '#4ADE80'],
    ['Brand green', '#15803D', '#FFFFFF', '#FFFFFF'],
    ['Light grey', '#F9FAFB', '#1F2937', '#16A34A'],
  ]),
  'theme-08-service': set('sv', [
    ['Light', '#FBFAF6', '#0B1B3A', '#0B7A5A'],
    ['Soft sand', '#F0EEE6', '#0B1B3A', '#0B7A5A'],
    ['Navy', '#0B1B3A', '#FBFAF6', '#C6F36B'],
    ['Brand green', '#0B7A5A', '#FFFFFF', '#FFFFFF'],
    ['Lime', '#C6F36B', '#0B1B3A', '#0B1B3A'],
  ]),
};

/** The theme's built-in schemes first, then the seller's saved ones (a saved scheme with a built-in id is ignored). */
export function withBuiltInSchemes<T extends { id: string }>(themeId: string | null | undefined, saved: T[] | undefined | null): (BuiltInScheme | T)[] {
  const builtIn = (themeId && BUILT_IN_SCHEMES[themeId]) || [];
  const ids = new Set(builtIn.map(s => s.id));
  return [...builtIn, ...(saved ?? []).filter(s => !ids.has(s.id))];
}
