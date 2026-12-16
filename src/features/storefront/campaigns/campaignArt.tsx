import type { ComponentType, CSSProperties, ReactNode } from 'react';
import {
  Truck, Package, Gift, Tag, Star, Clock, MapPin, ShoppingBag, Heart, ShieldCheck, Percent, Phone, MessageCircle, Mail, Flame, Sparkles, Check, Bell,
  CalendarDays, Megaphone, Moon, Cake, CreditCard, RefreshCw, Globe, Leaf, Zap, Crown, Info, AlertTriangle, User, Map as MapIcon, Camera, Music, Coffee, Sun, Snowflake, Flag, ThumbsUp, Wallet,
} from 'lucide-react';
import type { IconName, IllustrationName } from './campaignTypes';

type LucideLike = ComponentType<{ size?: number | string; color?: string; strokeWidth?: number; style?: CSSProperties }>;

export const ICONS: Record<IconName, LucideLike> = {
  truck: Truck, box: Package, gift: Gift, tag: Tag, star: Star, clock: Clock, pin: MapPin, bag: ShoppingBag, heart: Heart, shield: ShieldCheck, percent: Percent, phone: Phone,
  whatsapp: MessageCircle, mail: Mail, fire: Flame, sparkles: Sparkles, check: Check, bell: Bell, calendar: CalendarDays, megaphone: Megaphone, moon: Moon, cake: Cake,
  'credit-card': CreditCard, refresh: RefreshCw, globe: Globe, leaf: Leaf, zap: Zap, crown: Crown, info: Info, alert: AlertTriangle, user: User, map: MapIcon, camera: Camera,
  music: Music, coffee: Coffee, sun: Sun, snowflake: Snowflake, flag: Flag, 'thumbs-up': ThumbsUp, wallet: Wallet,
};

export function CampaignIcon({ name, size = 20, color, strokeWidth = 2 }: { name: string; size?: number; color?: string; strokeWidth?: number }) {
  const I = ICONS[name as IconName];
  return I ? <I size={size} color={color} strokeWidth={strokeWidth} /> : null;
}

/** Ready artwork drawn from two colours (so it always matches the store). 120 x 120 box. */
export function Illustration({ name, size, c1, c2 }: { name: IllustrationName; size: number; c1: string; c2: string }) {
  const ink = '#1f2a37';
  let body: ReactNode = null;
  switch (name) {
    case 'parcel':
      body = (<>
        <path d="M60 18 100 36 60 54 20 36Z" fill={c2} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M20 36 60 54 60 104 20 84Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M100 36 60 54 60 104 100 84Z" fill={c1} fillOpacity=".78" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M44 27 84 45 84 59 78 56 78 48 38 30Z" fill="#fff" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      </>); break;
    case 'truck':
      body = (<>
        <rect x="8" y="34" width="62" height="46" rx="6" fill={c1} stroke={ink} strokeWidth="3" />
        <path d="M70 48h22l16 18v14H70Z" fill={c2} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M78 54h12l9 10H78Z" fill="#fff" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="32" cy="84" r="11" fill="#fff" stroke={ink} strokeWidth="3" /><circle cx="32" cy="84" r="4" fill={ink} />
        <circle cx="90" cy="84" r="11" fill="#fff" stroke={ink} strokeWidth="3" /><circle cx="90" cy="84" r="4" fill={ink} />
        <path d="M16 46h30M16 56h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      </>); break;
    case 'gift':
      body = (<>
        <rect x="18" y="48" width="84" height="56" rx="6" fill={c1} stroke={ink} strokeWidth="3" />
        <rect x="12" y="34" width="96" height="20" rx="5" fill={c2} stroke={ink} strokeWidth="3" />
        <path d="M60 34v70" stroke={ink} strokeWidth="3" /><rect x="53" y="34" width="14" height="70" fill="#fff" fillOpacity=".55" />
        <path d="M60 34C44 12 24 22 40 34M60 34C76 12 96 22 80 34" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      </>); break;
    case 'bag':
      body = (<>
        <path d="M24 42h72l6 62H18Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M42 50V34a18 18 0 0 1 36 0v16" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="42" cy="52" r="3.5" fill={ink} /><circle cx="78" cy="52" r="3.5" fill={ink} />
        <path d="M44 78c4 8 28 8 32 0" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" />
      </>); break;
    case 'pin':
      body = (<>
        <path d="M60 108C36 80 24 64 24 46a36 36 0 0 1 72 0c0 18-12 34-36 62Z" fill={c2} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="60" cy="46" r="15" fill={c1} stroke={ink} strokeWidth="3" />
        <ellipse cx="60" cy="112" rx="22" ry="4" fill={ink} opacity=".15" />
      </>); break;
    case 'megaphone':
      body = (<>
        <path d="M22 50v20h18l40 22V28L40 50Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <rect x="14" y="50" width="12" height="20" rx="3" fill={c2} stroke={ink} strokeWidth="3" />
        <path d="M44 70l6 26h12l-6-24" fill={c2} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M90 44c8 6 8 22 0 28M98 34c14 12 14 38 0 50" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      </>); break;
    case 'tag':
      body = (<>
        <path d="M14 58 58 14h42v42L56 100Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="80" cy="34" r="8" fill="#fff" stroke={ink} strokeWidth="3" />
        <path d="M40 64l24-24" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".8" />
        <path d="M70 70c18 10 28 4 36-2" fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" />
      </>); break;
    case 'calendar':
      body = (<>
        <rect x="16" y="24" width="88" height="80" rx="9" fill="#fff" stroke={ink} strokeWidth="3" />
        <path d="M16 33a9 9 0 0 1 9-9h70a9 9 0 0 1 9 9v17H16Z" fill={c1} stroke={ink} strokeWidth="3" />
        <path d="M38 14v20M82 14v20" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        {[0, 1, 2].map(r => [0, 1, 2, 3].map(c => <rect key={`${r}${c}`} x={28 + c * 20} y={60 + r * 14} width="11" height="8" rx="2" fill={r === 1 && c === 2 ? c2 : '#cbd5e1'} />))}
      </>); break;
    case 'moon':
      body = (<>
        <path d="M82 18A44 44 0 1 0 104 82 36 36 0 0 1 82 18Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M92 40l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill={c2} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="40" cy="62" r="5" fill="#fff" opacity=".6" /><circle cx="52" cy="84" r="3.5" fill="#fff" opacity=".6" />
      </>); break;
    case 'sparkle-burst':
      body = (<>
        <path d="M60 8l10 28 28-10-10 28 28 10-28 10 10 28-28-10-10 28-10-28-28 10 10-28L4 64l28-10-10-28 28 10Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="60" cy="60" r="20" fill={c2} stroke={ink} strokeWidth="3" />
        <path d="M60 50v20M50 60h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </>); break;
    case 'mail':
      body = (<>
        <rect x="12" y="28" width="96" height="66" rx="8" fill="#fff" stroke={ink} strokeWidth="3" />
        <path d="M14 34 60 66l46-32" fill="none" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="96" cy="30" r="14" fill={c1} stroke={ink} strokeWidth="3" /><path d="M90 30l4 4 8-8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 92 46 60M106 92 74 60" stroke={c2} strokeWidth="4" strokeLinecap="round" />
      </>); break;
    case 'shield':
      body = (<>
        <path d="M60 10 98 24v32c0 28-16 46-38 56C38 102 22 84 22 56V24Z" fill={c1} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M60 10v102c22-10 38-28 38-56V24Z" fill={c2} fillOpacity=".45" />
        <path d="M42 60l13 13 25-27" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </>); break;
  }
  return <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-hidden="true" style={{ display: 'block', maxWidth: '100%', height: 'auto' }}>{body}</svg>;
}

const svgUri = (inner: string, w: number, h: number) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${inner}</svg>`)}")`;

/** Repeating background patterns (CSS data URIs), tinted with the given colour. */
export function patternCss(pattern: string, color: string, opacity: number, size: number): { backgroundImage: string; backgroundSize: string } {
  const c = color.replace('"', '');
  const o = Math.max(0, Math.min(1, opacity));
  const s = size;
  let inner = '';
  switch (pattern) {
    case 'dots': inner = `<circle cx='${s / 2}' cy='${s / 2}' r='${Math.max(1.5, s / 12)}' fill='${c}' fill-opacity='${o}'/>`; break;
    case 'grid': inner = `<path d='M${s} 0H0V${s}' fill='none' stroke='${c}' stroke-opacity='${o}' stroke-width='1'/>`; break;
    case 'diagonal': inner = `<path d='M-2 2l4-4M0 ${s}L${s} 0M${s - 2} ${s + 2}l4-4' stroke='${c}' stroke-opacity='${o}' stroke-width='1.4'/>`; break;
    case 'crosses': inner = `<path d='M${s / 2 - 5} ${s / 2}h10M${s / 2} ${s / 2 - 5}v10' stroke='${c}' stroke-opacity='${o}' stroke-width='1.6' stroke-linecap='round'/>`; break;
    case 'waves': inner = `<path d='M0 ${s / 2}q${s / 4} -${s / 4} ${s / 2} 0t${s / 2} 0' fill='none' stroke='${c}' stroke-opacity='${o}' stroke-width='1.6'/>`; break;
    case 'confetti': inner = `<rect x='${s * 0.15}' y='${s * 0.2}' width='6' height='3' rx='1' fill='${c}' fill-opacity='${o}' transform='rotate(25 ${s * 0.15} ${s * 0.2})'/><circle cx='${s * 0.65}' cy='${s * 0.3}' r='2.5' fill='${c}' fill-opacity='${o}'/><rect x='${s * 0.4}' y='${s * 0.75}' width='3' height='7' rx='1' fill='${c}' fill-opacity='${o}' transform='rotate(-30 ${s * 0.4} ${s * 0.75})'/><circle cx='${s * 0.85}' cy='${s * 0.8}' r='2' fill='${c}' fill-opacity='${o}'/>`; break;
    case 'stars': inner = `<path d='M${s / 2} ${s / 2 - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z' fill='${c}' fill-opacity='${o}'/>`; break;
    case 'arches': {
      // a row of pointed arches (like a mosque-window pattern), outline only
      const w = s * 1.1; const h = s * 1.5;
      inner = `<path d='M${w * 0.12} ${h} V${h * 0.42} Q${w * 0.12} ${h * 0.1} ${w / 2} ${h * 0.04} Q${w * 0.88} ${h * 0.1} ${w * 0.88} ${h * 0.42} V${h}' fill='none' stroke='${c}' stroke-opacity='${o}' stroke-width='1.4'/>`;
      return { backgroundImage: svgUri(inner, w, h), backgroundSize: `${w}px ${h}px` };
    }
    default: return { backgroundImage: 'none', backgroundSize: 'auto' };
  }
  return { backgroundImage: svgUri(inner, s, s), backgroundSize: `${s}px ${s}px` };
}

/** A decoration shape (circle, blob, arch, ring, dots, stripes, wave, ...). */
export function ShapeArt({ shape, color, color2, size, opacity, blur }: { shape: string; color: string; color2: string; size: number; opacity: number; blur: number }) {
  const common: CSSProperties = { width: size, height: size, opacity: opacity / 100, filter: blur ? `blur(${blur}px)` : undefined, pointerEvents: 'none', flexShrink: 0 };
  switch (shape) {
    case 'circle': return <div aria-hidden style={{ ...common, borderRadius: '50%', background: color }} />;
    case 'ring': return <div aria-hidden style={{ ...common, borderRadius: '50%', border: `${Math.max(2, size / 14)}px solid ${color}` }} />;
    case 'blob': return <div aria-hidden style={{ ...common, background: color, borderRadius: '63% 37% 54% 46% / 55% 48% 52% 45%' }} />;
    case 'arch': return <div aria-hidden style={{ ...common, height: size * 1.25, background: color, borderRadius: `${size}px ${size}px 0 0` }} />;
    case 'square': return <div aria-hidden style={{ ...common, background: color, borderRadius: size * 0.12 }} />;
    case 'diamond': return <div aria-hidden style={{ ...common, background: color, transform: 'rotate(45deg) scale(.72)', borderRadius: size * 0.08 }} />;
    case 'triangle': return <div aria-hidden style={{ ...common, background: color, clipPath: 'polygon(50% 6%, 96% 92%, 4% 92%)' }} />;
    case 'star': return <div aria-hidden style={{ ...common, background: color, clipPath: 'polygon(50% 2%,61% 36%,98% 36%,68% 57%,79% 92%,50% 71%,21% 92%,32% 57%,2% 36%,39% 36%)' }} />;
    case 'cross': return <div aria-hidden style={{ ...common, background: color, clipPath: 'polygon(36% 0,64% 0,64% 36%,100% 36%,100% 64%,64% 64%,64% 100%,36% 100%,36% 64%,0 64%,0 36%,36% 36%)' }} />;
    case 'dots': return <div aria-hidden style={{ ...common, backgroundImage: `radial-gradient(${color} 22%, transparent 24%)`, backgroundSize: `${Math.max(8, size / 7)}px ${Math.max(8, size / 7)}px` }} />;
    case 'stripes': return <div aria-hidden style={{ ...common, backgroundImage: `repeating-linear-gradient(45deg, ${color} 0 6px, ${color2} 6px 12px)`, borderRadius: size * 0.08 }} />;
    case 'wave': return (
      <svg aria-hidden width={size} height={size * 0.4} viewBox="0 0 200 80" style={{ ...common, height: size * 0.4 }}>
        <path d="M0 40q25-40 50 0t50 0 50 0 50 0" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" />
      </svg>
    );
    default: return null;
  }
}
