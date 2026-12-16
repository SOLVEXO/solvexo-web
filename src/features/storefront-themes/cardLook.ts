/** Section "Cards look": one set of options that restyles every card of a section (product cards, content cards, tiles) without touching the theme.
 *  Stored in `settings.cardLook`; every key optional, unset = the theme's own card. The key list and ranges exist in 3 places that MUST stay equal:
 *  this file, the editor `CardLookPanel` and the API `validateCardLook` (section-settings.validator.ts). */
export const CARD_LOOK_NUMS: Record<string, [number, number]> = {
  borderWidth: [0, 20], radius: [0, 200], shadowX: [-100, 100], shadowY: [-100, 100], shadowBlur: [0, 200], rotate: [-45, 45], padding: [0, 80],
};
export const CARD_LOOK_COLORS = ['bg', 'borderColor', 'shadowColor'];
export const CARD_LOOK_HOVERS = ['none', 'lift', 'straighten', 'zoom', 'glow'];

const T = ':is(.sx-card,.sx-pcard,.sx-tile)';
/** Cards that sit inside another card of the same section are not styled twice. */
export const CARD_LOOK_CSS =
  `.sx-cl ${T}{transition:transform .28s cubic-bezier(.22,.61,.36,1),box-shadow .28s}` +
  `.sx-cl-bg ${T}{background:var(--cl-bg)!important}` +
  `.sx-cl-bw ${T}{border:var(--cl-bw) solid var(--cl-bc,#000)!important}` +
  `.sx-cl-r ${T}{border-radius:var(--cl-r)!important;overflow:hidden}` +
  `.sx-cl-sh ${T}{box-shadow:var(--cl-sh)!important}` +
  `.sx-cl-rot ${T}{transform:rotate(var(--cl-rot))}` +
  `.sx-cl-pad ${T}{padding:var(--cl-pad)!important}` +
  `.sx-cl-h-lift ${T}:hover{transform:translateY(-6px) rotate(var(--cl-rot,0deg))}` +
  `.sx-cl-h-straighten ${T}:hover{transform:rotate(0deg)}` +
  `.sx-cl-h-zoom ${T}:hover{transform:scale(1.03) rotate(var(--cl-rot,0deg))}` +
  `.sx-cl-h-glow ${T}:hover{box-shadow:0 0 32px var(--cl-glow,rgba(0,0,0,.25))!important}`;

export function cardLook(raw: unknown): { classes: string[]; vars: Record<string, string> } {
  const out = { classes: [] as string[], vars: {} as Record<string, string> };
  if (!raw || typeof raw !== 'object') return out;
  const s = raw as Record<string, unknown>;
  const n = (k: string): number | undefined => { const v = s[k]; const r = CARD_LOOK_NUMS[k]; return typeof v === 'number' && Number.isFinite(v) ? Math.max(r[0], Math.min(r[1], v)) : undefined; };
  const c = (k: string) => (typeof s[k] === 'string' && /^#[0-9a-fA-F]{6}$/.test(s[k] as string) ? (s[k] as string) : undefined);
  const add = (cls: string, vars: Record<string, string> = {}) => { out.classes.push(cls); Object.assign(out.vars, vars); };
  const bg = c('bg'); if (bg) add('sx-cl-bg', { '--cl-bg': bg });
  const bw = n('borderWidth'); if (bw) add('sx-cl-bw', { '--cl-bw': `${bw}px`, '--cl-bc': c('borderColor') ?? '#000000' });
  const r = n('radius'); if (r !== undefined) add('sx-cl-r', { '--cl-r': `${r}px` });
  const sx = n('shadowX'), sy = n('shadowY'), sb = n('shadowBlur'), sc = c('shadowColor');
  if (sx !== undefined || sy !== undefined || sb !== undefined || sc) add('sx-cl-sh', { '--cl-sh': `${sx ?? 0}px ${sy ?? 0}px ${sb ?? 0}px ${sc ?? '#000000'}` });
  const rot = n('rotate'); if (rot) add('sx-cl-rot', { '--cl-rot': `${rot}deg` });
  const pad = n('padding'); if (pad !== undefined) add('sx-cl-pad', { '--cl-pad': `${pad}px` });
  const h = typeof s.hover === 'string' && CARD_LOOK_HOVERS.includes(s.hover) && s.hover !== 'none' ? s.hover : undefined;
  if (h) add(`sx-cl-h-${h}`, h === 'glow' ? { '--cl-glow': c('shadowColor') ?? 'rgba(0,0,0,.25)' } : {});
  if (out.classes.length) out.classes.unshift('sx-cl');
  return out;
}
