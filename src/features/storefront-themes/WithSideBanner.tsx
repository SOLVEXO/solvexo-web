import type { CSSProperties, ReactNode } from 'react';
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
  const image = typeof settings.sideBannerImage === 'string' && /^https:\/\//i.test(settings.sideBannerImage) ? settings.sideBannerImage : '';
  const heading = clean(settings.sideBannerHeading, 80);
  const button = clean(settings.sideBannerButton, 40);
  const eyebrow = clean(settings.sideBannerEyebrow, 60);
  const text = clean(settings.sideBannerText, 240);
  if (!image && !heading && !button && !eyebrow && !text) return null;
  const position = oneOf(settings.sideBannerPosition, ['left', 'right', 'top', 'bottom'] as const, 'left');
  return {
    image, heading, button, eyebrow, text, link: settings.sideBannerLink,
    button2: clean(settings.sideBannerButton2, 40), link2: settings.sideBannerLink2,
    position, right: position === 'right',
  };
}

export function WithSideBanner({ settings, colors, render, look }: { settings: Settings; colors: Colors; render: (settings: Settings) => ReactNode; look?: SideBannerLook }) {
  const { resolveLink } = useStorefront();
  const tile = sideBannerOf(settings);
  const mobile = oneOf(settings.sideBannerMobile, ['above', 'below', 'hide'] as const, 'above');
  if (!tile) return <>{render(settings)}</>;

  const stacked = tile.position === 'top' || tile.position === 'bottom';
  const total = Math.max(1, Math.min(8, Math.round(Number(settings.columns) || 4)));
  const span = stacked ? 0 : whole(settings.sideBannerSpan, 1, 4) ?? 1;
  const gridTotal = stacked ? total : Math.max(total, span + 1);
  const productCols = stacked ? total : Math.max(1, gridTotal - span);
  const inner = render({ ...settings, columns: productCols });

  const onImage = !!tile.image;
  const fg = hex(settings.sideBannerTextColor) || (onImage ? '#FFFFFF' : look?.fg || colors.ink);
  const bg = hex(settings.sideBannerBg) || look?.bg || colors.bgAlt || '#EEEEEE';
  const radius = whole(settings.sideBannerRadius, 0, 80);
  const gap = whole(settings.sideBannerGap, 0, 120) ?? 24;
  const overlay = whole(settings.sideBannerOverlay, 0, 90) ?? look?.overlay ?? 28;
  const headingSize = whole(settings.sideBannerHeadingSize, 12, 96);
  const textSize = whole(settings.sideBannerTextSize, 10, 40);
  const heightPx = settings.sideBannerHeight === 'custom' ? whole(settings.sideBannerHeightPx, 120, 1400) : null;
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

  const bannerClass = [
    'relative flex flex-col gap-4 overflow-hidden',
    look?.pad ? '' : 'p-6',
    stacked ? 'min-h-[220px] md:min-h-[260px]' : 'min-h-[320px] md:min-h-[460px]',
    heightPx ? 'md:!h-[var(--sb-h)] md:!min-h-0' : '',
    mobile === 'below' ? 'order-3' : 'order-1',
    bannerFirstOnDesktop ? 'md:order-1' : 'md:order-2',
    mobile === 'hide' ? 'max-md:hidden' : '',
  ].filter(Boolean).join(' ');

  const bannerStyle = {
    borderRadius: radius !== null ? radius : px(look?.radius, '16px'),
    background: bg,
    color: fg,
    ...(look?.pad ? { padding: look.pad } : {}),
    ...(look?.border ? { border: look.border } : {}),
    ...(look?.shadow ? { boxShadow: look.shadow } : {}),
    ...(look?.minHeight && !stacked && !heightPx ? { minHeight: look.minHeight } : {}),
    alignSelf: heightPx ? 'start' : 'stretch',
    alignItems: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center',
    textAlign: align,
    justifyContent: valign === 'top' ? 'flex-start' : valign === 'center' ? 'center' : 'flex-end',
    ...(heightPx ? { '--sb-h': `${heightPx}px` } : {}),
  } as CSSProperties;

  const wrapperClass = stacked
    ? 'mx-auto grid items-start md:grid-cols-1'
    : 'mx-auto grid items-start';
  const wrapperStyle = {
    maxWidth: 1320,
    gap,
    ...(stacked ? {} : { ['--sb-cols' as string]: `minmax(0,${span}fr) minmax(0,${gridTotal - span}fr)` }),
  } as CSSProperties;

  return (
    <div style={{ padding: '0 24px' }}>
      <style>{`@media (min-width:768px){.sx-sb-side{grid-template-columns:var(--sb-cols)}}`}</style>
      <div className={`${wrapperClass} ${stacked ? '' : 'sx-sb-side'}`} style={wrapperStyle}>
        <div className={bannerClass} style={bannerStyle}>
          {tile.image && <img src={tile.image} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
          {onImage && overlay > 0 && <div aria-hidden style={{ position: 'absolute', inset: 0, background: hex(settings.sideBannerOverlayColor) || '#000000', opacity: overlay / 100 }} />}
          {wholeLink && target && (target.to
            ? <Link to={target.to} {...newTabProps(target)} aria-label={tile.heading || tile.button} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />
            : <a href={target.href ?? '#'} {...newTabProps(target)} aria-label={tile.heading || tile.button} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />)}
          {tile.eyebrow && (look?.eyebrow === 'pill'
            ? <p style={{ position: 'relative', margin: 0, display: 'inline-block', padding: '5px 12px', borderRadius: 999, background: look.eyebrowBg || fg, color: look.eyebrowFg || bg, fontSize: 12, fontWeight: 700, unicodeBidi: 'plaintext' }}>{tile.eyebrow}</p>
            : <p style={{ position: 'relative', margin: 0, display: 'flex', alignItems: 'center', gap: 10, fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: look?.eyebrowFg, opacity: look?.eyebrowFg ? 1 : .85, unicodeBidi: 'plaintext' }}>
              {look?.eyebrow === 'line' && <span aria-hidden style={{ width: 22, height: 2, background: look.eyebrowFg || fg, flex: 'none' }} />}{tile.eyebrow}
            </p>)}
          {tile.heading && (
            <h3 style={{
              position: 'relative', margin: 0, fontSize: headingSize ? `${headingSize}px` : look?.headingSize || 'clamp(22px,2.4vw,32px)', lineHeight: 1.15, letterSpacing: look?.tracking,
              fontWeight: look?.weight ?? 700, fontFamily: look?.font, textTransform: look?.upper ? 'uppercase' : undefined,
              unicodeBidi: 'plaintext', overflowWrap: 'break-word', maxWidth: '100%',
            }}>{tile.heading}</h3>
          )}
          {tile.text && <p style={{ position: 'relative', margin: 0, fontSize: textSize ? `${textSize}px` : 15, lineHeight: 1.5, opacity: .92, unicodeBidi: 'plaintext', overflowWrap: 'break-word', maxWidth: '100%' }}>{tile.text}</p>}
          {(tile.button || tile.button2) && (
            <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center' }}>
              {tile.button && button(tile.button, target)}
              {tile.button2 && button(tile.button2, target2)}
            </div>
          )}
        </div>
        <div className={`min-w-0 order-2 ${bannerFirstOnDesktop ? 'md:order-2' : 'md:order-1'}`}>{inner}</div>
      </div>
    </div>
  );
}
