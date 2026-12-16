import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { BlockView, readableOn, resolveColor, type BlockCtx } from './campaignBlocks';
import { patternCss } from './campaignArt';
import { KIND_INFO, type CampaignAction, type CampaignBlock, type CampaignDesign, type CampaignKind, type ThemeTokens } from './campaignTypes';

/** The ONE renderer for every popup / banner / bar / gate, on every theme. It only reads the theme's tokens (colours, font,
 *  button shape) and the campaign's own design; nothing here belongs to a particular theme. */

export interface EditHooks { selectedId: string | null; onSelect: (id: string | null) => void; onMoveFloat: (id: string, x: number, y: number) => void }
export interface CampaignLike { id: string; kind: CampaignKind; design: CampaignDesign }

const WIDTHS: Record<string, string> = { xs: '340px', sm: '440px', md: '580px', lg: '780px', xl: '1000px', full: '100%' };
const SHADOWS: Record<string, string> = { none: 'none', soft: '0 4px 18px rgba(0,0,0,.10)', medium: '0 14px 40px rgba(0,0,0,.20)', strong: '0 24px 70px rgba(0,0,0,.35)' };
const BLOB = '63% 37% 54% 46% / 55% 48% 52% 45%';

export function kindDefaults(kind: CampaignKind): Required<Pick<CampaignDesign, 'width' | 'paddingX' | 'paddingY' | 'shape' | 'radius'>> & { position: NonNullable<CampaignDesign['position']> } {
  switch (kind) {
    case 'top_bar': return { width: 'full', paddingX: 16, paddingY: 10, shape: 'square', radius: 0, position: 'top' };
    case 'sticky_bar': return { width: 'full', paddingX: 16, paddingY: 10, shape: 'square', radius: 0, position: 'bottom' };
    case 'notice_banner': return { width: 'full', paddingX: 32, paddingY: 28, shape: 'rounded', radius: 24, position: 'top' };
    case 'slide_in': return { width: 'xs', paddingX: 20, paddingY: 20, shape: 'rounded', radius: 18, position: 'bottom-right' };
    case 'side_drawer': return { width: 'sm', paddingX: 28, paddingY: 28, shape: 'square', radius: 0, position: 'right' };
    case 'fullscreen': return { width: 'full', paddingX: 48, paddingY: 48, shape: 'square', radius: 0, position: 'center' };
    case 'floating_button': return { width: 'auto', paddingX: 0, paddingY: 0, shape: 'pill', radius: 999, position: 'bottom-right' };
    default: return { width: 'md', paddingX: 32, paddingY: 32, shape: 'rounded', radius: 20, position: 'center' };
  }
}

export function fontStack(f: string | undefined, t: ThemeTokens): string {
  switch (f) {
    case 'serif': return "Georgia, 'Times New Roman', serif";
    case 'mono': return "ui-monospace, Menlo, Consolas, monospace";
    case 'rounded': return "'Nunito', 'Trebuchet MS', system-ui, sans-serif";
    default: {
      const f = (t.font || '').trim();
      if (!f) return 'inherit';
      return f.includes(',') || /^['"]/.test(f) ? f : `'${f}', system-ui, sans-serif`;
    }
  }
}

function withAlpha(hex: string, pct: number): string {
  const m = /^#([0-9a-f]{6})/i.exec(hex);
  if (!m) return `rgba(0,0,0,${pct / 100})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(100, pct)) / 100})`;
}

const CP_CSS = `
.cp-grid{display:grid}
@container cp (max-width:560px){.cp-grid.cp-stack{grid-template-columns:minmax(0,1fr)!important}.cp-hm{display:none!important}.cp-pm{padding-left:max(14px,calc(var(--cp-px,32px)*.6))!important;padding-right:max(14px,calc(var(--cp-px,32px)*.6))!important}}
@keyframes cp-float{0%,100%{transform:translate(-50%,-50%) rotate(var(--cp-r,0deg))}50%{transform:translate(-50%,calc(-50% - 10px)) rotate(var(--cp-r,0deg))}}
@keyframes cp-pulse{0%,100%{transform:translate(-50%,-50%) rotate(var(--cp-r,0deg)) scale(1)}50%{transform:translate(-50%,-50%) rotate(var(--cp-r,0deg)) scale(1.07)}}
@keyframes cp-spin{to{transform:translate(-50%,-50%) rotate(calc(var(--cp-r,0deg) + 360deg))}}
@keyframes cp-bounce{0%,100%{transform:translate(-50%,-50%) rotate(var(--cp-r,0deg))}40%{transform:translate(-50%,calc(-50% - 14px)) rotate(var(--cp-r,0deg))}60%{transform:translate(-50%,calc(-50% - 6px)) rotate(var(--cp-r,0deg))}}
@keyframes cp-sway{0%,100%{transform:translate(-50%,-50%) rotate(calc(var(--cp-r,0deg) - 4deg))}50%{transform:translate(-50%,-50%) rotate(calc(var(--cp-r,0deg) + 4deg))}}
.cp-fa-float{animation:cp-float 4s ease-in-out infinite}.cp-fa-pulse{animation:cp-pulse 2.4s ease-in-out infinite}.cp-fa-spin{animation:cp-spin 18s linear infinite}.cp-fa-bounce{animation:cp-bounce 2.2s ease-in-out infinite}.cp-fa-sway{animation:cp-sway 3.6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){[class*="cp-fa-"]{animation:none!important}}
.cp-anim{transition:opacity var(--cp-dur,.35s) ease,transform var(--cp-dur,.35s) cubic-bezier(.22,.61,.36,1)}
.cp-pre.cp-in-fade{opacity:0}.cp-pre.cp-in-slide-up{opacity:0;transform:translateY(40px)}.cp-pre.cp-in-slide-down{opacity:0;transform:translateY(-40px)}
.cp-pre.cp-in-slide-left{opacity:0;transform:translateX(-60px)}.cp-pre.cp-in-slide-right{opacity:0;transform:translateX(60px)}
.cp-pre.cp-in-zoom{opacity:0;transform:scale(.9)}.cp-pre.cp-in-bounce{opacity:0;transform:translateY(60px) scale(.92)}.cp-pre.cp-in-flip{opacity:0;transform:perspective(700px) rotateX(-40deg)}
.cp-out.cp-out-fade{opacity:0}.cp-out.cp-out-slide-up{opacity:0;transform:translateY(-30px)}.cp-out.cp-out-slide-down{opacity:0;transform:translateY(30px)}.cp-out.cp-out-zoom{opacity:0;transform:scale(.92)}
@media (prefers-reduced-motion:reduce){.cp-anim{transition:none}}
`;

/** The painted background of the box (colour, gradient, picture, video, pattern) plus the optional dark veil. */
function Background({ design, t }: { design: CampaignDesign; t: ThemeTokens }) {
  const bg = design.background ?? {};
  const type = bg.type as string | undefined;
  const color = resolveColor(bg.color, t, t.bg);
  const color2 = resolveColor(bg.color2, t, t.primary);
  const css: CSSProperties = {};
  if (type === 'none') css.background = 'transparent';
  else if (type === 'gradient') css.background = `linear-gradient(${typeof bg.angle === 'number' ? bg.angle : 135}deg, ${color}, ${color2})`;
  else if (type === 'pattern') {
    const pc = resolveColor(bg.patternColor, t, t.primary);
    const pat = patternCss(String(bg.pattern ?? 'dots'), pc.startsWith('#') ? pc : t.primary, (typeof bg.patternOpacity === 'number' ? bg.patternOpacity : 18) / 100, typeof bg.patternSize === 'number' ? bg.patternSize : 28);
    css.backgroundColor = color; css.backgroundImage = pat.backgroundImage; css.backgroundSize = pat.backgroundSize;
  } else if (type === 'image' && bg.image) {
    const veil = typeof bg.overlayOpacity === 'number' && bg.overlayOpacity > 0 ? `linear-gradient(${withAlpha(resolveColor(bg.overlayColor, t, '#000000'), bg.overlayOpacity)},${withAlpha(resolveColor(bg.overlayColor, t, '#000000'), bg.overlayOpacity)}), ` : '';
    css.backgroundColor = color; css.backgroundImage = `${veil}url("${String(bg.image).replace(/"/g, '%22')}")`;
    css.backgroundSize = bg.imageFit === 'contain' ? 'contain' : 'cover'; css.backgroundPosition = String(bg.imagePos ?? 'center'); css.backgroundRepeat = 'no-repeat';
  } else css.background = color;
  const showVideo = type === 'video' && bg.video;
  return (
    <div aria-hidden style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', ...css }}>
      {showVideo && <video src={String(bg.video)} autoPlay muted loop playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
      {showVideo && typeof bg.overlayOpacity === 'number' && bg.overlayOpacity > 0 && <div style={{ position: 'absolute', inset: 0, background: withAlpha(resolveColor(bg.overlayColor, t, '#000000'), bg.overlayOpacity) }} />}
      {typeof bg.blur === 'number' && bg.blur > 0 && type === 'image' && <div style={{ position: 'absolute', inset: 0, backdropFilter: `blur(${bg.blur}px)` }} />}
    </div>
  );
}

export interface BoxProps {
  campaign: CampaignLike; tokens: ThemeTokens; storeId: string; preview: boolean; onAction: (a: CampaignAction) => void; onClose: () => void; edit?: EditHooks; play?: boolean;
}

export function CampaignBox({ campaign, tokens: t, storeId, preview, onAction, onClose, edit, play = true }: BoxProps) {
  const { kind, design } = campaign;
  const def = kindDefaults(kind);
  const boxRef = useRef<HTMLDivElement>(null);
  const columns = Math.max(1, Math.min(4, design.columns ?? 1));
  const widthKey = design.width ?? def.width;
  const widthCss = widthKey === 'auto' ? undefined : WIDTHS[widthKey] ?? WIDTHS.md;
  const shape = design.shape ?? def.shape;
  const R = design.radius ?? def.radius;
  const borderRadius = shape === 'pill' ? 999 : shape === 'square' ? 0 : shape === 'arch' ? `240px 240px ${R}px ${R}px` : shape === 'blob' ? BLOB : R;
  const bg = design.background ?? {};
  const bgType = bg.type as string | undefined;
  const baseColor = resolveColor(bg.color, t, t.bg);
  const darkBg = bgType === 'image' || bgType === 'video' ? (typeof bg.overlayOpacity === 'number' && bg.overlayOpacity >= 35) : bgType === 'none' ? false : baseColor.startsWith('#') && readableOn(baseColor) === '#ffffff' && bgType !== 'gradient';
  const textColor = design.textColor ? resolveColor(design.textColor, t, t.text) : bgType === 'gradient' ? readableOn(resolveColor(bg.color, t, t.bg)) : darkBg ? '#ffffff' : (baseColor.startsWith('#') ? readableOn(baseColor) : t.text);
  const border = design.border ?? {};
  const px = design.paddingX ?? def.paddingX;
  const py = design.paddingY ?? def.paddingY;
  const gap = design.gap ?? 20;
  const template = design.columnWidths && design.columnWidths.length === columns ? design.columnWidths.map(n => `minmax(0,${n}fr)`).join(' ') : `repeat(${columns}, minmax(0,1fr))`;
  const fontFor = (f?: string) => fontStack(f, t);
  const ctx: BlockCtx = useMemo(() => ({ t, storeId, campaignId: campaign.id, preview, onAction, fontFor }), [t, storeId, campaign.id, preview, onAction]); // eslint-disable-line react-hooks/exhaustive-deps
  const blocks = (design.blocks ?? []).filter(b => edit || !b.hidden);
  const flowBlocks = blocks.filter(b => !b.float);
  const floatBlocks = blocks.filter(b => b.float);
  const cb = design.closeButton ?? {};
  const showClose = cb.show ?? (kind !== 'age_gate' && kind !== 'floating_button');
  const closeBg = resolveColor(cb.bg, t, cb.look === 'plain' ? 'transparent' : 'rgba(0,0,0,.55)');
  const closeFg = resolveColor(cb.color, t, cb.look === 'plain' ? textColor : '#ffffff');
  const closePos = (cb.position as string) || 'inside-right';
  const closeStyle: CSSProperties = {
    position: 'absolute', top: closePos === 'outside' ? -14 : 10, [closePos === 'inside-left' ? 'left' : 'right']: closePos === 'outside' ? -14 : 10, zIndex: 40, width: 32, height: 32, display: 'grid', placeItems: 'center', cursor: 'pointer',
    border: 0, borderRadius: cb.look === 'pill' ? 999 : '50%', background: closeBg, color: closeFg, padding: 0,
  };
  const isBar = KIND_INFO[kind].slot === 'top' || kind === 'sticky_bar';
  const dragRef = useRef<{ id: string } | null>(null);
  const clearOfClose = showClose && isBar && closePos !== 'outside';
  const padLeft = clearOfClose && closePos === 'inside-left' ? Math.max(px, 52) : px;
  const padRight = clearOfClose && closePos !== 'inside-left' ? Math.max(px, 52) : px;

  const startDrag = (e: React.PointerEvent, id: string) => {
    if (!edit) return;
    e.preventDefault(); e.stopPropagation();
    edit.onSelect(id);
    dragRef.current = { id };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const moveDrag = (e: React.PointerEvent) => {
    if (!edit || !dragRef.current || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const x = Math.round(Math.max(-20, Math.min(120, ((e.clientX - r.left) / r.width) * 100)) * 2) / 2;
    const y = Math.round(Math.max(-20, Math.min(120, ((e.clientY - r.top) / r.height) * 100)) * 2) / 2;
    edit.onMoveFloat(dragRef.current.id, x, y);
  };
  const endDrag = () => { dragRef.current = null; };

  const outline = (b: CampaignBlock): CSSProperties | undefined => edit && edit.selectedId === b.id ? { outline: '2px dashed #6366f1', outlineOffset: 3, borderRadius: 4 } : undefined;

  return (
    <div
      ref={boxRef}
      data-cp-box={campaign.id}
      onClick={edit ? () => edit.onSelect(null) : undefined}
      style={{
        position: 'relative', width: widthCss ?? 'auto', maxWidth: design.maxWidth ? Math.min(design.maxWidth, 4000) : '100%', minHeight: design.minHeight || undefined, borderRadius,
        boxShadow: design.shadow === 'glow' ? `0 0 60px ${withAlpha(t.primary.startsWith('#') ? t.primary : '#6366f1', 45)}` : SHADOWS[design.shadow ?? (isBar ? 'none' : 'medium')],
        border: border.width ? `${border.width}px ${(border.style as string) || 'solid'} ${resolveColor(border.color, t, t.primary)}` : undefined,
        color: textColor, fontFamily: fontFor(design.font), ['--cp-scale' as string]: design.fontScale ?? 1, ['--cp-px' as string]: `${px}px`,
        containerType: widthCss ? 'inline-size' : undefined, containerName: widthCss ? 'cp' : undefined, boxSizing: 'border-box', textAlign: 'start',
      }}
    >
      <style href="cp-css" precedence="low">{CP_CSS}</style>
      {shape === 'ticket'
        ? <div style={{ position: 'absolute', inset: 0, WebkitMask: 'radial-gradient(circle 14px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 14px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat', mask: 'radial-gradient(circle 14px at 0 50%, #0000 98%, #000) left / 51% 100% no-repeat, radial-gradient(circle 14px at 100% 50%, #0000 98%, #000) right / 51% 100% no-repeat' }}><Background design={design} t={t} /></div>
        : <Background design={design} t={t} />}
      {/* in a bar the close button sits in the row itself, so keep the last column clear of it */}
      <div className="cp-pm" style={{ position: 'relative', zIndex: 2, padding: `${py}px ${padRight}px ${py}px ${padLeft}px` }}>
        <div className={`cp-grid${design.stackOnPhone === false ? '' : ' cp-stack'}`} style={{ gridTemplateColumns: template, gap, alignItems: design.valign ?? 'center' }}>
          {Array.from({ length: columns }, (_, ci) => (
            <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: Math.max(8, Math.round(gap * 0.6)), minWidth: 0 }}>
              {flowBlocks.filter(b => Math.min(columns, Math.max(1, b.column ?? 1)) === ci + 1).map(b => (
                edit
                  ? <div key={b.id} data-cp-block={b.id} onClick={e => { e.stopPropagation(); edit.onSelect(b.id); }} style={{ cursor: 'pointer', opacity: b.hidden ? 0.35 : 1, ...outline(b) }}><div style={{ pointerEvents: 'none' }}><BlockView block={b} ctx={ctx} play={false} /></div></div>
                  : <BlockView key={b.id} block={b} ctx={ctx} play={play} />
              ))}
            </div>
          ))}
        </div>
      </div>
      {floatBlocks.map(b => {
        const f = b.float!;
        return (
          <div
            key={b.id} data-cp-block={b.id} className={`${f.mobile === 'hide' ? 'cp-hm ' : ''}${f.anim && f.anim !== 'none' && !edit ? `cp-fa-${f.anim}` : ''}`}
            onPointerDown={edit ? e => startDrag(e, b.id) : undefined} onPointerMove={edit ? moveDrag : undefined} onPointerUp={edit ? endDrag : undefined}
            style={{
              // layer 1-3 sits BEHIND the text and pictures (decorations), 4+ in front (cards, stickers)
              position: 'absolute', left: `${f.x}%`, top: `${f.y}%`, zIndex: f.z <= 3 ? 1 : 10 + f.z, width: f.w ?? undefined, maxWidth: '70%', transform: `translate(-50%,-50%) rotate(${f.rotate}deg)`, ['--cp-r' as string]: `${f.rotate}deg`,
              cursor: edit ? 'grab' : undefined, touchAction: edit ? 'none' : undefined, opacity: edit && b.hidden ? 0.35 : undefined, ...(edit ? outline(b) : {}), ...(b.type === 'shape' ? { pointerEvents: edit ? 'auto' : 'none' } : {}),
            }}
          >
            <div style={{ pointerEvents: edit ? 'none' : undefined }}><BlockView block={b} ctx={ctx} play={play && !edit} inFloat /></div>
          </div>
        );
      })}
      {showClose && (
        <button type="button" aria-label="Close" onClick={e => { e.stopPropagation(); if (!edit) onClose(); }} style={closeStyle}>
          <X size={cb.look === 'plain' ? 20 : 17} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}

// ── placement + open / close animation ───────────────────────────────────────────
const POS_FLEX: Record<string, { j: string; a: string }> = {
  center: { j: 'center', a: 'center' }, top: { j: 'center', a: 'flex-start' }, bottom: { j: 'center', a: 'flex-end' }, left: { j: 'flex-start', a: 'center' }, right: { j: 'flex-end', a: 'center' },
  'top-left': { j: 'flex-start', a: 'flex-start' }, 'top-right': { j: 'flex-end', a: 'flex-start' }, 'bottom-left': { j: 'flex-start', a: 'flex-end' }, 'bottom-right': { j: 'flex-end', a: 'flex-end' },
};
const DURATION = { fast: '.2s', normal: '.35s', slow: '.6s' } as const;

export interface FrameProps extends Omit<BoxProps, 'onClose'> {
  open: boolean; onClose: (reason: 'x' | 'backdrop' | 'esc') => void; onClosed: () => void;
  /** Draw inside the parent (editor preview stage) instead of over the whole page. */
  contained?: boolean; edit?: EditHooks;
}

export function CampaignFrame(props: FrameProps) {
  const { campaign, tokens: t, open, onClose, onClosed, contained, edit } = props;
  const { kind, design } = campaign;
  const def = kindDefaults(kind);
  const slot = KIND_INFO[kind].slot;
  const [state, setState] = useState<'pre' | 'in' | 'out'>(edit ? 'in' : 'pre');
  const dialogRef = useRef<HTMLDivElement>(null);
  const speed = DURATION[design.speed ?? 'normal'];
  const defaultIn = kind === 'side_drawer' ? (((design.position ?? def.position) === 'left') ? 'slide-left' : 'slide-right') : kind === 'top_bar' || kind === 'notice_banner' ? 'slide-down' : kind === 'slide_in' || kind === 'sticky_bar' || kind === 'floating_button' ? 'slide-up' : 'zoom';
  const animIn = design.animationIn && design.animationIn !== 'none' ? design.animationIn : design.animationIn === 'none' ? 'none' : defaultIn;
  const animOut = design.animationOut && design.animationOut !== 'none' ? design.animationOut : 'fade';
  const modal = slot === 'overlay';

  useEffect(() => {
    if (!open || edit) return;
    const id = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setState('in')));
    return () => window.cancelAnimationFrame(id);
  }, [open, edit]);
  const closedTimer = useRef<number | null>(null);
  const onClosedRef = useRef(onClosed);
  useEffect(() => { onClosedRef.current = onClosed; }, [onClosed]);
  useEffect(() => {
    if (open || edit || closedTimer.current !== null) return;
    setState('out');
    // not cleared when the state flips to "out" (that cleanup used to cancel the timer and the frame never left the page)
    closedTimer.current = window.setTimeout(() => onClosedRef.current(), parseFloat(speed) * 1000 + 30);
  }, [open, edit, speed]);
  useEffect(() => () => { if (closedTimer.current !== null) window.clearTimeout(closedTimer.current); }, []);

  // keyboard + focus for blocking kinds
  useEffect(() => {
    if (!modal || edit || contained) return;
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && kind !== 'age_gate') onClose('esc'); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [modal, edit, contained, kind, onClose]);

  const animClass = `cp-anim ${state === 'pre' && animIn !== 'none' ? `cp-pre cp-in-${animIn}` : ''} ${state === 'out' ? `cp-out cp-out-${animOut}` : ''}`;
  const animVars = { ['--cp-dur' as string]: speed } as CSSProperties;
  const pos = design.position ?? def.position;
  const ox = design.offsetX ?? 20; const oy = design.offsetY ?? 20;
  const abs = contained ? 'absolute' : 'fixed';
  const box = <CampaignBox {...props} onClose={() => onClose('x')} play={state === 'in' && !edit} />;
  const label = kind === 'age_gate' ? 'Age check' : 'Message from the store';

  let node: ReactNode;
  if (slot === 'top') {
    node = (
      <div className={animClass} style={{ ...animVars, position: design.sticky && !contained ? 'sticky' : 'relative', top: design.sticky ? 0 : undefined, zIndex: 70, padding: kind === 'notice_banner' ? '12px 16px' : 0, display: 'flex', justifyContent: 'center' }} role="region" aria-label={label} data-cp-top={contained || edit ? undefined : ''}>
        {box}
      </div>
    );
  } else if (kind === 'sticky_bar') {
    node = <div className={animClass} style={{ ...animVars, position: abs, left: 0, right: 0, bottom: 0, zIndex: 880, display: 'flex', justifyContent: 'center' }} role="region" aria-label={label}>{box}</div>;
  } else if (kind === 'slide_in' || kind === 'floating_button') {
    const f = POS_FLEX[pos] ?? POS_FLEX['bottom-right'];
    node = (
      <div style={{ position: abs, inset: 0, zIndex: 890, pointerEvents: 'none', display: 'flex', justifyContent: f.j, alignItems: f.a, padding: `${oy}px ${ox}px` }}>
        <div className={animClass} style={{ ...animVars, pointerEvents: 'auto', maxWidth: '100%' }} role="region" aria-label={label}>{box}</div>
      </div>
    );
  } else {
    // blocking kinds: backdrop + dialog
    const ov = design.overlay ?? {};
    const on = ov.on !== false;
    const veil = on ? withAlpha(resolveColor(ov.color, t, '#000000'), typeof ov.opacity === 'number' ? ov.opacity : 55) : 'transparent';
    const f = kind === 'side_drawer' ? (pos === 'left' ? POS_FLEX.left : POS_FLEX.right) : kind === 'fullscreen' ? POS_FLEX.center : POS_FLEX[pos] ?? POS_FLEX.center;
    const closeOnBackdrop = ov.closeOnClick !== false && kind !== 'age_gate' && kind !== 'fullscreen';
    node = (
      <div
        data-lenis-prevent={contained ? undefined : ''}
        className={`cp-anim ${state === 'pre' ? 'cp-pre cp-in-fade' : ''} ${state === 'out' ? 'cp-out cp-out-fade' : ''}`}
        onMouseDown={e => { if (closeOnBackdrop && e.target === e.currentTarget && !edit) onClose('backdrop'); }}
        style={{ ...animVars, position: abs, inset: 0, zIndex: 1000, background: veil, backdropFilter: on && ov.blur ? `blur(${ov.blur}px)` : undefined, display: 'flex', justifyContent: f.j, alignItems: kind === 'side_drawer' ? 'stretch' : f.a, padding: kind === 'fullscreen' || kind === 'side_drawer' ? 0 : `${oy === 20 ? 16 : oy}px ${ox === 20 ? 16 : ox}px`, overflow: 'auto', overscrollBehavior: 'contain' }}
      >
        <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className={animClass.replace('cp-anim', 'cp-anim')} style={{ ...animVars, outline: 'none', maxWidth: '100%', display: 'flex', margin: kind === 'fullscreen' || kind === 'side_drawer' ? 0 : 'auto', width: kind === 'fullscreen' ? '100%' : undefined, minHeight: kind === 'fullscreen' || kind === 'side_drawer' ? '100%' : undefined, alignItems: 'stretch' }}>
          <div style={{ display: 'flex', width: '100%', minHeight: '100%', alignItems: kind === 'fullscreen' ? 'center' : 'stretch', justifyContent: 'center' }}>{box}</div>
        </div>
      </div>
    );
  }
  if (contained || slot === 'top') return <>{node}</>;
  return createPortal(node, document.body);
}
