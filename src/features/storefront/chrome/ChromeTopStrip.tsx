import { useCallback, useRef, useState, type RefObject } from 'react';
import { ChevronDown, Mail, Phone } from 'lucide-react';
import { ChromeIcon } from './ChromeIcon';
import { ChromePopup, type ChromePopupTheme, type ChromeTheme } from './ChromePopup';
import type { ChromeItem, ChromeZone } from './chromeTypes';

export interface TopStripData {
  text: string | null; phone: string | null; email: string | null; bg: string | null; color: string | null; items: ChromeItem[];
  size: 'sm' | 'md' | 'lg'; fontSize?: number | null; padY?: number | null;
  /** Phone-only look (under 640px). Missing = centred, text shrinks to fit, phone/email shown. */
  mobile?: { layout: 'center' | 'left' | 'split'; text: 'shrink' | 'wrap' | 'truncate'; fontSize: number | null; padY: number | null; showPhone: boolean; showEmail: boolean; hide: boolean };
}

const FONT_PX = { sm: 11, md: 12, lg: 14 } as const;
const PAD_Y = { sm: 5, md: 7, lg: 10 } as const;
// `hidden` and `inline-flex` both set `display`; which one wins depends on CSS order, so the display class is chosen per device instead of stacked.
const DEVICE_CLASS = { all: 'inline-flex', desktop: 'hidden md:inline-flex', mobile: 'inline-flex md:hidden' } as const;

function StripItem({ item, color, theme, stripRef }: { item: ChromeItem; color: string; theme: ChromeTheme; stripRef: RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const style = {
    color: item.fg || color, background: item.bg || undefined, borderRadius: item.bg ? 999 : undefined, padding: item.bg ? '2px 10px' : undefined,
    ...(item.fontSize > 0 ? { fontSize: item.fontSize } : {}), ...(item.bold ? { fontWeight: 700 } : {}),
  };
  const cls = `items-center gap-1.5 whitespace-nowrap ${DEVICE_CLASS[item.device] ?? 'inline-flex'}`;
  const inner = (
    <>
      {(item.icon || item.iconUrl || item.iconPath) && <ChromeIcon icon={item.icon} iconUrl={item.iconUrl} iconPath={item.iconPath} size={item.fontSize > 0 ? Math.round(item.fontSize * 1.15) : 14} />}
      {item.label && <span>{item.label}</span>}
    </>
  );
  // The popup opens right under the strip, starting where its trigger starts.
  const getAnchor = useCallback(() => {
    const t = triggerRef.current?.getBoundingClientRect();
    const s = stripRef.current?.getBoundingClientRect();
    return t && s ? { left: t.left, top: s.bottom } : null;
  }, [stripRef]);
  if (item.kind === 'text') return <span className={cls} style={style}>{inner}</span>;
  if (item.kind === 'popup' && item.popup) {
    return (
      <>
        <button ref={triggerRef} type="button" onClick={() => setOpen(v => !v)} aria-haspopup="dialog" aria-expanded={open}
          className={`${cls} cursor-pointer border-0 bg-transparent p-0`} style={{ ...style, font: 'inherit', ...(item.fontSize > 0 ? { fontSize: item.fontSize } : {}), ...(item.bold ? { fontWeight: 700 } : {}) }}>
          {inner}{item.label && <ChevronDown size={12} aria-hidden style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .15s' }} />}
        </button>
        {open && <ChromePopup popup={item.popup} theme={theme} onClose={() => setOpen(false)} getAnchor={getAnchor} />}
      </>
    );
  }
  if (!item.url) return <span className={cls} style={style}>{inner}</span>;
  const external = /^https?:/i.test(item.url);
  return (
    <a href={item.url} className={`${cls} no-underline hover:underline`} style={style} aria-label={item.label || item.icon}
      {...(external || item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {inner}
    </a>
  );
}

/**
 * The thin strip above the header: the classic text / phone / email plus the seller's own items placed in a left, centre
 * and right zone. Colours, fonts and the popup look come from the active theme; the seller can override them.
 */
export function ChromeTopStrip({ bar, fallbackBg, fallbackColor, fontFamily, maxWidth, padX, radius = '12px', displayFont, borderColor, buttonRadius, popup }: {
  bar: TopStripData; fallbackBg: string; fallbackColor: string; fontFamily: string; maxWidth: string; padX: string; radius?: string;
  displayFont?: string; borderColor?: string; buttonRadius?: string;
  /** The theme's own popup structure (card / panel / glass, gap, motion). The seller's popup settings win over it. */
  popup?: ChromePopupTheme;
}) {
  const stripRef = useRef<HTMLDivElement>(null);
  const bg = bar.bg ?? fallbackBg;
  const color = bar.color ?? fallbackColor;
  const theme: ChromeTheme = { bg: fallbackColor, fg: fallbackBg, accent: fallbackBg, accentText: fallbackColor, font: fontFamily, radius, fontDisplay: displayFont, border: borderColor, buttonRadius,
    popup: { contentMaxWidth: maxWidth, padX, ...popup } };
  const by = (z: ChromeZone) => bar.items.filter(i => i.zone === z);
  const left = by('left'), center = by('center'), right = by('right');
  const zone = (items: ChromeItem[]) => items.map(i => <StripItem key={i.id} item={i} color={color} theme={theme} stripRef={stripRef} />);
  const fontPx = bar.fontSize && bar.fontSize > 0 ? bar.fontSize : FONT_PX[bar.size] ?? 12;
  const padY = bar.padY != null && bar.padY >= 0 ? bar.padY : PAD_Y[bar.size] ?? 7;

  // Phone-only look (under 640px). Defaults: centred, text shrinks to fit, phone and email shown.
  const m = bar.mobile ?? { layout: 'center' as const, text: 'shrink' as const, fontSize: null, padY: null, showPhone: true, showEmail: true, hide: false };
  const fontPxM = m.fontSize && m.fontSize > 0 ? m.fontSize : m.text === 'shrink' ? Math.min(fontPx, 11) : fontPx;
  const padYM = m.padY != null && m.padY >= 0 ? m.padY : Math.min(padY, 7);
  const phoneM = !!bar.phone && m.showPhone, emailM = !!bar.email && m.showEmail;
  const split = m.layout === 'split';
  const align = m.layout === 'left' ? 'max-sm:justify-start max-sm:text-left' : 'max-sm:justify-center max-sm:text-center';
  const textMode = m.text === 'truncate' ? 'max-sm:truncate' : m.text === 'shrink' ? 'max-sm:text-balance max-sm:leading-snug' : 'max-sm:leading-snug';
  const rowCls = split ? '' : 'max-sm:basis-full';
  const contactMobileCls = `${phoneM || emailM || right.length > 0 ? 'flex' : 'hidden sm:flex'}`;

  return (
    <div ref={stripRef} className={`sx-ts${m.hide ? ' max-sm:hidden' : ''}`}
      style={{ background: bg, color, fontFamily, ['--ts-fs' as string]: `${fontPx}px`, ['--ts-fs-m' as string]: `${fontPxM}px` }}>
      <style>{'.sx-ts{font-size:var(--ts-fs-m)}@media(min-width:640px){.sx-ts{font-size:var(--ts-fs)}}'}</style>
      <div className="mx-auto flex items-center gap-x-5 gap-y-0.5 sm:gap-y-1" style={{ maxWidth, padding: `${padYM}px ${padX}`, flexWrap: 'wrap', ['--ts-pad' as string]: `${padY}px` }}>
        {/* Phone: layout/text mode come from the seller's phone options; from sm up the text shares the row and may truncate. */}
        <div className={`flex min-w-0 items-center gap-x-4 gap-y-1 ${split ? 'max-sm:flex-1' : 'max-sm:basis-full'} ${align} sm:flex-1 sm:basis-0`} style={{ flexWrap: 'wrap', justifyContent: 'flex-start' }}>
          {bar.text && <span className={`min-w-0 ${textMode} sm:truncate`}>{bar.text}</span>}
          {zone(left)}
        </div>
        {center.length > 0 && <div className={`flex ${rowCls} items-center justify-center gap-x-4 gap-y-1`} style={{ flexWrap: 'wrap' }}>{zone(center)}</div>}
        <div className={`min-w-0 items-center gap-x-4 gap-y-1 ${rowCls} ${m.layout === 'left' ? 'max-sm:justify-start' : split ? 'max-sm:justify-end' : 'max-sm:justify-center'} sm:flex-1 sm:justify-end ${contactMobileCls}`} style={{ flexWrap: split ? 'nowrap' : 'wrap' }}>
          {zone(right)}
          {(bar.phone || bar.email) && (
            <span className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-0.5 sm:gap-4">
              {bar.phone && <a href={`tel:${bar.phone.replace(/[^\d+]/g, '')}`} className={`flex items-center gap-1.5 no-underline hover:underline ${m.showPhone ? '' : 'max-sm:hidden'}`} style={{ color }}><Phone size={12} />{bar.phone}</a>}
              {bar.email && <a href={`mailto:${bar.email}`} className={`flex items-center gap-1.5 no-underline hover:underline ${m.showEmail ? '' : 'max-sm:hidden'}`} style={{ color }}><Mail size={12} />{bar.email}</a>}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
