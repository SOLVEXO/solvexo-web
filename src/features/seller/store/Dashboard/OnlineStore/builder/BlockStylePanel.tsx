import { useState } from 'react';
import { TextStylePanel, Slide } from './TextStylePanel';

/** No-code Style panel for ANY block: stored in `settings.style` (read by `storefront-themes/blockStyle.ts`). */
type Style = Record<string, unknown>;

const inp = 'w-full px-2 py-1.5 text-[12px] border border-bone rounded-lg text-charcoal bg-white outline-none';

function Num({ label, value, onChange, min = 0, max = 300 }: { label: string; value: unknown; onChange: (v: number | undefined) => void; min?: number; max?: number }) {
  return (
    <label className="flex flex-col gap-1 text-[11px] text-slate">
      {label}
      <input type="number" className={inp} min={min} max={max} value={typeof value === 'number' ? value : ''} placeholder="Auto"
        onChange={e => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
    </label>
  );
}

function Pick({ label, value, options, onChange }: { label: string; value: unknown; options: [string, string][]; onChange: (v: string | undefined) => void }) {
  return (
    <label className="flex flex-col gap-1 text-[11px] text-slate">
      {label}
      <select className={inp} value={typeof value === 'string' ? value : ''} onChange={e => onChange(e.target.value || undefined)}>
        <option value="">Default</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function Color({ label, value, onChange }: { label: string; value: unknown; onChange: (v: string | undefined) => void }) {
  const on = typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className="flex flex-col gap-1 text-[11px] text-slate">
      {label}
      <div className="flex items-center gap-2">
        <input type="color" aria-label={label} className="h-8 w-10 rounded border border-bone bg-white" value={on ? (value as string) : '#000000'} onChange={e => onChange(e.target.value)} />
        {on ? <button type="button" className="text-[11px] underline" onClick={() => onChange(undefined)}>Clear</button> : <span>Default</span>}
      </div>
    </div>
  );
}

/** Blocks whose section renderer does not draw per-block styles yet (no PreviewBlock): the panel is hidden so it never promises what it cannot do. */
const NO_STYLE = new Set(['nav_link', 'footer_column']);
export function styleSupported(type: string): boolean {
  return !NO_STYLE.has(type) && !type.startsWith('blog_');
}

export function BlockStylePanel({ settings, onChange, variant = 'block' }: { settings: Record<string, any>; onChange: (next: Record<string, any>) => void; variant?: 'block' | 'nav' }) {
  const nav = variant === 'nav'; // menu links: no animation, margins, width or position (they would fight the menu layout)
  const [open, setOpen] = useState(false);
  const style: Style = (settings.style && typeof settings.style === 'object') ? settings.style : {};
  // Rarely used controls stay behind "More options" so a first-time seller sees only the basics; they open by themselves when one is already set.
  const ADVANCED = ['rotate', 'hardShadowColor', 'hardShadowX', 'hardShadowY', 'animationEase', 'animationDuration', 'animationDelay', 'loop', 'loopSeconds'];
  const [advOpen, setAdvOpen] = useState(false);
  const adv = advOpen || ADVANCED.some(k => style[k] !== undefined);
  const set = (key: string, v: unknown) => {
    const next = { ...style };
    if (v === undefined || v === '') delete next[key]; else next[key] = v;
    // the new size keys replace the older direct-children ones
    if (key === 'textSize') delete next.fontSize;
    if (key === 'textSizeMobile') delete next.fontSizeMobile;
    const rest = { ...settings };
    if (Object.keys(next).length) rest.style = next; else delete rest.style;
    onChange(rest);
  };
  const count = Object.keys(style).length;
  return (
    <div className="mt-2 border-t border-bone pt-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate">
        <span>Style{count ? ` (${count})` : ''}</span><span>{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-3">
          <p className="text-[10.5px] font-semibold text-slate">Text</p>
          <TextStylePanel style={style} setKey={set} scope="block" />
          <div className="grid grid-cols-2 gap-2">
            <Pick label="Text align" value={style.textAlign} onChange={v => set('textAlign', v)} options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['justify', 'Justify']]} />
          </div>
          <p className="text-[10.5px] font-semibold text-slate">Space (px)</p>
          <div className="grid grid-cols-2 gap-2">
            {!nav && <Num label="Margin top" value={style.marginTop} min={-200} onChange={v => set('marginTop', v)} />}
            {!nav && <Num label="Margin bottom" value={style.marginBottom} min={-200} onChange={v => set('marginBottom', v)} />}
            <Num label="Padding top" value={style.paddingTop} onChange={v => set('paddingTop', v)} />
            <Num label="Padding bottom" value={style.paddingBottom} onChange={v => set('paddingBottom', v)} />
            <Num label="Padding left" value={style.paddingLeft} onChange={v => set('paddingLeft', v)} />
            <Num label="Padding right" value={style.paddingRight} onChange={v => set('paddingRight', v)} />
          </div>
          <p className="text-[10.5px] font-semibold text-slate">Box</p>
          <div className="grid grid-cols-2 gap-2">
            <Color label="Background" value={style.backgroundColor} onChange={v => set('backgroundColor', v)} />
            <Color label="Border colour" value={style.borderColor} onChange={v => set('borderColor', v)} />
            <Num label="Border width" value={style.borderWidth} max={12} onChange={v => set('borderWidth', v)} />
            <Num label="Corner radius" value={style.borderRadius} max={200} onChange={v => set('borderRadius', v)} />
            <Pick label="Shadow" value={style.shadow} onChange={v => set('shadow', v)} options={[['soft', 'Soft'], ['medium', 'Medium'], ['strong', 'Strong']]} />
            <Num label="Opacity (%)" value={style.opacity} max={100} onChange={v => set('opacity', v)} />
            {adv && <Num label="Rotate (°, negative = left)" value={style.rotate} min={-180} max={180} onChange={v => set('rotate', v)} />}
            {adv && <Color label="Flat shadow colour" value={style.hardShadowColor} onChange={v => set('hardShadowColor', v)} />}
            {adv && <Num label="Flat shadow right (px)" value={style.hardShadowX} min={-100} max={100} onChange={v => set('hardShadowX', v)} />}
            {adv && <Num label="Flat shadow down (px)" value={style.hardShadowY} min={-100} max={100} onChange={v => set('hardShadowY', v)} />}
            {!nav && <Num label="Max width (px)" value={style.maxWidth} min={40} max={2000} onChange={v => set('maxWidth', v)} />}
            {!nav && <Pick label="Position" value={style.align} onChange={v => set('align', v)} options={[['center', 'Centre'], ['right', 'Right']]} />}
          </div>
          <p className="text-[10.5px] font-semibold text-slate">Behaviour</p>
          <div className="grid grid-cols-2 gap-2">
            <Pick label="On hover" value={style.hover} onChange={v => set('hover', v)} options={[['lift', 'Lift up'], ['zoom', 'Zoom'], ['fade', 'Fade'], ['shadow', 'Add shadow'], ['tilt', 'Tilt'], ['glow', 'Glow'], ['straighten', 'Straighten (when rotated)']]} />
            <Pick label="Show on" value={style.visibility} onChange={v => set('visibility', v)} options={[['desktop', 'Desktop only'], ['mobile', 'Phone only']]} />
          </div>
          {!nav && <p className="text-[10.5px] font-semibold text-slate">Animation</p>}
          {!nav && <div className="grid grid-cols-2 gap-2">
            <Pick label="When it appears" value={style.animation} onChange={v => set('animation', v)} options={[['fade', 'Fade in'], ['slide-up', 'Slide up'], ['slide-down', 'Slide down'], ['slide-left', 'Slide from left'], ['slide-right', 'Slide from right'], ['zoom', 'Zoom in'], ['zoom-out', 'Zoom out'], ['blur', 'Blur in'], ['rotate', 'Rotate in'], ['flip', 'Flip in'], ['bounce', 'Bounce up'], ['wipe', 'Wipe (left to right)']]} />
            <Pick label="Speed" value={style.animationSpeed} onChange={v => set('animationSpeed', v)} options={[['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow'], ['very-slow', 'Very slow']]} />
            {adv && <Pick label="Easing" value={style.animationEase} onChange={v => set('animationEase', v)} options={[['smooth', 'Smooth'], ['ease-out', 'Soft stop'], ['bouncy', 'Bouncy'], ['linear', 'Even']]} />}
          </div>}
          {!nav && adv && (
            <div className="flex flex-col gap-3">
              <Slide label="Animation time (replaces Speed)" value={style.animationDuration} onChange={v => set('animationDuration', v)} min={100} max={4000} hardMin={20} hardMax={60000} step={50} unit="ms" fallback={600} hint="Your own duration in milliseconds. Empty = the Speed choice above." />
              <Slide label="Delay before it starts" value={style.animationDelay} onChange={v => set('animationDelay', v)} min={0} max={3000} hardMin={0} hardMax={60000} step={50} unit="ms" fallback={0} />
              <Pick label="Keeps moving" value={style.loop} onChange={v => set('loop', v)} options={[['float', 'Float'], ['pulse', 'Pulse'], ['spin', 'Slow spin'], ['shake', 'Shake']]} />
              {!!style.loop && <Slide label="Loop time (one round)" value={style.loopSeconds} onChange={v => set('loopSeconds', v)} min={0.2} max={30} hardMin={0.1} hardMax={600} step={0.1} unit="s" fallback={3} />}
            </div>
          )}
          {!ADVANCED.some(k => style[k] !== undefined) && <button type="button" className="self-start text-[11px] font-semibold underline text-slate" onClick={() => setAdvOpen(o => !o)}>{advOpen ? 'Fewer options' : 'More options (rotate, flat shadow, easing, timing, looping)'}</button>}
          {count > 0 && <button type="button" className="self-start text-[11px] underline text-slate" onClick={() => { const r = { ...settings }; delete r.style; onChange(r); }}>Reset style</button>}
        </div>
      )}
    </div>
  );
}

/** Editor list name of a Free Layout item: "Heading: Welcome", "Button: Shop now", "Image"... */
export function layoutItemLabel(s: Record<string, any>): string {
  const names: Record<string, string> = { heading: 'Heading', text: 'Text', button: 'Button', image: 'Image', video: 'Video', badge: 'Badge', spacer: 'Empty space', divider: 'Divider' };
  const base = names[String(s.kind)] ?? 'Item';
  const detail = String(s.kind === 'button' ? s.buttonLabel ?? '' : s.kind === 'heading' || s.kind === 'text' || s.kind === 'badge' ? s.text ?? '' : '').trim().slice(0, 28);
  return `${base}${detail ? `: ${detail}` : ''} (col ${Number(s.column) || 1})`;
}
