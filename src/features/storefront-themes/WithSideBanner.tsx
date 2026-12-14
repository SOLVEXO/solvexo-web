import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { newTabProps } from './linkTarget';
import { useStorefront } from '@/features/storefront/StorefrontContext';

/**
 * Featured Products with an optional picture tile beside the grid ("Side banner"): a tile with a heading and a button on the
 * left (or right), the products next to it. Shared by every theme: a theme passes its own product row through `render`,
 * this adds the tile and takes one column away from the grid so the cards keep their size.
 */
type Colors = { ink: string; bgAlt?: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- seller-authored section settings
type Settings = Record<string, any>;

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function sideBannerOf(settings: Settings) {
  if (settings.sideBannerOn !== true) return null;
  const image = typeof settings.sideBannerImage === 'string' && /^https:\/\//i.test(settings.sideBannerImage) ? settings.sideBannerImage : '';
  const heading = clean(settings.sideBannerHeading, 80);
  const button = clean(settings.sideBannerButton, 40);
  if (!image && !heading && !button) return null;
  return { image, heading, button, link: settings.sideBannerLink, right: settings.sideBannerPosition === 'right' };
}

export function WithSideBanner({ settings, colors, render }: { settings: Settings; colors: Colors; render: (settings: Settings) => ReactNode }) {
  const { resolveLink } = useStorefront();
  const tile = sideBannerOf(settings);
  if (!tile) return <>{render(settings)}</>;
  const cols = Math.max(1, Math.min(7, Math.round(Number(settings.columns) || 4)) - 1);
  const inner = render({ ...settings, columns: cols });
  const target = tile.button && tile.link ? resolveLink(tile.link) : null;
  const onImage = !!tile.image;
  const fg = onImage ? '#FFFFFF' : colors.ink;
  const btn = <span style={{ display: 'inline-block', padding: '12px 26px', borderRadius: 999, fontWeight: 600, background: onImage ? '#FFFFFF' : colors.ink, color: onImage ? '#111111' : '#FFFFFF' }}>{tile.button}</span>;
  return (
    <div style={{ padding: '0 24px' }}>
      <div className="mx-auto grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]" style={{ maxWidth: 1320 }}>
        <div className={`relative flex min-h-[320px] flex-col justify-end gap-4 overflow-hidden p-6 text-center md:min-h-[460px] ${tile.right ? 'md:order-2' : ''}`}
          style={{ borderRadius: 16, background: colors.bgAlt ?? '#EEEEEE', color: fg, alignSelf: 'stretch', alignItems: 'center' }}>
          {tile.image && <img src={tile.image} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
          {onImage && <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.28)' }} />}
          {tile.heading && <h3 style={{ position: 'relative', margin: 0, fontSize: 'clamp(22px,2.4vw,32px)', lineHeight: 1.15, fontWeight: 700, unicodeBidi: 'plaintext', overflowWrap: 'break-word', maxWidth: '100%' }}>{tile.heading}</h3>}
          {tile.button && (
            <div style={{ position: 'relative' }}>
              {target
                ? (target.to
                  ? <Link to={target.to} {...newTabProps(target)} style={{ textDecoration: 'none' }}>{btn}</Link>
                  : <a href={target.href ?? '#'} {...newTabProps(target)} style={{ textDecoration: 'none' }}>{btn}</a>)
                : btn}
            </div>
          )}
        </div>
        <div className="min-w-0">{inner}</div>
      </div>
    </div>
  );
}
