/** No-code TEXT styling, shared by block Style (`settings.style`, scope 'b') and the section "Text style" (`settings.textStyle`, scope 's').
 *  Every key is optional; unset = the theme's own look. The key list and the ranges exist in 3 places that MUST stay equal:
 *  this file, the editor `TextStylePanel` (`OnlineStore/builder/TextStylePanel.tsx`) and the API (`TEXT_STYLE_*` in `section-settings.validator.ts`).
 *  Ranges are deliberately wide (the seller can type any value inside them); the slider shows a smaller comfortable range. */

import { loadAllWeights } from '@/utils/googleFonts';

export const TEXT_STYLE_NUMS: Record<string, [number, number]> = {
  textSize: [1, 2000], textSizeMobile: [1, 2000], fontWeight: [1, 1000], italic: [0, 60],
  letterSpacing: [-50, 500], lineHeight: [0, 20], wordSpacing: [-50, 500],
  decorationThickness: [0, 50], underlineOffset: [-20, 100],
  textShadowX: [-200, 200], textShadowY: [-200, 200], textShadowBlur: [0, 400],
  textStrokeWidth: [0, 50], textGradAngle: [0, 360], textOpacity: [0, 100], textIndent: [-500, 1000],
};
export const TEXT_STYLE_ENUMS: Record<string, string[]> = {
  textTransform: ['none', 'uppercase', 'lowercase', 'capitalize'],
  textDecoration: ['none', 'underline', 'line-through', 'overline', 'underline line-through'],
  decorationStyle: ['solid', 'dotted', 'dashed', 'wavy', 'double'],
  textWrap: ['balance', 'pretty', 'nowrap'],
};
export const TEXT_STYLE_COLORS = ['decorationColor', 'textShadowColor', 'textStrokeColor', 'textGradFrom', 'textGradTo'];
export const TEXT_STYLE_BOOLS = ['smallCaps'];
/** A font family name: letters, digits, spaces and hyphens only (it is put inside quotes in CSS and in a Google Fonts URL). */
export const FONT_FAMILY_RE = /^[A-Za-z0-9][A-Za-z0-9 \-]{0,59}$/;


export const ensureGoogleFont = loadAllWeights;

type Scope = 'b' | 's';
/** Elements a SECTION-level text style reaches (cards and own-surface panels keep their look, like the other section text options). */
const SECTION_TEXT = ':is(h1,h2,h3,h4,h5,h6,p,li,blockquote,span,a,dd,dt,figcaption,label,small,td,th):not(article *,[data-sx-surface] *,button *)';

/** [class, declarations]; the same declarations are emitted for the block, section and heading scopes. */
const DEFS: [string, string][] = [
    ['ts-tsz', 'font-size:var(--ts-tsz)!important'],
    ['ts-fw', 'font-weight:var(--ts-fw)!important'],
    ['ts-fi', 'font-style:var(--ts-fi)!important'],
    ['ts-ls', 'letter-spacing:var(--ts-ls)!important'],
    ['ts-lh', 'line-height:var(--ts-lh)!important'],
    ['ts-wsp', 'word-spacing:var(--ts-wsp)!important'],
    ['ts-tt', 'text-transform:var(--ts-tt)!important'],
    ['ts-td', 'text-decoration-line:var(--ts-td)!important;text-decoration-style:var(--ts-tds,solid)!important;text-decoration-color:var(--ts-tdc,currentColor)!important;text-decoration-thickness:var(--ts-tdt,auto)!important;text-underline-offset:var(--ts-tdo,auto)!important'],
    ['ts-ff', 'font-family:var(--ts-ff)!important'],
    ['ts-sh', 'text-shadow:var(--ts-sh)!important'],
    ['ts-st', '-webkit-text-stroke:var(--ts-stw) var(--ts-stc)!important;paint-order:stroke fill'],
    ['ts-op', 'opacity:var(--ts-op)!important'],
    ['ts-wr', 'text-wrap:var(--ts-wr)!important'],
    ['ts-in', 'text-indent:var(--ts-in)!important'],
    ['ts-sc', 'font-variant-caps:small-caps!important'],
];

function rules(): string {
  const defs = DEFS;
  let css = '';
  for (const [cls, decl] of defs) {
    // block scope is more specific (4 classes) so a block always beats the section it sits in
    css += `.${cls}.ts-b.ts-b.ts-b,.${cls}.ts-b.ts-b.ts-b *{${decl}}`;
    css += `.${cls}.ts-s ${SECTION_TEXT}{${decl}}`;
  }
  // gradient text: the gradient is painted on the element, every text inside turns transparent so it shows through
  css += '.ts-gr.ts-b,.ts-gr.ts-s :is(h1,h2,h3,h4,h5,h6,p,span){background-image:linear-gradient(var(--ts-gra,90deg),var(--ts-grf),var(--ts-grt));-webkit-background-clip:text;background-clip:text}';
  css += '.ts-gr.ts-b,.ts-gr.ts-b *,.ts-gr.ts-s :is(h1,h2,h3,h4,h5,h6,p,span){-webkit-text-fill-color:transparent!important;color:transparent!important}';
  // phone size
  css += '@media (max-width:749px){.ts-tszm.ts-b.ts-b.ts-b,.ts-tszm.ts-b.ts-b.ts-b *{font-size:var(--ts-tszm)!important}.ts-tszm.ts-s ' + SECTION_TEXT + '{font-size:var(--ts-tszm)!important}}';
  return css;
}
/** Headings only (h1-h4 outside cards): the section's "Heading style" (`settings.headingStyle`). Own `th-*` classes and `--th-*` vars so it never clashes with the section Text style. */
const HEAD_SEL = ':is(h1,h2,h3,h4):not(article *,[data-sx-surface] *,button *)';
function headRules(): string {
  let css = '';
  for (const [cls, decl] of DEFS) css += `.${cls.replace('ts-', 'th-')}.th-h ${HEAD_SEL}{${decl.replace(/--ts-/g, '--th-')}}`;
  css += `.th-gr.th-h ${HEAD_SEL}{background-image:linear-gradient(var(--th-gra,90deg),var(--th-grf),var(--th-grt));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent!important;color:transparent!important}`;
  css += `@media (max-width:749px){.th-tszm.th-h ${HEAD_SEL}{font-size:var(--th-tszm)!important}}`;
  return css;
}
export const TEXT_STYLE_CSS = rules() + headRules();

export interface TextStyleResult { classes: string[]; vars: Record<string, string> }

/** `weight` may be an old named weight or a number 1-1000. */
const NAMED_WEIGHT: Record<string, string> = { normal: '400', medium: '500', semibold: '600', bold: '700', black: '900' };
export function weightValue(v: unknown): string | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return String(Math.max(1, Math.min(1000, Math.round(v))));
  return typeof v === 'string' ? NAMED_WEIGHT[v] : undefined;
}

export function textStyle(raw: unknown, scope: Scope, opts: { weight?: boolean } = {}): TextStyleResult {
  const out: TextStyleResult = { classes: [], vars: {} };
  if (!raw || typeof raw !== 'object') return out;
  const s = raw as Record<string, unknown>;
  const n = (k: string): number | undefined => {
    const v = s[k]; const r = TEXT_STYLE_NUMS[k];
    return typeof v === 'number' && Number.isFinite(v) && r ? Math.max(r[0], Math.min(r[1], v)) : undefined;
  };
  const hex = (k: string) => (typeof s[k] === 'string' && /^#[0-9a-fA-F]{6}$/.test(s[k] as string) ? (s[k] as string) : undefined);
  const en = (k: string) => (typeof s[k] === 'string' && TEXT_STYLE_ENUMS[k]?.includes(s[k] as string) ? (s[k] as string) : undefined);
  const add = (cls: string, vars: Record<string, string> = {}) => { out.classes.push(cls); Object.assign(out.vars, vars); };
  out.classes.push(scope === 'b' ? 'ts-b' : 'ts-s');

  const size = n('textSize'); if (size !== undefined && size > 0) add('ts-tsz', { '--ts-tsz': `${size}px` });
  const sizeM = n('textSizeMobile'); if (sizeM !== undefined && sizeM > 0) add('ts-tszm', { '--ts-tszm': `${sizeM}px` });
  // block scope: named weights stay with the older `bs-fw` rule in blockStyle.ts; here only the number form (and every form for sections)
  if (opts.weight !== false) { const w = typeof s.fontWeight === 'number' || scope === 's' ? weightValue(s.fontWeight) : undefined; if (w) add('ts-fw', { '--ts-fw': w }); }
  const it = n('italic'); if (it !== undefined) add('ts-fi', { '--ts-fi': it === 0 ? 'normal' : `oblique ${it}deg` });
  const ls = n('letterSpacing'); if (ls !== undefined) add('ts-ls', { '--ts-ls': `${ls}px` });
  const lh = n('lineHeight'); if (lh !== undefined && lh > 0) add('ts-lh', { '--ts-lh': String(lh) });
  const ws = n('wordSpacing'); if (ws !== undefined) add('ts-wsp', { '--ts-wsp': `${ws}px` });
  const tt = en('textTransform'); if (tt) add('ts-tt', { '--ts-tt': tt });
  const td = en('textDecoration');
  if (td) {
    const v: Record<string, string> = { '--ts-td': td };
    const st = en('decorationStyle'); if (st) v['--ts-tds'] = st;
    const dc = hex('decorationColor'); if (dc) v['--ts-tdc'] = dc;
    const dt = n('decorationThickness'); if (dt) v['--ts-tdt'] = `${dt}px`;
    const dof = n('underlineOffset'); if (dof !== undefined) v['--ts-tdo'] = `${dof}px`;
    add('ts-td', v);
  }
  const ff = typeof s.fontFamily === 'string' && FONT_FAMILY_RE.test(s.fontFamily) ? s.fontFamily : undefined;
  if (ff) { ensureGoogleFont(ff); add('ts-ff', { '--ts-ff': `"${ff}",system-ui,sans-serif` }); }
  const sx = n('textShadowX'), sy = n('textShadowY'), sb = n('textShadowBlur'), sc = hex('textShadowColor');
  if (sx !== undefined || sy !== undefined || sb !== undefined || sc) add('ts-sh', { '--ts-sh': `${sx ?? 0}px ${sy ?? 2}px ${sb ?? 6}px ${sc ?? 'rgba(0,0,0,.35)'}` });
  const stw = n('textStrokeWidth'); if (stw) add('ts-st', { '--ts-stw': `${stw}px`, '--ts-stc': hex('textStrokeColor') ?? 'currentColor' });
  const gf = hex('textGradFrom'), gt = hex('textGradTo');
  if (gf && gt) add('ts-gr', { '--ts-grf': gf, '--ts-grt': gt, '--ts-gra': `${n('textGradAngle') ?? 90}deg` });
  const op = n('textOpacity'); if (op !== undefined && op < 100) add('ts-op', { '--ts-op': String(op / 100) });
  const wr = en('textWrap'); if (wr) add('ts-wr', { '--ts-wr': wr === 'nowrap' ? 'nowrap' : wr });
  const ind = n('textIndent'); if (ind) add('ts-in', { '--ts-in': `${ind}px` });
  if (s.smallCaps === true) add('ts-sc');
  // only the scope marker and nothing else = nothing to apply
  if (out.classes.length === 1) return { classes: [], vars: {} };
  return out;
}

/** Heading style: the same options as the section Text style, but only headings are touched. */
export function headingStyle(raw: unknown): TextStyleResult {
  const r = textStyle(raw, 's');
  if (!r.classes.length) return r;
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(r.vars)) vars[k.replace('--ts-', '--th-')] = v;
  return { classes: r.classes.map(c => (c === 'ts-s' ? 'th-h' : c.replace(/^ts-/, 'th-'))), vars };
}
