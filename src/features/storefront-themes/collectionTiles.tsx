import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { newTabProps } from '@/features/storefront-themes/linkTarget';
import { Link } from 'react-router-dom';
import type { Block, Section } from '@/api/services/storefrontTypes';
import { usePublicCollectionsOrNull } from './core/hooks/usePublicLists';
import { useStoreCategoryTree } from '@/hooks/store/useStoreCategoryTree';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { handleOf } from '@/utils/activeStoreText';
import { imageFit } from './imageFit';
import { collectionIcon } from './collectionIcons';
import { PreviewBlock } from './previewInspector';

/** One tile of a Collection List, already merged: a picked collection supplies the basics, anything the seller typed on the tile wins. */
export interface CollectionTileData {
  key: string;
  blockId?: string;
  name: string;
  description: string;
  image: string;
  /** Key of a built-in icon (see collectionIcons.ts), or ''. */
  icon: string;
  /** The collection this tile stands for (empty for a tile that is only typed text). */
  collectionId?: string;
  /** Where the image / title go (the collection page). */
  to?: string;
  /** Outside address (web link, email, phone, document) when the seller linked the tile to one. */
  href?: string;
  newTab?: boolean;
  ctaText: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- seller-authored link JSON
  ctaLink?: any;
}

/** Loads the store's collections and merges them with the section's hand-made tiles.
 *  No tiles added = the automatic list (first `limit` collections). Tiles added = exactly those tiles, in order. */
export function useCollectionTiles(section: Section, blocks: Block[]): CollectionTileData[] | null {
  const { store, resolveLink } = useStorefront();
  const items = usePublicCollectionsOrNull(store.storeId);
  const { tree } = useStoreCategoryTree(store.storeId);
  const limit = Math.min(24, Math.max(1, Number(section.settings.limit) || 6));
  const showDesc = section.settings.showDescription === true;
  const flatCats = useMemo(() => tree.flatMap(n => [n, ...(n.children ?? [])]), [tree]);
  return useMemo(() => {
    if (!items) return null;
    const manual = blocks.filter(b => b.type === 'collection_item' && b.enabled !== false);
    const automatic = (): CollectionTileData[] => items.slice(0, limit).map(c => ({
      key: c._id, collectionId: c._id, name: c.name, description: showDesc ? c.description ?? '' : '', image: c.image ?? '', icon: '',
      to: `/collections/${handleOf(c)}`, ctaText: '',
    }));
    if (manual.length === 0) return automatic();
    const out: CollectionTileData[] = [];
    manual.forEach((b, i) => {
      const s = b.settings ?? {};
      const c = s.collectionId ? items.find(x => x._id === s.collectionId) : undefined;
      // A tile can stand for a category instead of a collection.
      const cat = !c && s.categoryId ? flatCats.find(x => x._id === s.categoryId) : undefined;
      const name = String(s.title ?? '').trim() || c?.name || cat?.name || '';
      const image = String(s.imageUrl ?? '').trim() || c?.image || cat?.image || '';
      const icon = String(s.icon ?? '').trim();
      if (!name && !image && !icon) return; // an empty tile (nothing picked, nothing typed) is skipped
      // Where the tile goes: the seller's own link first, then the picked collection, then the picked category.
      const own = s.tileLink && typeof s.tileLink === 'object' && s.tileLink.linkType ? resolveLink(s.tileLink) : null;
      const to = own?.to ?? (own?.href ? undefined : c ? `/collections/${handleOf(c)}` : cat ? `/category/${cat.slug || cat._id}` : undefined);
      out.push({
        key: String(b._id ?? i), blockId: String(b._id ?? i), collectionId: c?._id, name,
        description: String(s.description ?? '').trim() || (showDesc ? c?.description ?? cat?.description ?? '' : ''),
        image, icon, to, href: own?.href, newTab: own?.newTab,
        ctaText: String(s.ctaText ?? '').trim(), ctaLink: s.ctaLink,
      });
    });
    // tiles the seller added but has not filled in yet must not hide every collection: show the automatic list until one is filled
    return out.length === 0 ? automatic() : out;
  }, [items, blocks, limit, showDesc, flatCats, resolveLink]);
}

export interface TileColors { ink: string; inkMuted: string; bg: string; bgAlt: string; border: string; accent: string; accentInk?: string }

function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export interface TileOptions {
  ratio: unknown;
  showDescription: boolean;
  /** 'simple' = image with the name below; otherwise the image carries the arrow chip. */
  simple: boolean;
  center: boolean;
  cardStyle: 'none' | 'bordered' | 'filled';
  buttonStyle: 'solid' | 'outline' | 'link';
  /** 'theme' = the theme's own corner radius; 'circle' = round photo (always square, name centred under it). */
  shape: 'theme' | 'rounded' | 'circle';
}

export function tileOptions(s: Record<string, unknown>): TileOptions {
  const circle = s.imageShape === 'circle';
  return {
    shape: circle ? 'circle' : s.imageShape === 'rounded' ? 'rounded' : 'theme',
    ratio: circle ? 'square' : s.imageRatio,
    showDescription: s.showDescription === true,
    simple: s.tileStyle === 'simple',
    center: circle || s.textAlign === 'center',
    cardStyle: s.cardStyle === 'bordered' || s.cardStyle === 'filled' ? s.cardStyle : 'none',
    buttonStyle: s.buttonStyle === 'outline' || s.buttonStyle === 'link' ? s.buttonStyle : 'solid',
  };
}

/** One Collection List tile, shared by every theme: the theme only passes its colours, fonts, radii and arrow chip. */
export function CollectionTileCard({ tile, colors, fonts, imageRadius: themeImageRadius, buttonRadius, opts, arrow: themeArrow, fallbackClass, onSelect, selected }: {
  /** Set = the tile is a button that picks the collection (the products show under the grid) instead of a link to its page. */
  onSelect?: () => void;
  selected?: boolean;
  tile: CollectionTileData;
  colors: TileColors;
  fonts: { display: string; body: string };
  imageRadius: string | number;
  buttonRadius: string | number;
  opts: TileOptions;
  /** The theme's circular arrow chip, shown on the image in the default tile style. */
  arrow?: ReactNode;
  fallbackClass?: string;
}) {
  const { resolveLink } = useStorefront();
  const [errored, setErrored] = useState(false);
  const circle = opts.shape === 'circle';
  // Seller's "Image shape": circle = fully round, rounded = soft corners, theme = whatever the theme uses.
  const imageRadius: string | number = circle ? '50%' : opts.shape === 'rounded' ? 24 : themeImageRadius;
  const arrow = circle ? undefined : themeArrow; // an arrow chip on a round photo would sit outside the circle
  const fit = imageFit(opts.ratio, '4 / 5');
  const hasImage = !!tile.image && !errored;
  const Icon = collectionIcon(tile.icon);
  const boxed = opts.cardStyle !== 'none';
  const cardStyle: CSSProperties = {
    color: colors.ink, textAlign: opts.center ? 'center' : undefined, height: '100%', minWidth: 0, overflowWrap: 'anywhere',
    display: 'flex', flexDirection: 'column', alignItems: opts.center ? 'center' : 'stretch',
    ...(boxed ? { padding: 16, overflow: 'hidden', borderRadius: circle ? themeImageRadius : imageRadius, background: opts.cardStyle === 'filled' ? colors.bgAlt : 'transparent', border: `1px solid ${colors.border}` } : {}),
  };

  const visual = hasImage ? (
    <div className="relative overflow-hidden" style={{ ...fit.box, width: '100%', background: colors.bgAlt, borderRadius: imageRadius, ...(circle ? { maxWidth: 220, marginInline: 'auto' } : {}) }}>
      <img src={tile.image} alt={tile.name} loading="lazy" onError={() => setErrored(true)} className="transition-transform duration-700 group-hover:scale-105" style={fit.img} />
      {!opts.simple && (tile.to || tile.href) && arrow}
    </div>
  ) : Icon ? (
    <div aria-hidden style={{ width: 56, height: 56, display: 'grid', placeItems: 'center', borderRadius: imageRadius, background: colors.bgAlt, color: colors.accent, marginInline: opts.center ? 'auto' : undefined }}><Icon size={28} /></div>
  ) : tile.blockId ? null : (
    <div className="relative overflow-hidden" style={{ ...fit.box, width: '100%', background: colors.bgAlt, borderRadius: imageRadius, display: 'grid', placeItems: 'center', ...(circle ? { maxWidth: 220, marginInline: 'auto' } : {}) }}>
      <span className={`${fallbackClass ?? ''} p-4 text-center text-2xl`} style={{ color: colors.inkMuted }}>{tile.name}</span>
      {!opts.simple && (tile.to || tile.href) && arrow}
    </div>
  );

  const heading = tile.name && (
    <h3 data-sx-tt className="m-0 mt-4 text-lg font-semibold tracking-tight" style={{ fontFamily: fonts.display, color: colors.ink }}>{tile.name}</h3>
  );
  const top = (
    <>
      {visual}
      {heading}
    </>
  );

  const solidInk = colors.accentInk ?? (luminance(colors.accent) < 0.5 ? '#FFFFFF' : '#09090B');
  const btnBase: CSSProperties = { fontFamily: fonts.body, fontSize: 14, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', cursor: 'pointer' };
  const btnStyle: CSSProperties = opts.buttonStyle === 'link'
    ? { ...btnBase, color: colors.accent, padding: 0 }
    : { ...btnBase, padding: '10px 18px', borderRadius: buttonRadius, border: `1px solid ${colors.accent}`, background: opts.buttonStyle === 'solid' ? colors.accent : 'transparent', color: opts.buttonStyle === 'solid' ? solidInk : colors.accent };
  const target = tile.ctaText ? (tile.ctaLink ? resolveLink(tile.ctaLink) : tile.to ? { to: tile.to } : null) : null;
  const button = tile.ctaText && target && (
    <div style={{ marginTop: 'auto', paddingTop: 16 }}>
      {'to' in target && target.to
        ? <Link to={target.to} {...newTabProps(target)} style={btnStyle}>{tile.ctaText}</Link>
        : <a href={(target as { href?: string }).href ?? '#'} style={btnStyle} {...((target as { newTab?: boolean }).newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{tile.ctaText}</a>}
    </div>
  );

  const body = (
    <>
      {tile.description && (
        <p className="m-0 mt-1.5 text-sm leading-relaxed" style={{ fontFamily: fonts.body, color: colors.inkMuted }}>{tile.description}</p>
      )}
      {button}
    </>
  );

  const picking = !!onSelect && !!tile.collectionId;
  const content = picking
    ? (
      <button type="button" onClick={onSelect} aria-pressed={!!selected} className="group block cursor-pointer border-0 bg-transparent p-0 text-start" style={{ color: colors.ink, width: '100%', font: 'inherit', textAlign: opts.center ? 'center' : undefined }}>
        {top}
        <span className="mt-1.5 block text-sm" style={{ fontFamily: fonts.body, color: selected ? colors.accent : colors.inkMuted, fontWeight: selected ? 600 : 400 }}>
          {selected ? '✓' : '→'}
        </span>
      </button>
    )
    : tile.to
      ? <Link to={tile.to} className="group block no-underline" style={{ color: colors.ink, width: '100%' }}>{top}</Link>
      : tile.href
        ? <a href={tile.href} className="group block no-underline" style={{ color: colors.ink, width: '100%' }} {...(tile.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{top}</a>
        : <div className="group block" style={{ width: '100%' }}>{top}</div>;

  const pickedStyle: CSSProperties = picking && selected
    ? { outline: `2px solid ${colors.accent}`, outlineOffset: 2, ...(boxed ? {} : { borderRadius: imageRadius }) }
    : {};
  const card = <div style={{ ...cardStyle, ...pickedStyle }}>{content}{picking ? null : body}{picking && tile.description ? <p className="m-0 mt-1.5 text-sm leading-relaxed" style={{ fontFamily: fonts.body, color: colors.inkMuted }}>{tile.description}</p> : null}</div>;
  return tile.blockId ? <PreviewBlock blockId={tile.blockId}>{card}</PreviewBlock> : card;
}
