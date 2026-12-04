/**
 * Gravity's 13 built-in colour schemes (Gravity preset). Every Gravity store has them without any saved data; a seller's
 * own saved schemes are listed after them. Ids are fixed (`gv-scheme-N`) so a section can point at one.
 * `extra` carries the colour roles the platform's 3-colour scheme cannot (secondary background, highlight, buttons, input...).
 */
export interface GravityScheme {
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

/** [background, secondaryBg, heading, text, primaryBtnBg, primaryBtnText, secondaryBtnBg, highlight, link] */
type Row = [string, string, string, string, string, string, string, string, string];

function make(n: number, r: Row): GravityScheme {
  const [bg, secBg, heading, text, pBg, pText, sBg, highlight, link] = r;
  return {
    id: `gv-scheme-${n}`,
    name: `Scheme ${n}`,
    bgColor: bg,
    textColor: text,
    primaryColor: pBg,
    mutedColor: null,
    borderColor: '#E6E6E6',
    saleColor: sBg,
    extra: {
      secondaryBg: secBg,
      heading,
      secondaryHeading: '#FFFFFF',
      secondaryText: '#FFFFFF',
      link,
      linkHover: '#000000',
      shadow: '#000000',
      highlight,
      btnBg: pBg,
      btnText: pText,
      btnBorder: pBg,
      btnHoverBg: pText,
      btnHoverText: pBg,
      btnHoverBorder: pBg,
      btn2Bg: sBg,
      btn2Text: '#FFFFFF',
      btn2HoverBg: '#FFFFFF',
      btn2HoverText: '#000000',
      inputBg: '#F5F5F5',
      inputText: '#000000',
      disabledBg: '#C9C9C9',
      disabledText: '#000000',
      arrowBg: '#FFFFFF',
      arrowIcon: '#000000',
    },
  };
}

const ROWS: Row[] = [
  ['#FFFFFF', '#252525', '#252525', '#000000', '#252525', '#FFFFFF', '#E10600', '#F87239', '#1E1E1E'],
  ['#252525', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#000000', '#252525', '#F87239', '#FFFFFF'],
  ['#000002', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#000002', '#E10600', '#D90909', '#FFFFFF'],
  ['#161515', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#000000', '#E10600', '#D90909', '#000F9F'],
  ['#FFFFFF', '#252525', '#252525', '#FFFFFF', '#252525', '#FFFFFF', '#E10600', '#D90909', '#1E1E1E'],
  ['#FFFFFF', '#282828', '#282828', '#282828', '#717171', '#FFFFFF', '#E10600', '#F87239', '#282828'],
  ['#FFFFFF', '#252525', '#FFFFFF', '#FFFFFF', '#252525', '#FFFFFF', '#FFFFFF', '#F87239', '#FFFFFF'],
  ['#FFFFFF', '#252525', '#131313', '#131313B3', '#252525', '#FFFFFF', '#E10600', '#FFFFFF', '#1E1E1E'],
  ['#252525', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#252525', '#E10600', '#F87239', '#1E1E1E'],
  ['#252525', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#1D1D1D', '#FFFFFF', '#E10600', '#F87239', '#1E1E1E'],
  ['#FFFFFF', '#252525', '#252525', '#000000', '#252525', '#FFFFFF', '#F5F5F5', '#F87239', '#1E1E1E'],
  ['#FFFFFF', '#E6E6E6', '#252525', '#000000', '#252525', '#FFFFFF', '#E10600', '#F87239', '#1E1E1E'],
  ['#F5F5F5', '#252525', '#252525', '#252525', '#252525', '#FFFFFF', '#E10600', '#F87239', '#252525'],
];

export const GRAVITY_BUILT_IN_SCHEMES: GravityScheme[] = ROWS.map((r, i) => make(i + 1, r));

/** Built-ins first, then the seller's saved schemes (a saved scheme with a built-in id never replaces it). */
export function withGravitySchemes<T extends { id: string }>(saved: T[] | undefined | null): (GravityScheme | T)[] {
  const ids = new Set(GRAVITY_BUILT_IN_SCHEMES.map(s => s.id));
  return [...GRAVITY_BUILT_IN_SCHEMES, ...(saved ?? []).filter(s => !ids.has(s.id))];
}

const VAR_MAP: Record<string, string> = {
  secondaryBg: '--gv-secondary-bg',
  heading: '--gv-heading',
  secondaryHeading: '--gv-secondary-heading',
  secondaryText: '--gv-secondary-text',
  link: '--gv-link',
  linkHover: '--gv-link-hover',
  shadow: '--gv-shadow',
  highlight: '--gv-highlight',
  btnBg: '--gv-btn-bg',
  btnText: '--gv-btn-text',
  btnBorder: '--gv-btn-border',
  btnHoverBg: '--gv-btn-hover-bg',
  btnHoverText: '--gv-btn-hover-text',
  btnHoverBorder: '--gv-btn-hover-border',
  btn2Bg: '--gv-btn2-bg',
  btn2Text: '--gv-btn2-text',
  btn2HoverBg: '--gv-btn2-hover-bg',
  btn2HoverText: '--gv-btn2-hover-text',
  inputBg: '--gv-input-bg',
  inputText: '--gv-input-text',
  disabledBg: '--gv-disabled-bg',
  disabledText: '--gv-disabled-text',
  arrowBg: '--gv-arrow-bg',
  arrowIcon: '--gv-arrow-icon',
};

/** CSS variables of one scheme for a section wrapper's inline style; empty when the scheme has none (plain theme look). */
export function schemeCssVars(scheme: { extra?: Record<string, string> | null } | undefined | null): Record<string, string> {
  const out: Record<string, string> = {};
  const extra = scheme?.extra;
  if (!extra) return out;
  for (const [k, v] of Object.entries(extra)) {
    const cssVar = VAR_MAP[k];
    if (cssVar && typeof v === 'string') out[cssVar] = v;
  }
  return out;
}
