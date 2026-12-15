import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { Block } from '@/api/services/storefrontTypes';
import { PreviewBlock } from './previewInspector';

/**
 * Brand List body shared by every theme (headless layout logic, no theme markup).
 * Each theme passes its OWN defaults (`base`) so a section the seller never touched
 * keeps the look the theme had before these options existed.
 *
 * Settings read (all optional):
 *   layout row | grid | marquee, columns, logoHeight, logoWidth, gap, align,
 *   cellBg theme | transparent | white | dark | custom (+ cellColor), cellBorder, cellRadius,
 *   cardShadow, gridStyle theme | lines | spaced, opacity, hover colour | zoom | lift | none, grayscale,
 *   speedSeconds, direction left | right, pauseOnHover.
 * The same keys exist in the seller editor schema (sectionRegistry.ts `logo_list`).
 */
export interface BrandListBase {
  layout: 'row' | 'grid';
  /** Cell background when the seller leaves "Theme default". undefined = no cell background. */
  cellBg?: string;
  /** Grid cells separated by hairlines (the container paints the lines). */
  dividers?: boolean;
  /** Frame drawn around the whole row / marquee (the theme's own look). */
  frameStyle?: CSSProperties;
  frameClassName?: string;
  /** Default logo height / max width in px (brand strips are a little smaller than a Brand List). */
  height?: number;
  maxWidth?: number;
  /** Corner radius used for the grid frame and cells. */
  radius: string;
  /** Hairline colour for dividers / cell borders. */
  line: string;
  /** Dark cell colour used by the "Dark" background choice. */
  dark?: string;
}

interface Props {
  settings: Record<string, any>;
  blocks: Block[];
  base: BrandListBase;
  /** Wrap an image in the block's link (theme owns link resolution). */
  wrap: (block: Block, img: ReactNode) => ReactNode;
  /** Per-block Style (theme-defined sections). The platform Brand List gets it through PreviewBlock instead. */
  styleCell?: (block: Block, node: ReactElement<{ className?: string; style?: CSSProperties }>) => ReactNode;
}

const num = (v: unknown, d: number, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) && v !== '' && v !== null && v !== undefined ? Math.min(max, Math.max(min, n)) : d;
};
const HEX = /^#[0-9a-f]{3,8}$/i;

export const BRAND_LIST_CSS = `
.sxbl-img{display:block;object-fit:contain;transition:opacity .25s,filter .25s,transform .25s}
.sxbl-gray .sxbl-img{filter:grayscale(1)}
.sxbl-cell:hover .sxbl-img{opacity:1!important}
.sxbl-gray.sxbl-h-colour .sxbl-cell:hover .sxbl-img{filter:none}
.sxbl-h-zoom .sxbl-cell:hover .sxbl-img{transform:scale(1.08)}
.sxbl-h-lift .sxbl-cell{transition:transform .25s,box-shadow .25s}
.sxbl-h-lift .sxbl-cell:hover{transform:translateY(-4px)}
.sxbl-marq{overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)}
.sxbl-track{display:flex;width:max-content;align-items:center;animation:sxbl-run var(--sxbl-speed,30s) linear infinite}
.sxbl-track.sxbl-rev{animation-direction:reverse}
.sxbl-marq.sxbl-pause:hover .sxbl-track{animation-play-state:paused}
@keyframes sxbl-run{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.sxbl-track{animation:none}}
`;

export function BrandListBody({ settings: s, blocks, base, wrap, styleCell }: Props) {
  const items = blocks.filter(b => b.settings?.imageUrl);
  if (items.length === 0) return null;

  const layout = ['row', 'grid', 'marquee'].includes(String(s.layout)) ? String(s.layout) as 'row' | 'grid' | 'marquee' : base.layout;
  const height = num(s.logoHeight, base.height ?? 48, 16, 160);
  const maxW = num(s.logoWidth, base.maxWidth ?? 160, 40, 400);
  const opacityPct = num(s.opacity, s.grayscale === true ? 65 : 100, 20, 100);
  const hover = ['colour', 'zoom', 'lift', 'none'].includes(String(s.hover)) ? String(s.hover) : 'colour';
  const gray = s.grayscale === true;
  const align = s.align === 'left' ? 'flex-start' : s.align === 'right' ? 'flex-end' : 'center';

  // Cell look: "theme" = the theme's own choice.
  const bgChoice = String(s.cellBg || 'theme');
  const custom = typeof s.cellColor === 'string' && HEX.test(s.cellColor) ? s.cellColor : undefined;
  const cellBg = bgChoice === 'transparent' ? 'transparent'
    : bgChoice === 'white' ? '#ffffff'
    : bgChoice === 'dark' ? (base.dark ?? '#111827')
    : bgChoice === 'custom' ? (custom ?? base.cellBg)
    : base.cellBg;
  const wantsBorder = s.cellBorder === true;
  const shadow = s.cardShadow === true;
  const radius = s.cellRadius === undefined || s.cellRadius === '' ? undefined : num(s.cellRadius, 0, 0, 80);
  const dividers = layout === 'grid' && (s.gridStyle === 'lines' ? true : s.gridStyle === 'spaced' ? false : base.dividers === true);
  const gapOverride = s.gap === undefined || s.gap === '' ? undefined : num(s.gap, 24, 0, 120);
  const cols = s.columns === undefined || s.columns === '' ? undefined : num(s.columns, 4, 2, 8);

  // A cell box (padding + background + border) only exists when something asks for it.
  const boxed = layout === 'grid' ? true : (!!cellBg && cellBg !== 'transparent') || wantsBorder || shadow;

  const cellStyle: CSSProperties = {
    display: 'grid', placeItems: 'center',
    ...(boxed ? { padding: layout === 'grid' ? 24 : 16, background: cellBg } : {}),
    ...(wantsBorder && !dividers ? { border: `1px solid ${base.line}` } : {}),
    ...(radius !== undefined && !dividers ? { borderRadius: radius } : !dividers && boxed && layout !== 'grid' ? { borderRadius: 12 } : {}),
    ...(shadow ? { boxShadow: '0 6px 18px rgba(0,0,0,.08)' } : {}),
    ...(layout === 'grid' && dividers ? { height: '100%' } : {}),
  };
  // Dark cells keep the logos visible: nothing else to do, the image itself is untouched.

  const img = (b: Block) => (
    <img className="sxbl-img" src={String(b.settings.imageUrl)} alt={String(b.settings.alt ?? b.settings.title ?? '')} loading="lazy"
      style={{ height, width: 'auto', maxWidth: maxW, opacity: opacityPct / 100 }} />
  );
  const cell = (b: Block, key: string, preview: boolean) => {
    const box = <div className="sxbl-cell" style={cellStyle}>{wrap(b, img(b))}</div>;
    const inner = styleCell ? styleCell(b, box) : box;
    return preview ? <PreviewBlock key={key} blockId={String(b._id ?? key)}>{inner}</PreviewBlock> : <div key={key} aria-hidden>{inner}</div>;
  };

  const root = `sxbl ${gray ? 'sxbl-gray' : ''} sxbl-h-${hover}`;
  const css = <style>{BRAND_LIST_CSS}</style>;

  if (layout === 'marquee') {
    const speed = num(s.speedSeconds, 30, 5, 240);
    const gap = gapOverride ?? 56;
    return (
      <div className={`${root} sxbl-marq ${s.pauseOnHover === false ? '' : 'sxbl-pause'} ${base.frameClassName ?? ''}`} style={{ ...base.frameStyle, ['--sxbl-speed' as string]: `${speed}s` }}>
        {css}
        <div className={`sxbl-track ${s.direction === 'right' ? 'sxbl-rev' : ''}`} style={{ gap }}>
          <div style={{ display: 'flex', alignItems: 'center', gap, paddingInlineEnd: gap }}>{items.map((b, i) => cell(b, `a${i}`, true))}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap, paddingInlineEnd: gap }} aria-hidden>{items.map((b, i) => cell(b, `b${i}`, false))}</div>
        </div>
      </div>
    );
  }

  if (layout === 'grid') {
    const template = cols ? `repeat(${cols}, minmax(0, 1fr))` : 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))';
    const frame: CSSProperties = dividers
      ? { gap: 1, background: base.line, border: `1px solid ${base.line}`, borderRadius: base.radius, overflow: 'hidden' }
      : { gap: gapOverride ?? 24 };
    return (
      <div className={`${root} grid items-stretch`} style={{ gridTemplateColumns: template, ...frame }}>
        {css}
        {items.map((b, i) => cell(b, String(b._id ?? i), true))}
      </div>
    );
  }

  return (
    <div className={`${root} flex flex-wrap items-center ${base.frameClassName ?? ''}`}
      style={{ gap: '32px 56px', ...base.frameStyle, ...(s.align === 'left' || s.align === 'center' || s.align === 'right' ? { justifyContent: align } : base.frameStyle?.justifyContent ? {} : { justifyContent: 'center' }), ...(gapOverride !== undefined ? { gap: `${gapOverride}px` } : {}) }}>
      {css}
      {items.map((b, i) => cell(b, String(b._id ?? i), true))}
    </div>
  );
}
