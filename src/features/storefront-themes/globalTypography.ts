import type { ThemeSettingsFieldDef } from './themeManifest';

/** Theme Settings -> Typography: global text style for the WHOLE store (weight, spacing, line height, italic, paragraph size).
 *  Shared by every theme's manifest. Values live in `StorefrontColors.themeSettings` as `custom.typo*` (text of a whole number; empty = the theme's own look).
 *  A section's or block's own Text style always wins over these. */
type Slider = { key: string; label: string; min: number; max: number; unit: string; help: string; placeholder?: string };

const SLIDERS: Slider[] = [
  { key: 'typoH1', label: 'Heading 1 size (px)', min: 12, max: 400, unit: 'px', help: 'The biggest heading (usually the page title).' },
  { key: 'typoH2', label: 'Heading 2 size (px)', min: 12, max: 300, unit: 'px', help: 'Section headings.' },
  { key: 'typoH3', label: 'Heading 3 size (px)', min: 10, max: 200, unit: 'px', help: 'Smaller headings inside sections and cards.' },
  { key: 'typoH1m', label: 'Heading 1 size on phone (px)', min: 10, max: 300, unit: 'px', help: 'Empty = same as desktop.' },
  { key: 'typoH2m', label: 'Heading 2 size on phone (px)', min: 10, max: 200, unit: 'px', help: 'Empty = same as desktop.' },
  { key: 'typoH3m', label: 'Heading 3 size on phone (px)', min: 10, max: 150, unit: 'px', help: 'Empty = same as desktop.' },
  { key: 'typoBodyWeight', label: 'Body text boldness', min: 100, max: 900, unit: '', help: '400 = normal, 700 = bold. Any number from 100 to 900 (smooth with variable fonts like Inter).' },
  { key: 'typoHeadingWeight', label: 'Heading boldness', min: 100, max: 900, unit: '', help: 'The same scale for every heading in the store.' },
  { key: 'typoBodySize', label: 'Paragraph text size (px)', min: 8, max: 60, unit: 'px', help: 'Paragraphs and lists. Headings, buttons and prices keep their own size.' },
  { key: 'typoBodyLine', label: 'Body line height (%)', min: 80, max: 300, unit: '%', help: '150 = 1.5 lines. More = airier text.' },
  { key: 'typoHeadingLine', label: 'Heading line height (%)', min: 70, max: 250, unit: '%', help: 'Space between the lines of a heading.' },
  { key: 'typoBodyTrack', label: 'Body letter spacing (1/100 em)', min: -20, max: 100, unit: '', help: '0 = normal. 5 = a little wider, -3 = tighter.' },
  { key: 'typoHeadingTrack', label: 'Heading letter spacing (1/100 em)', min: -20, max: 100, unit: '', help: '0 = normal. Negative = tighter headings.' },
];

const YESNO = [{ value: '', label: 'Theme default' }, { value: 'yes', label: 'Italic' }, { value: 'no', label: 'Upright' }];

export const GLOBAL_TYPOGRAPHY_FIELDS: ThemeSettingsFieldDef[] = [
  ...SLIDERS.map(s => ({
    key: `custom.${s.key}` as const,
    label: s.label,
    group: 'Typography' as const,
    control: { kind: 'number' as const, min: s.min, max: s.max, slider: true, placeholder: 'Theme default' },
    helpText: s.help,
  })),
  { key: 'custom.typoHeadingItalic', label: 'Headings italic', group: 'Typography', control: { kind: 'select', options: YESNO }, helpText: 'Italic or upright for every heading.' },
  { key: 'custom.typoBodyItalic', label: 'Body text italic', group: 'Typography', control: { kind: 'select', options: YESNO }, helpText: 'Italic or upright for paragraphs and lists.' },
];

const num = (v: unknown, min: number, max: number): number | null => {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};

const HEAD = 'h1,h2,h3,h4,h5,h6';
const BODY = 'p,li,dd,blockquote';
const SKIP = ':not([data-sx-surface] *):not(button *)';

/** The store-wide CSS (or '' when nothing is set). Uses !important so it beats a theme's own classes, but a section / block text style is more specific and still wins. */
export function globalTypographyCss(ts: Record<string, unknown> | undefined | null): string {
  if (!ts) return '';
  const lim = (k: string) => SLIDERS.find(s => s.key === k)!;
  const g = (k: string) => { const d = lim(k); return num(ts[k], d.min, d.max); };
  const head: string[] = [];
  const body: string[] = [];
  const hw = g('typoHeadingWeight'); if (hw !== null) head.push(`font-weight:${Math.round(hw)}!important`);
  const hl = g('typoHeadingLine'); if (hl !== null) head.push(`line-height:${hl / 100}!important`);
  const ht = g('typoHeadingTrack'); if (ht !== null) head.push(`letter-spacing:${ht / 100}em!important`);
  if (ts.typoHeadingItalic === 'yes') head.push('font-style:italic!important'); else if (ts.typoHeadingItalic === 'no') head.push('font-style:normal!important');
  const bw = g('typoBodyWeight'); if (bw !== null) body.push(`font-weight:${Math.round(bw)}!important`);
  const bs = g('typoBodySize'); if (bs !== null) body.push(`font-size:${bs}px!important`);
  const bl = g('typoBodyLine'); if (bl !== null) body.push(`line-height:${bl / 100}!important`);
  const bt = g('typoBodyTrack'); if (bt !== null) body.push(`letter-spacing:${bt / 100}em!important`);
  if (ts.typoBodyItalic === 'yes') body.push('font-style:italic!important'); else if (ts.typoBodyItalic === 'no') body.push('font-style:normal!important');
  let css = '';
  for (const lvl of ['H1', 'H2', 'H3'] as const) {
    const d = g(`typo${lvl}`);
    const m = g(`typo${lvl}m`);
    const tag = lvl.toLowerCase();
    if (d !== null) css += `${tag}${SKIP}{font-size:${d}px!important}`;
    if (m !== null) css += `@media(max-width:749px){${tag}${SKIP}{font-size:${m}px!important}}`;
  }
  if (head.length) css += `${HEAD.split(',').map(h => `${h}${SKIP}`).join(',')}{${head.join(';')}}`;
  if (body.length) css += `${BODY.split(',').map(h => `${h}${SKIP}`).join(',')}{${body.join(';')}}`;
  return css;
}
