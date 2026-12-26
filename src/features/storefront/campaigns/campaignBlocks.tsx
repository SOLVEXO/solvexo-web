import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { BLOCK_STYLE_CSS, blockStyleProps } from '../../storefront-themes/blockStyle';
import { apiCampaignSignup, apiCampaignSubscribe } from '@/api/services/storePopups';
import { TrimVideo, readTrim, whole } from '../../storefront-themes/videoTrim';
import { CampaignIcon, Illustration, ShapeArt } from './campaignArt';
import type { CampaignAction, CampaignBlock, IllustrationName, Props, ThemeTokens } from './campaignTypes';

export interface BlockCtx { t: ThemeTokens; storeId: string; campaignId: string; preview: boolean; onAction: (a: CampaignAction) => void; fontFor: (f?: string) => string }

// ── colours ────────────────────────────────────────────────────────────────────
export function resolveColor(v: unknown, t: ThemeTokens, fallback: string): string {
  if (typeof v !== 'string' || !v) return fallback;
  switch (v) {
    case '@primary': return t.primary; case '@bg': return t.bg; case '@text': return t.text; case '@accent': return t.accent;
    case '@white': return '#ffffff'; case '@black': return '#000000'; case 'transparent': return 'transparent';
    default: return /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(v) ? v : fallback;
  }
}
/** Black or white, whichever reads better on `bg`. */
export function readableOn(bg: string): string {
  const m = /^#([0-9a-f]{6})/i.exec(bg);
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? '#111827' : '#ffffff';
}

const ALIGN_FLEX: Record<string, string> = { left: 'flex-start', center: 'center', right: 'flex-end' };
const scaled = (px: number) => `calc(${px}px * var(--cp-scale, 1))`;

function textCss(p: Props, ctx: BlockCtx, def: { size: number; weight: number; lh?: number }): CSSProperties {
  return {
    fontSize: scaled(typeof p.size === 'number' ? p.size : def.size), fontWeight: typeof p.weight === 'number' ? p.weight : def.weight, lineHeight: typeof p.lineHeight === 'number' ? p.lineHeight : def.lh ?? 1.3,
    color: p.color ? resolveColor(p.color, ctx.t, 'inherit') : undefined, textAlign: p.align === 'left' ? 'start' : p.align === 'right' ? 'end' : (p.align as CSSProperties['textAlign']) || undefined, fontStyle: p.italic ? 'italic' : undefined,
    textDecoration: p.underline ? 'underline' : undefined, textTransform: p.uppercase ? 'uppercase' : undefined, letterSpacing: typeof p.letterSpacing === 'number' ? `${p.letterSpacing / 10}em` : undefined,
    fontFamily: p.font && p.font !== 'theme' ? ctx.fontFor(p.font as string) : undefined, opacity: typeof p.opacity === 'number' ? p.opacity / 100 : undefined,
    margin: 0, whiteSpace: 'pre-line', overflowWrap: 'anywhere',
  };
}

// ── entrance animation of a block (the seller's Style > Animation), played when the popup opens ─────────────────────
const ANIM_CSS = '.sx-anim{transition:opacity var(--sx-ad-dur,.6s) ease var(--sx-ad,0ms),transform var(--sx-ad-dur,.6s) ease var(--sx-ad,0ms)}.sx-anim[data-sx-pre]{opacity:0}.sx-anim-slide-up[data-sx-pre]{transform:translateY(32px)}.sx-anim-slide-left[data-sx-pre]{transform:translateX(-40px)}.sx-anim-slide-right[data-sx-pre]{transform:translateX(40px)}.sx-anim-zoom[data-sx-pre]{transform:scale(.94)}@media (prefers-reduced-motion:reduce){.sx-anim{transition:none}.sx-anim[data-sx-pre]{opacity:1;transform:none}}';

function Styled({ block, children, play, extra }: { block: CampaignBlock; children: ReactNode; play: boolean; extra?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const bs = blockStyleProps(block.style);
  const animated = !!bs.className && /sx-anim/.test(bs.className);
  const [pre, setPre] = useState(animated && play);
  useEffect(() => {
    if (!animated || !play) { setPre(false); return; }
    setPre(true);
    const id = window.setTimeout(() => setPre(false), 60);
    return () => window.clearTimeout(id);
  }, [animated, play]);
  return (
    <div ref={ref} className={bs.className} style={{ ...extra, ...bs.style }} data-sx-pre={pre ? '' : undefined}>
      {animated && <style href="cp-anim" precedence="low">{ANIM_CSS}</style>}
      {bs.className && <style href="sx-block-style" precedence="low">{BLOCK_STYLE_CSS}</style>}
      {children}
    </div>
  );
}

// ── individual blocks ──────────────────────────────────────────────────────────
function Button({ p, ctx }: { p: Props; ctx: BlockCtx }) {
  const [copied, setCopied] = useState(false);
  const variant = (p.variant as string) || 'solid';
  const bg = resolveColor(p.bg, ctx.t, ctx.t.primary);
  const size = (p.size as string) || 'md';
  const pad = size === 'sm' ? '8px 16px' : size === 'lg' ? '16px 32px' : '12px 24px';
  const fs = size === 'sm' ? 13 : size === 'lg' ? 17 : 15;
  const radius = typeof p.radius === 'number' ? p.radius : undefined;
  const base: CSSProperties = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: pad, fontSize: scaled(fs), fontWeight: typeof p.weight === 'number' ? p.weight : 600, lineHeight: 1.2, cursor: 'pointer',
    borderRadius: radius ?? ctx.t.buttonRadius, textDecoration: 'none', width: p.full ? '100%' : undefined, fontFamily: 'inherit', transition: 'transform .15s ease, opacity .15s ease', border: '2px solid transparent',
  };
  let look: CSSProperties;
  if (variant === 'outline') look = { background: 'transparent', color: resolveColor(p.color, ctx.t, bg), borderColor: resolveColor(p.borderColor, ctx.t, bg) };
  else if (variant === 'ghost') look = { background: 'transparent', color: resolveColor(p.color, ctx.t, 'inherit') };
  else if (variant === 'link') look = { background: 'transparent', color: resolveColor(p.color, ctx.t, 'inherit'), textDecoration: 'underline', padding: '2px 0' };
  else look = { background: bg, color: resolveColor(p.color, ctx.t, readableOn(bg)), borderColor: p.borderColor ? resolveColor(p.borderColor, ctx.t, bg) : bg };
  const label = copied ? 'Copied' : String(p.label ?? 'Button');
  const action = (p.action as string) || 'link';
  const content = (<>
    {p.icon && !p.iconAfter && <CampaignIcon name={p.icon as string} size={fs + 3} />}
    <span>{label}</span>
    {p.icon && p.iconAfter && <CampaignIcon name={p.icon as string} size={fs + 3} />}
  </>);
  const wrap = (el: ReactNode) => <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'left'] }}>{el}</div>;
  const hover = { onMouseEnter: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.opacity = '.92'; }, onMouseLeave: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.transform = ''; e.currentTarget.style.opacity = ''; } };
  if (action === 'link' && p.href) {
    return wrap(<a href={String(p.href)} target={p.newTab ? '_blank' : undefined} rel={p.newTab ? 'noopener noreferrer' : undefined} style={{ ...base, ...look }} {...hover}
      onClick={e => { e.preventDefault(); if (!ctx.preview) ctx.onAction({ type: 'link', href: String(p.href), newTab: !!p.newTab }); }}>{content}</a>);
  }
  return wrap(<button type="button" style={{ ...base, ...look }} {...hover} onClick={() => {
    if (ctx.preview) return;
    if (action === 'copy') {
      const text = String(p.copyText ?? '');
      navigator.clipboard?.writeText(text).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }).catch(() => undefined);
      ctx.onAction({ type: 'copy', text });
    } else if (action === 'dismiss') ctx.onAction({ type: 'dismiss' });
    else ctx.onAction({ type: 'close' });
  }}>{content}</button>);
}

function Countdown({ p, ctx, blockId }: { p: Props; ctx: BlockCtx; blockId: string }) {
  const mode = (p.mode as string) || 'date';
  const [target] = useState(() => {
    if (mode === 'date') return p.endAt ? Date.parse(String(p.endAt)) : Date.now() + 3 * 86_400_000;
    const mins = typeof p.minutes === 'number' ? p.minutes : 60;
    if (ctx.preview) return Date.now() + mins * 60_000;
    const key = `sx:cd:${ctx.campaignId}:${blockId}`;
    try { const saved = Number(localStorage.getItem(key)); if (saved) return saved + mins * 60_000; localStorage.setItem(key, String(Date.now())); } catch { /* fall through */ }
    return Date.now() + mins * 60_000;
  });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  const left = Math.max(0, target - now);
  if (left <= 0 && !ctx.preview) {
    if (p.hideWhenDone) return null;
    return <div style={{ ...textCss(p, ctx, { size: 16, weight: 600 }), textAlign: (p.align as CSSProperties['textAlign']) || 'center' }}>{String(p.expiredText ?? 'This offer has ended')}</div>;
  }
  const d = Math.floor(left / 86_400_000), h = Math.floor(left / 3_600_000) % 24, m = Math.floor(left / 60_000) % 60, s = Math.floor(left / 1000) % 60;
  const units: [number, string][] = [[d, String(p.labelDays ?? 'Days')], [h, String(p.labelHours ?? 'Hrs')], [m, String(p.labelMinutes ?? 'Min')], [s, String(p.labelSeconds ?? 'Sec')]];
  const shown = d > 0 ? units : units.slice(1);
  const size = typeof p.size === 'number' ? p.size : 28;
  const bg = resolveColor(p.bg, ctx.t, ctx.t.primary);
  const fg = resolveColor(p.color, ctx.t, readableOn(bg));
  const look = (p.look as string) || 'boxes';
  const two = (n: number) => String(n).padStart(2, '0');
  const labels = p.showLabels !== false;
  const justify = ALIGN_FLEX[(p.align as string) || 'center'];
  if (look === 'plain') return <div role="timer" style={{ display: 'flex', justifyContent: justify, fontSize: scaled(size), fontWeight: 700, color: p.color ? fg : 'inherit', fontVariantNumeric: 'tabular-nums' }}>{shown.map(u => two(u[0])).join(' : ')}</div>;
  if (look === 'pill') return <div style={{ display: 'flex', justifyContent: justify }}><div role="timer" style={{ background: bg, color: fg, borderRadius: 999, padding: '8px 18px', fontSize: scaled(size * 0.6), fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{shown.map(u => `${two(u[0])}${u[1].slice(0, 1).toLowerCase()}`).join(' ')}</div></div>;
  return (
    <div role="timer" style={{ display: 'flex', gap: 8, justifyContent: justify }}>
      {shown.map(([n, label]) => (
        <div key={label} style={{ background: bg, color: fg, borderRadius: 10, padding: '8px 10px', minWidth: scaled(size * 1.9), textAlign: 'center' }}>
          <div style={{ fontSize: scaled(size), fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{two(n)}</div>
          {labels && <div style={{ fontSize: scaled(Math.max(9, size * 0.32)), opacity: 0.8, marginTop: 4, textTransform: 'uppercase', letterSpacing: '.06em' }}>{label}</div>}
        </div>
      ))}
    </div>
  );
}

function Coupon({ p, ctx }: { p: Props; ctx: BlockCtx }) {
  const [copied, setCopied] = useState(false);
  const bg = resolveColor(p.bg, ctx.t, 'transparent');
  const fg = resolveColor(p.color, ctx.t, 'inherit');
  const border = resolveColor(p.borderColor, ctx.t, fg === 'inherit' ? ctx.t.primary : fg);
  const code = String(p.code ?? 'CODE');
  return (
    <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'center'] }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, padding: '10px 14px', background: bg, color: fg, border: `2px ${p.dashed === false ? 'solid' : 'dashed'} ${border}`, borderRadius: typeof p.radius === 'number' ? p.radius : 12 }}>
        <div>
          {p.label && <div style={{ fontSize: scaled(11), opacity: 0.75, textTransform: 'uppercase', letterSpacing: '.08em' }}>{String(p.label)}</div>}
          <div style={{ fontSize: scaled(typeof p.size === 'number' ? p.size : 22), fontWeight: 800, letterSpacing: '.12em' }}>{code}</div>
        </div>
        <button type="button" onClick={() => {
          if (ctx.preview) return;
          navigator.clipboard?.writeText(code).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }).catch(() => undefined);
          ctx.onAction({ type: 'copy', text: code });
        }} style={{ background: border, color: readableOn(border.startsWith('#') ? border : ctx.t.primary), border: 0, borderRadius: 8, padding: '8px 12px', fontSize: scaled(13), fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
          {copied ? String(p.copiedLabel ?? 'Copied') : String(p.copyLabel ?? 'Copy')}
        </button>
      </div>
    </div>
  );
}

function EmailForm({ p, ctx }: { p: Props; ctx: BlockCtx }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const bg = resolveColor(p.bg, ctx.t, ctx.t.primary);
  const fg = resolveColor(p.color, ctx.t, readableOn(bg));
  const radius = typeof p.radius === 'number' ? p.radius : ctx.t.buttonRadius;
  const stack = p.layout === 'stack';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state !== 'idle') return;
    if (ctx.preview) { setState('done'); return; }
    setState('busy'); setError('');
    try {
      if (p.hasSuccessCode) { const r = await apiCampaignSignup(ctx.storeId, ctx.campaignId, email.trim()); setCode(r.data?.discountCode ?? null); } // the code is handed out by the server, after signing up
      else await apiCampaignSubscribe(ctx.storeId, email.trim());
      setState('done'); ctx.onAction({ type: 'subscribed' });
    }
    catch (err) { setState('idle'); setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.'); }
  };
  if (state === 'done') return (
    <div role="status" style={{ fontWeight: 600, textAlign: 'center', fontSize: scaled(15), display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
      <div>{String(p.successText ?? 'Thank you! You are subscribed.')}</div>
      {code && <Coupon p={{ code, label: 'Your code', align: 'center' }} ctx={ctx} />}
    </div>
  );
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: stack ? 'column' : 'row', flexWrap: stack ? undefined : 'wrap', gap: 8 }}>
      <label style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }} htmlFor={`cp-em-${ctx.campaignId}`}>Email address</label>
      <input id={`cp-em-${ctx.campaignId}`} type="email" required autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={String(p.placeholder ?? 'Your email address')}
        style={{ flex: stack ? '0 0 auto' : '1 1 180px', width: stack ? '100%' : undefined, boxSizing: 'border-box', minWidth: 0, padding: '12px 14px', fontSize: 16, borderRadius: radius, border: '1px solid rgba(0,0,0,.18)', background: resolveColor(p.inputBg, ctx.t, '#ffffff'), color: resolveColor(p.inputColor, ctx.t, '#111827'), fontFamily: 'inherit' }} />
      <button type="submit" disabled={state === 'busy'} style={{ background: bg, color: fg, border: 0, borderRadius: radius, padding: '12px 20px', fontSize: scaled(15), fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', opacity: state === 'busy' ? 0.7 : 1 }}>
        {state === 'busy' ? '…' : String(p.buttonLabel ?? 'Subscribe')}
      </button>
      {error && <div role="alert" style={{ color: '#dc2626', fontSize: 13, flexBasis: '100%' }}>{error}</div>}
      {p.consentText && <div style={{ fontSize: 11, opacity: 0.7, flexBasis: '100%' }}>{String(p.consentText)}</div>}
    </form>
  );
}

function embedUrl(src: string, p: Props): { kind: 'iframe' | 'file'; url: string } {
  const yt = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,15})/.exec(src);
  const flags = (loopKey: string) => `autoplay=${p.autoplay ? 1 : 0}&${loopKey}&controls=${p.controls === false ? 0 : 1}`;
  if (yt) return { kind: 'iframe', url: `https://www.youtube-nocookie.com/embed/${yt[1]}?${flags(`loop=${p.loop ? 1 : 0}&playlist=${yt[1]}`)}&mute=${p.muted || p.autoplay ? 1 : 0}&playsinline=1` };
  const vm = /vimeo\.com\/(?:video\/)?(\d+)/.exec(src);
  if (vm) return { kind: 'iframe', url: `https://player.vimeo.com/video/${vm[1]}?${flags(`loop=${p.loop ? 1 : 0}`)}&muted=${p.muted || p.autoplay ? 1 : 0}` };
  return { kind: 'file', url: src };
}
const RATIOS: Record<string, string> = { '1:1': '1/1', '4:3': '4/3', '16:9': '16/9', '3:4': '3/4', '2:3': '2/3', '21:9': '21/9' };

/** One block drawn for its place in the popup (flow or floating). */
export function BlockView({ block, ctx, play, inFloat }: { block: CampaignBlock; ctx: BlockCtx; play: boolean; inFloat?: boolean }) {
  const p = block.props ?? {};
  let body: ReactNode = null;
  switch (block.type) {
    case 'heading': {
      const Tag = (p.level === 'h3' ? 'h3' : p.level === 'h4' ? 'h4' : 'h2') as 'h2' | 'h3' | 'h4';
      body = <Tag style={textCss(p, ctx, { size: 30, weight: 700, lh: 1.2 })}>{String(p.text ?? '')}</Tag>; break;
    }
    case 'text': body = <p style={textCss(p, ctx, { size: 15, weight: 400, lh: 1.55 })}>{String(p.text ?? '')}</p>; break;
    case 'button': body = <Button p={p} ctx={ctx} />; break;
    case 'image': {
      if (!p.src) { body = ctx.preview ? <div style={{ aspectRatio: '4/3', borderRadius: 12, background: 'rgba(120,120,120,.18)', display: 'grid', placeItems: 'center', fontSize: 12, opacity: 0.7 }}>Add an image</div> : null; break; }
      const shape = p.shape as string;
      const radius = shape === 'circle' ? '50%' : shape === 'arch' ? '999px 999px 12px 12px' : shape === 'blob' ? '63% 37% 54% 46% / 55% 48% 52% 45%' : (typeof p.radius === 'number' ? p.radius : ctx.t.imageRadius);
      const ratio = p.ratio && p.ratio !== 'auto' ? RATIOS[p.ratio as string] : undefined;
      const img = <img src={String(p.src)} alt={String(p.alt ?? '')} loading="lazy" draggable={false} style={{ display: 'block', width: '100%', height: ratio ? '100%' : 'auto', objectFit: (p.fit as CSSProperties['objectFit']) || 'cover', borderRadius: radius }} />;
      body = (
        <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'center'] }}>
          <div style={{ width: typeof p.width === 'number' ? p.width : '100%', maxWidth: '100%', aspectRatio: shape === 'circle' ? '1/1' : ratio, borderRadius: radius, overflow: 'hidden' }}>
            {p.href && !ctx.preview ? <a href={String(p.href)} onClick={e => { e.preventDefault(); ctx.onAction({ type: 'link', href: String(p.href), newTab: false }); }}>{img}</a> : img}
          </div>
        </div>
      ); break;
    }
    case 'video': {
      if (!p.src) { body = ctx.preview ? <div style={{ aspectRatio: '16/9', borderRadius: 12, background: 'rgba(120,120,120,.18)', display: 'grid', placeItems: 'center', fontSize: 12, opacity: 0.7 }}>Add a video link</div> : null; break; }
      const trim = readTrim(p, { start: 'start', end: 'end', progress: 'progress' });
      const e = embedUrl(String(p.src), p);
      if (e.kind === 'iframe' && trim.start) e.url += /youtube/.test(e.url) ? `&start=${whole(trim.start)}${trim.end ? `&end=${whole(trim.end)}` : ''}` : `#t=${whole(trim.start)}s`;
      const wrap: CSSProperties = { aspectRatio: p.ratio && p.ratio !== 'auto' ? RATIOS[p.ratio as string] : '16/9', borderRadius: typeof p.radius === 'number' ? p.radius : ctx.t.imageRadius, overflow: 'hidden', background: '#000', width: typeof p.width === 'number' ? p.width : '100%', maxWidth: '100%' };
      const place = (node: ReactNode) => <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'center'] }}>{node}</div>;
      body = place(e.kind === 'iframe'
        ? <div style={wrap}><iframe src={e.url} title="Video" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen style={{ width: '100%', height: '100%', border: 0 }} /></div>
        : <div style={wrap}><TrimVideo src={trim.start ? `${e.url}#t=${trim.start}` : e.url} trim={trim} poster={p.poster ? String(p.poster) : undefined} autoPlay={!!p.autoplay} loop={!!p.loop} muted={p.muted !== false || !!p.autoplay} controls={p.controls !== false} playsInline style={{ width: '100%', height: '100%', objectFit: (p.fit as CSSProperties['objectFit']) || 'cover' }} /></div>);
      break;
    }
    case 'icon': {
      const size = typeof p.size === 'number' ? p.size : 36;
      const bgc = p.bg ? resolveColor(p.bg, ctx.t, 'transparent') : 'transparent';
      const pad = typeof p.padding === 'number' ? p.padding : (p.bgShape && p.bgShape !== 'none' ? 14 : 0);
      const shape = (p.bgShape as string) || 'none';
      body = (
        <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'left'] }}>
          <span style={{ display: 'inline-flex', padding: pad, background: shape === 'none' ? 'transparent' : bgc === 'transparent' ? `${ctx.t.primary}22` : bgc, borderRadius: shape === 'circle' ? '50%' : shape === 'rounded' ? 14 : 0 }}>
            <CampaignIcon name={String(p.name ?? 'sparkles')} size={size} color={resolveColor(p.color, ctx.t, ctx.t.primary)} />
          </span>
        </div>
      ); break;
    }
    case 'illustration':
      body = (
        <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'center'] }}>
          <Illustration name={String(p.name ?? 'parcel') as IllustrationName} size={typeof p.size === 'number' ? p.size : 180} c1={resolveColor(p.color, ctx.t, ctx.t.primary)} c2={resolveColor(p.color2, ctx.t, ctx.t.accent)} />
        </div>
      ); break;
    case 'badge': {
      const bg = resolveColor(p.bg, ctx.t, ctx.t.primary);
      body = (
        <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'left'] }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: bg, color: resolveColor(p.color, ctx.t, readableOn(bg)), border: p.borderColor ? `1px solid ${resolveColor(p.borderColor, ctx.t, bg)}` : undefined, borderRadius: typeof p.radius === 'number' ? p.radius : 999, padding: '4px 12px', fontSize: scaled(typeof p.size === 'number' ? p.size : 12), fontWeight: typeof p.weight === 'number' ? p.weight : 700, textTransform: p.uppercase === false ? undefined : 'uppercase', letterSpacing: '.06em' }}>
            {p.icon && <CampaignIcon name={String(p.icon)} size={14} />}{String(p.text ?? '')}
          </span>
        </div>
      ); break;
    }
    case 'countdown': body = <Countdown p={p} ctx={ctx} blockId={block.id} />; break;
    case 'coupon': body = <Coupon p={p} ctx={ctx} />; break;
    case 'email_form': body = <EmailForm p={p} ctx={ctx} />; break;
    case 'float_card': {
      const bg = resolveColor(p.bg, ctx.t, '#ffffff');
      const fg = resolveColor(p.color, ctx.t, '#111827');
      const card = (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 16px', background: bg, color: fg, borderRadius: typeof p.radius === 'number' ? p.radius : 16, boxShadow: p.shadow === false ? undefined : '0 10px 30px rgba(0,0,0,.14)', maxWidth: '100%', textAlign: 'left' }}>
          {p.icon && <span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, flexShrink: 0, borderRadius: 12, background: resolveColor(p.iconBg, ctx.t, `${ctx.t.accent}33`) }}><CampaignIcon name={String(p.icon)} size={typeof p.size === 'number' ? p.size : 20} color={resolveColor(p.iconColor, ctx.t, ctx.t.primary)} /></span>}
          <span style={{ display: 'grid', gap: 2 }}>
            <span style={{ fontSize: scaled(14), fontWeight: 700, lineHeight: 1.25 }}>{String(p.title ?? '')}</span>
            {p.subtitle && <span style={{ fontSize: scaled(12), color: resolveColor(p.subColor, ctx.t, 'inherit'), opacity: p.subColor ? 1 : 0.7, lineHeight: 1.3 }}>{String(p.subtitle)}</span>}
          </span>
        </div>
      );
      body = p.href && !ctx.preview ? <a href={String(p.href)} style={{ textDecoration: 'none', color: 'inherit' }} onClick={e => { e.preventDefault(); ctx.onAction({ type: 'link', href: String(p.href), newTab: false }); }}>{card}</a> : card;
      break;
    }
    case 'shape':
      body = <div style={{ transform: p.rotate ? `rotate(${p.rotate}deg)` : undefined, display: 'inline-block', lineHeight: 0 }}><ShapeArt shape={String(p.shape ?? 'circle')} color={resolveColor(p.color, ctx.t, ctx.t.accent)} color2={resolveColor(p.color2, ctx.t, ctx.t.primary)} size={typeof p.size === 'number' ? p.size : 120} opacity={typeof p.opacity === 'number' ? p.opacity : 100} blur={typeof p.blur === 'number' ? p.blur : 0} /></div>;
      break;
    case 'divider': {
      const c = resolveColor(p.color, ctx.t, 'currentColor');
      const th = typeof p.thickness === 'number' ? p.thickness : 1;
      const w = typeof p.width === 'number' ? `${p.width}%` : '100%';
      const look = (p.look as string) || 'line';
      body = (
        <div style={{ display: 'flex', justifyContent: ALIGN_FLEX[(p.align as string) || 'center'] }}>
          {look === 'ornament'
            ? <div style={{ width: w, display: 'flex', alignItems: 'center', gap: 10, color: c, opacity: 0.8 }}><span style={{ flex: 1, height: th, background: 'currentColor' }} /><span style={{ fontSize: 14 }}>✦</span><span style={{ flex: 1, height: th, background: 'currentColor' }} /></div>
            : <div style={{ width: w, borderTop: `${th}px ${look === 'dots' ? 'dotted' : look === 'dashed' ? 'dashed' : 'solid'} ${c}`, opacity: 0.6 }} />}
        </div>
      ); break;
    }
    case 'spacer': body = <div style={{ height: typeof p.height === 'number' ? p.height : 16 }} aria-hidden />; break;
  }
  if (body === null) return null;
  return <Styled block={block} play={play} extra={inFloat ? { maxWidth: '100%' } : undefined}>{body}</Styled>;
}
