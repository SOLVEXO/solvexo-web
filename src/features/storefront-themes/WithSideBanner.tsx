import { isPreviewSample } from '@/api/services/previewSample';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { newTabProps } from './linkTarget';
import { useStorefront } from '@/features/storefront/StorefrontContext';

/**
 * Featured Products with an optional banner next to (or above / below) the product grid: a picture, a small label, a heading,
 * a text and up to two buttons. Shared by every theme: a theme passes its own product row through `render`, this adds the
 * banner and takes the banner's columns away from the grid so the cards keep their size.
 *
 * The seller controls position, width, height, colours, text size, alignment, overlay, button look and the phone behaviour.
 * Every setting is optional: an unset one keeps the original look. `look` lets a theme dress the banner in its own radius,
 * button shape and heading font, so the same section looks native in each theme.
 */
type Colors = { ink: string; bgAlt?: string };
/** What a theme lends the banner so it matches the rest of that theme. All optional. */
export type SideBannerLook = {
  /** Corner radius of the banner (a number is px). */
  radius?: string | number;
  /** Corner radius of the buttons (a number is px). */
  buttonRadius?: string | number;
  /** CSS font-family of the heading. */
  font?: string;
  /** Heading weight, default 700. */
  weight?: number;
  /** Upper-case heading and buttons. */
  upper?: boolean;
  /** The theme's own signature for the banner. Every one is only a DEFAULT: whatever the seller sets in the section wins. */
  /** Background and text colour when there is no picture (for example a dark navy or black panel). */
  bg?: string;
  fg?: string;
  /** Inner space around the text, px. */
  pad?: number;
  /** CSS border and shadow of the banner. */
  border?: string;
  shadow?: string;
  /** Default button colours (filled look). */
  buttonBg?: string;
  buttonText?: string;
  /** Small label: plain text, a filled pill, or text with a short line in front. */
  eyebrow?: 'plain' | 'pill' | 'line';
  eyebrowBg?: string;
  eyebrowFg?: string;
  /** CSS font-size of the heading when the seller sets no size, and its letter spacing. */
  headingSize?: string;
  tracking?: string;
  /** Where the text sits when the seller has not chosen. */
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'center' | 'bottom';
  /** Dark layer over a picture, 0-90. */
  overlay?: number;
  /** Minimum height on desktop, px. */
  minHeight?: number;
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- seller-authored section settings
type Settings = Record<string, any>;

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const hex = (v: unknown) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : '');
const whole = (v: unknown, min: number, max: number): number | null => {
  const n = Number(v);
  return v !== undefined && v !== null && v !== '' && Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : null;
};
const px = (v: string | number | undefined, fallback: string) => (typeof v === 'number' ? `${v}px` : v || fallback);
const oneOf = <T extends string>(v: unknown, all: readonly T[], fallback: T): T => (all.includes(v as T) ? (v as T) : fallback);

export function sideBannerOf(settings: Settings) {
  if (settings.sideBannerOn !== true) return null;
  // Only https pictures are ever shown to buyers. The Add-section picker's own made-up sample picture (a data: image) is the one exception, and only while that picker is open.
  const https = (v: unknown): v is string => typeof v === 'string' && (/^https:\/\//i.test(v) || (isPreviewSample() && /^data:image\/svg\+xml/i.test(v)));
  const images = [settings.sideBannerImage, ...(Array.isArray(settings.sideBannerImages) ? settings.sideBannerImages : [])].filter(https).slice(0, 6);
  const image = images[0] ?? '';
  const heading = clean(settings.sideBannerHeading, 80);
  const button = clean(settings.sideBannerButton, 40);
  const eyebrow = clean(settings.sideBannerEyebrow, 60);
  const text = clean(settings.sideBannerText, 240);
  if (!image && !heading && !button && !eyebrow && !text) return null;
  const position = oneOf(settings.sideBannerPosition, ['left', 'right', 'top', 'bottom'] as const, 'left');
  return {
    image, images, heading, button, eyebrow, text, link: settings.sideBannerLink,
    button2: clean(settings.sideBannerButton2, 40), link2: settings.sideBannerLink2,
    position, right: position === 'right',
  };
}

/**
 * The banner's picture(s). One picture sits still; several take turns (slideshow with dots). `full` shows every picture whole,
 * so the banner takes the picture's own shape; `fill` crops it to the banner's box. All pictures share one grid cell, so the
 * banner is as tall as the tallest one and nothing jumps when they change.
 */
function BannerSlides({ images, mode, overlay, overlayColor }: { images: string[]; mode: 'natural' | 'contain' | 'cover'; overlay: number; overlayColor: string }) {
  const full = mode === 'natural';
  const [idx, setIdx] = useState(0);
  const many = images.length > 1;
  useEffect(() => {
    if (!many) return undefined;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;
    const id = window.setInterval(() => setIdx(i => (i + 1) % images.length), 5000);
    return () => window.clearInterval(id);
  }, [many, images.length]);
  const layer: CSSProperties = full ? { display: 'grid', borderRadius: 'inherit', overflow: 'hidden' } : { position: 'absolute', inset: 0, display: 'grid', borderRadius: 'inherit', overflow: 'hidden' };
  return (
    <>
      <div style={layer}>
        {images.map((src, i) => (
          <img key={src + i} src={src} alt="" loading={i === 0 ? 'eager' : 'lazy'}
            style={{ gridArea: '1 / 1', width: '100%', height: full ? 'auto' : '100%', display: 'block', objectFit: full ? undefined : mode, opacity: i === idx ? 1 : 0, transition: 'opacity .6s ease' }} />
        ))}
      </div>
      {overlay > 0 && <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: overlayColor, opacity: overlay / 100 }} />}
      {many && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, zIndex: 3, display: 'flex', justifyContent: 'center', gap: 6 }}>
          {images.map((_, i) => (
            <button key={i} type="button" aria-label={`Picture ${i + 1}`} aria-current={i === idx} onClick={() => setIdx(i)}
              style={{ width: 8, height: 8, borderRadius: 999, border: 0, padding: 0, cursor: 'pointer', background: '#fff', opacity: i === idx ? 1 : .5 }} />
          ))}
        </div>
      )}
    </>
  );
}

export function WithSideBanner({ settings, colors, render, look }: { settings: Settings; colors: Colors; render: (settings: Settings) => ReactNode; look?: SideBannerLook }) {
  const { resolveLink } = useStorefront();
  const tile = sideBannerOf(settings);
  const mobile = oneOf(settings.sideBannerMobile, ['above', 'below', 'hide'] as const, 'above');
  if (!tile) return <>{render(settings)}</>;

  const stacked = tile.position === 'top' || tile.position === 'bottom';
  const total = Math.max(1, Math.min(8, Math.round(Number(settings.columns) || 4)));
  // "Columns" is the number of PRODUCT columns; the banner's width is counted separately, on top of them.
  const span = stacked ? 0 : whole(settings.sideBannerSpan, 1, 6) ?? 1;
  const productCols = total;
  const gridTotal = stacked ? total : total + span;
  const inner = render({ ...settings, columns: productCols });
  const fit = oneOf(settings.sideBannerFit, ['full', 'fill'] as const, 'full');

  const onImage = !!tile.image;
  const fg = hex(settings.sideBannerTextColor) || (onImage ? '#FFFFFF' : look?.fg || colors.ink);
  const bg = hex(settings.sideBannerBg) || look?.bg || colors.bgAlt || '#EEEEEE';
  const radius = whole(settings.sideBannerRadius, 0, 80);
  const gap = whole(settings.sideBannerGap, 0, 120) ?? 24;
  const overlay = whole(settings.sideBannerOverlay, 0, 90) ?? look?.overlay ?? 28;
  const headingSize = whole(settings.sideBannerHeadingSize, 12, 96);
  const textSize = whole(settings.sideBannerTextSize, 10, 40);
  const heightMode = oneOf(settings.sideBannerHeight, ['match', 'picture', 'custom'] as const, 'match');
  const heightPx = heightMode === 'custom' ? whole(settings.sideBannerHeightPx, 120, 1400) : null;
  const align = oneOf(settings.sideBannerAlign, ['left', 'center', 'right'] as const, look?.align ?? 'center');
  const valign = oneOf(settings.sideBannerValign, ['top', 'center', 'bottom'] as const, look?.valign ?? 'bottom');
  const btnStyle = oneOf(settings.sideBannerButtonStyle, ['solid', 'outline', 'link'] as const, 'solid');
  const btnBg = hex(settings.sideBannerButtonBg);
  const btnText = hex(settings.sideBannerButtonText);
  const bannerFirstOnDesktop = tile.position === 'left' || tile.position === 'top';
  const wholeLink = settings.sideBannerWholeLink === true && !!tile.link && !!tile.button;

  const target = tile.button && tile.link ? resolveLink(tile.link) : null;
  const target2 = tile.button2 && tile.link2 ? resolveLink(tile.link2) : null;

  const buttonStyle = (): CSSProperties => {
    const radiusPx = px(look?.buttonRadius, '999px');
    const base: CSSProperties = { display: 'inline-block', fontWeight: 600, borderRadius: radiusPx, textTransform: look?.upper ? 'uppercase' : undefined, letterSpacing: look?.upper ? '.04em' : undefined, lineHeight: 1.2 };
    if (btnStyle === 'link') return { ...base, padding: '4px 0', borderRadius: 0, color: btnText || fg, textDecoration: 'underline', textUnderlineOffset: 4 };
    if (btnStyle === 'outline') return { ...base, padding: '10px 24px', border: `2px solid ${btnBg || fg}`, color: btnText || fg, background: 'transparent' };
    const themed = !!look?.buttonBg;
    return { ...base, padding: '12px 26px', background: btnBg || (themed ? look?.buttonBg : onImage ? '#FFFFFF' : fg === '#FFFFFF' ? '#FFFFFF' : colors.ink), color: btnText || (themed ? look?.buttonText || '#FFFFFF' : onImage || fg === '#FFFFFF' ? '#111111' : '#FFFFFF') };
  };
  const button = (label: string, t: ReturnType<typeof resolveLink> | null) => {
    const el = <span style={buttonStyle()}>{label}</span>;
    if (!t) return el;
    return t.to
      ? <Link to={t.to} {...newTabProps(t)} style={{ textDecoration: 'none', position: 'relative', zIndex: 2 }}>{el}</Link>
      : <a href={t.href ?? '#'} {...newTabProps(t)} style={{ textDecoration: 'none', position: 'relative', zIndex: 2 }}>{el}</a>;
  };

  // 'picture' = the banner is as tall as the picture itself (the whole picture, nothing cropped). 'match' / custom = a box of the
  // products' height (or the seller's own height): the picture then either fits whole inside it or fills it.
  const full = heightMode === 'picture' && tile.images.length > 0;
  const slideMode = full ? 'natural' : fit === 'full' ? 'contain' : 'cover';
  const stickyText = settings.sideBannerStickyText === true && !stacked;
  const bannerClass = [
    'relative',
    full ? '' : 'flex flex-col',
    full ? '' : stacked ? 'min-h-[220px] md:min-h-[260px]' : 'min-h-[320px] md:min-h-[460px]',
    heightPx ? 'md:!h-[var(--sb-h)] md:!min-h-0' : '',
    mobile === 'below' ? 'order-3' : 'order-1',
    bannerFirstOnDesktop ? 'md:order-1' : 'md:order-2',
    mobile === 'hide' ? 'max-md:hidden' : '',
  ].filter(Boolean).join(' ');

  const bannerStyle = {
    borderRadius: radius !== null ? radius : px(look?.radius, '16px'),
    background: bg,
    color: fg,
    ...(look?.border ? { border: look.border } : {}),
    ...(look?.shadow ? { boxShadow: look.shadow } : {}),
    ...(look?.minHeight && !stacked && !heightPx && !full ? { minHeight: look.minHeight } : {}),
    overflow: 'clip',
    alignSelf: heightPx || full ? 'start' : 'stretch',
    ...(heightPx ? { '--sb-h': `${heightPx}px` } : {}),
  } as CSSProperties;
  // The words sit over the picture (full: on top of the whole picture, fill: in the banner's box).
  const contentStyle = {
    position: full ? 'absolute' : 'relative',
    ...(full ? { inset: 0 } : { flex: 1 }),
    zIndex: 2,
    display: 'flex', flexDirection: 'column', gap: 16,
    padding: look?.pad ?? 24,
    alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
    textAlign: align,
    justifyContent: 'flex-start',
    pointerEvents: 'none',
  } as CSSProperties;
  const clickable = { pointerEvents: 'auto' } as CSSProperties;
  const groupStyle = {
    display: 'flex', flexDirection: 'column', gap: 16, maxWidth: '100%',
    alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
    marginTop: valign === 'top' ? 0 : 'auto', marginBottom: valign === 'bottom' ? 0 : 'auto',
    ...(stickyText ? { position: 'sticky', top: 96 } : {}),
  } as CSSProperties;

  const wrapperClass = stacked
    ? 'mx-auto grid items-start md:grid-cols-1'
    : 'mx-auto grid items-start';
  const wrapperStyle = {
    maxWidth: 1320,
    gap,
    ...(stacked ? {} : { ['--sb-cols' as string]: bannerFirstOnDesktop ? `minmax(0,${span}fr) minmax(0,${gridTotal - span}fr)` : `minmax(0,${gridTotal - span}fr) minmax(0,${span}fr)` }),
  } as CSSProperties;

  return (
    <div style={{ padding: '0 24px' }}>
      <style>{`@media (min-width:768px){.sx-sb-side{grid-template-columns:var(--sb-cols)}}`}</style>
      <div className={`${wrapperClass} ${stacked ? '' : 'sx-sb-side'}`} style={wrapperStyle}>
        <div className={bannerClass} style={bannerStyle}>
          {onImage && <BannerSlides images={tile.images} mode={slideMode} overlay={overlay} overlayColor={hex(settings.sideBannerOverlayColor) || '#000000'} />}
          {wholeLink && target && (target.to
            ? <Link to={target.to} {...newTabProps(target)} aria-label={tile.heading || tile.button} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />
            : <a href={target.href ?? '#'} {...newTabProps(target)} aria-label={tile.heading || tile.button} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />)}
          <div style={contentStyle}>
          <div style={groupStyle}>
          {tile.eyebrow && (look?.eyebrow === 'pill'
            ? <p style={{ position: 'relative', margin: 0, display: 'inline-block', padding: '5px 12px', borderRadius: 999, background: look.eyebrowBg || fg, color: look.eyebrowFg || bg, fontSize: 12, fontWeight: 700, unicodeBidi: 'plaintext' }}>{tile.eyebrow}</p>
            : <p style={{ position: 'relative', margin: 0, display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: look?.eyebrowFg || fg, opacity: look?.eyebrowFg ? 1 : .85, unicodeBidi: 'plaintext' }}>
              {look?.eyebrow === 'line' && <span aria-hidden style={{ width: 22, height: 2, background: look.eyebrowFg || fg, flex: 'none' }} />}{tile.eyebrow}
            </p>)}
          {tile.heading && (
            <h3 style={{
              position: 'relative', margin: 0, color: fg, fontSize: headingSize ? `${headingSize}px` : look?.headingSize || 'clamp(22px,2.4vw,32px)', lineHeight: 1.15, letterSpacing: look?.tracking,
              fontWeight: look?.weight ?? 700, fontFamily: look?.font, textTransform: look?.upper ? 'uppercase' : undefined,
              unicodeBidi: 'plaintext', overflowWrap: 'break-word', maxWidth: '100%',
            }}>{tile.heading}</h3>
          )}
          {tile.text && <p style={{ position: 'relative', margin: 0, color: fg, fontSize: textSize ? `${textSize}px` : 15, lineHeight: 1.5, opacity: .92, unicodeBidi: 'plaintext', overflowWrap: 'break-word', maxWidth: '100%' }}>{tile.text}</p>}
          {(tile.button || tile.button2) && (
            <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center', ...clickable }}>
              {tile.button && button(tile.button, target)}
              {tile.button2 && button(tile.button2, target2)}
            </div>
          )}
          </div>
          </div>
        </div>
        <div className={`min-w-0 order-2 ${bannerFirstOnDesktop ? 'md:order-2' : 'md:order-1'}`}>{inner}</div>
      </div>
    </div>
  );
}
