import type { CSSProperties } from 'react';
import { Clock, Mail, MapPin, Navigation, Phone } from 'lucide-react';
import { useInlineEditActive } from './inlineEdit';
import { copyText } from './sectionCopy';
import { ts } from '@/utils/tStatic';
import {
  MAP_RADIUS, MAP_WIDTH_PX, mapCardPosition, mapDirectionsUrl, mapEmbedSrc, mapHasCardContent, mapInt, mapText,
} from './mapEmbed';

type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored section settings

/** What a theme passes in so the Map section looks like THAT theme (corners, card, button, fonts). The seller's own
 *  options (width, height, corners, card position, grayscale...) always win over these defaults. */
export interface MapLook {
  /** Corner radius of the map when the seller keeps "Theme default". */
  radius: number | string;
  cardRadius: number | string;
  cardBg: string; cardInk: string; cardMuted: string; cardBorder: string; cardShadow: string;
  /** e.g. `blur(10px)` for a glass card. */
  cardBlur?: string;
  accent: string; accentInk: string;
  buttonRadius: number | string;
  button: 'solid' | 'outline' | 'link';
  fontDisplay: string; fontBody: string;
  /** Page colours: the placeholder, caption and the map's own outline. */
  background: string; ink: string; muted: string; frameBorder: string;
}

const CSS = `
.sx-map-wrap{position:relative}
.sx-map-frame{position:relative;overflow:hidden;height:var(--mh)}
.sx-map-frame iframe{display:block;width:100%;height:100%;border:0}
.sx-map-gray iframe{filter:grayscale(1) contrast(1.05)}
.sx-map-card{box-sizing:border-box}
.sx-map-overlay-left .sx-map-card,.sx-map-overlay-right .sx-map-card{position:absolute;top:20px;width:min(340px,calc(100% - 40px));max-height:calc(100% - 40px);overflow:auto}
.sx-map-overlay-left .sx-map-card{left:20px}
.sx-map-overlay-right .sx-map-card{right:20px}
.sx-map-below .sx-map-card{margin-top:16px}
.sx-map-beside-left .sx-map-wrap,.sx-map-beside-right .sx-map-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.2fr);gap:20px;align-items:stretch}
.sx-map-beside-right .sx-map-wrap{grid-template-columns:minmax(0,2.2fr) minmax(0,1fr)}
.sx-map-beside-left .sx-map-card{order:-1}
@media (max-width:749px){
.sx-map-frame{height:var(--mhm)}
.sx-map-overlay-left .sx-map-card,.sx-map-overlay-right .sx-map-card{position:static;width:auto;max-height:none;margin-top:12px}
.sx-map-beside-left .sx-map-wrap,.sx-map-beside-right .sx-map-wrap{display:block}
.sx-map-beside-left .sx-map-card,.sx-map-beside-right .sx-map-card{margin-top:12px}
}
`;

function Row({ icon, children, color }: { icon: React.ReactNode; children: React.ReactNode; color: string }) {
  return (
    <p className="m-0 flex items-start gap-2.5 text-[14px] leading-relaxed" style={{ color }}>
      <span className="mt-[3px] shrink-0" aria-hidden>{icon}</span>
      <span className="min-w-0 whitespace-pre-line break-words">{children}</span>
    </p>
  );
}

/** The Map section body, shared by every theme. A theme only passes its `look`; the seller controls size, corners, card and colours of the map. */
export function MapBody({ settings: s, look }: { settings: S; look: MapLook }) {
  const editing = useInlineEditActive();
  const src = mapEmbedSrc(s);
  if (!src) return null;

  const address = mapText(s.address);
  const widthKey = String(s.width ?? 'standard') in MAP_WIDTH_PX ? String(s.width ?? 'standard') : 'standard';
  const maxWidth = MAP_WIDTH_PX[widthKey];
  const height = mapInt(s.height, 420, 150, 1000);
  const heightMobile = mapInt(s.heightMobile, Math.min(height, 320), 150, 800);
  const corner = typeof s.cornersPx === 'number' && s.cornersPx >= 0 && s.cornersPx <= 500 ? s.cornersPx : s.corners && MAP_RADIUS[String(s.corners)] !== undefined ? MAP_RADIUS[String(s.corners)] : look.radius;
  const position = mapCardPosition(s);
  const showCard = position !== 'none' && mapHasCardContent(s);
  const layout = showCard ? position : 'none';
  const title = mapText(s.cardTitle);
  const body = mapText(s.cardText);
  const phone = mapText(s.phone);
  const email = mapText(s.email);
  const hours = mapText(s.hours);
  const caption = mapText(s.caption);
  const directions = s.showDirections === false ? null : mapDirectionsUrl(s);
  const label = copyText(s, 'directionsLabel', 'Get directions');

  const vars = { '--mh': `${height}px`, '--mhm': `${heightMobile}px` } as CSSProperties;
  const frameStyle: CSSProperties = { borderRadius: corner, border: s.border === true ? `1px solid ${look.frameBorder}` : undefined, background: look.background };

  const buttonStyle: CSSProperties = look.button === 'solid'
    ? { background: look.accent, color: look.accentInk, border: `1px solid ${look.accent}`, borderRadius: look.buttonRadius }
    : look.button === 'outline'
      ? { background: 'transparent', color: look.cardInk, border: `1px solid ${look.cardInk}`, borderRadius: look.buttonRadius }
      : { background: 'transparent', color: look.cardInk, border: 0, borderBottom: `1px solid ${look.cardInk}`, borderRadius: 0, paddingInline: 0 };

  return (
    <figure className={`sx-map sx-map-${layout} m-0`} style={{ ...vars, ...(maxWidth ? { maxWidth } : {}), marginInline: 'auto', fontFamily: look.fontBody }}>
      <style href="sx-map-css" precedence="default">{CSS}</style>
      <div className="sx-map-wrap">
        <div className={`sx-map-frame ${s.grayscale === true ? 'sx-map-gray' : ''}`} style={frameStyle}>
          {editing ? (
            // The Customize preview is sandboxed (no scripts), so a Google map cannot run in it: show a stand-in. The live store shows the real map.
            <div className="grid size-full place-items-center p-6 text-center" style={{ color: look.muted }} role="img" aria-label={address || ts('map.map', 'Map')}>
              <div className="flex max-w-[420px] flex-col items-center gap-2">
                <MapPin size={34} aria-hidden style={{ color: look.accent }} />
                {address && <p className="m-0 text-[15px] font-medium" style={{ color: look.ink }}>{address}</p>}
                <p className="m-0 text-[12px]">{ts('map.shows_on_live_store', 'The map shows on your live store')}</p>
              </div>
            </div>
          ) : (
            <iframe title={title || address || ts('map.map', 'Map')} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          )}
        </div>
        {showCard && (
          <aside className="sx-map-card flex flex-col gap-3 p-5 md:p-6" style={{ background: look.cardBg, color: look.cardInk, border: `1px solid ${look.cardBorder}`, borderRadius: look.cardRadius, boxShadow: look.cardShadow, backdropFilter: look.cardBlur, WebkitBackdropFilter: look.cardBlur }}>
            {title && <h3 className="m-0 text-[20px] font-semibold leading-tight" style={{ fontFamily: look.fontDisplay, color: look.cardInk }}>{title}</h3>}
            {body && <p className="m-0 whitespace-pre-line text-[14px] leading-relaxed" style={{ color: look.cardMuted }}>{body}</p>}
            {address && <Row icon={<MapPin size={16} />} color={look.cardInk}>{address}</Row>}
            {phone && <Row icon={<Phone size={16} />} color={look.cardInk}><a href={`tel:${phone.replace(/[^\d+]/g, '')}`} style={{ color: 'inherit' }} dir="ltr">{phone}</a></Row>}
            {email && <Row icon={<Mail size={16} />} color={look.cardInk}><a href={`mailto:${email}`} style={{ color: 'inherit' }} dir="ltr">{email}</a></Row>}
            {hours && <Row icon={<Clock size={16} />} color={look.cardMuted}>{hours}</Row>}
            {directions && (
              <a href={directions} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-2 self-start px-5 py-2.5 text-[14px] font-semibold no-underline" style={buttonStyle}>
                <Navigation size={15} aria-hidden className="fx-flip-rtl" />{label}
              </a>
            )}
          </aside>
        )}
      </div>
      {caption && <figcaption className="mt-3 text-center text-sm" style={{ color: look.muted }}>{caption}</figcaption>}
    </figure>
  );
}
