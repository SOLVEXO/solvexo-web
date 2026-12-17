import { useState, type ReactNode } from 'react';
import { TextStylePanel, Slide } from './TextStylePanel';

/** No-code BADGE look editor. Stored as an object (`settings.eyebrowBadge` on a section, `settings.badge` on a Free Layout Badge item),
 *  read by `storefront-themes/badgeStyle.ts`. Key list and ranges must stay equal to that file and to the API `validateBadgeStyle`. */
type Badge = Record<string, any>;

const inp = 'w-full px-2 py-1.5 text-[12px] border border-bone rounded-lg text-charcoal bg-white outline-none';

export function Color({ label, value, onChange }: { label: string; value: unknown; onChange: (v: string | undefined) => void }) {
  const on = typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className="flex flex-col gap-1 text-[11px] text-slate">
      {label}
      <div className="flex items-center gap-2">
        <input type="color" aria-label={label} className="h-8 w-10 rounded border border-bone bg-white" value={on ? (value as string) : '#000000'} onChange={e => onChange(e.target.value)} />
        {on ? <button type="button" className="text-[11px] underline" onClick={() => onChange(undefined)}>Clear</button> : <span>Not set</span>}
      </div>
    </div>
  );
}

export function Pick({ label, value, options, onChange }: { label: string; value: unknown; options: [string, string][]; onChange: (v: string | undefined) => void }) {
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

/** One-click starting looks; the seller can then change every value. */
export const BADGE_PRESETS: { id: string; label: string; badge: Badge }[] = [
  { id: 'sticker', label: 'Sticker (tilted green)', badge: { bg: '#16A34A', color: '#FFFFFF', radius: 10, tilt: -3, padX: 16, padY: 8, textSize: 14, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1, shadowY: 4, shadowBlur: 0, shadowColor: '#000000' } },
  { id: 'sticker-orange', label: 'Sticker (tilted orange)', badge: { bg: '#F97316', color: '#FFFFFF', radius: 10, tilt: 3, padX: 16, padY: 8, textSize: 14, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 } },
  { id: 'pill-dark', label: 'Dark pill', badge: { bg: '#111111', color: '#FFFFFF', radius: 999, padX: 14, padY: 6, textSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1.5 } },
  { id: 'pill-soft', label: 'Soft pill', badge: { bg: '#EEF2FF', color: '#3730A3', radius: 999, padX: 14, padY: 6, textSize: 13, fontWeight: 600 } },
  { id: 'outline', label: 'Outline', badge: { color: '#111111', borderWidth: 1.5, borderColor: '#111111', radius: 999, padX: 14, padY: 5, textSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 } },
  { id: 'gradient', label: 'Gradient', badge: { bg: '#7C3AED', bgTo: '#EC4899', bgAngle: 120, color: '#FFFFFF', radius: 999, padX: 16, padY: 7, textSize: 13, fontWeight: 700 } },
  { id: 'tag', label: 'Square tag', badge: { bg: '#FACC15', color: '#111111', radius: 2, padX: 12, padY: 5, textSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.5 } },
];

export function BadgeStylePanel({ value, onChange, title = 'Badge look', startOpen = false, hint, warn = false, extra }: { extra?: ReactNode; value: unknown; onChange: (next: Badge | undefined) => void; title?: string; startOpen?: boolean; hint?: string; warn?: boolean }) {
  const badge: Badge = value && typeof value === 'object' && !Array.isArray(value) ? (value as Badge) : {};
  const count = Object.keys(badge).length;
  const [open, setOpen] = useState(startOpen || count > 0);
  const setKey = (key: string, v: unknown) => {
    const next = { ...badge };
    if (v === undefined || v === '') delete next[key]; else next[key] = v;
    onChange(Object.keys(next).length ? next : undefined);
  };
  const num = (key: string, label: string, min: number, max: number, fallback: number, extra: { step?: number; unit?: string } = {}) => (
    <Slide label={label} value={badge[key]} onChange={v => setKey(key, v)} min={min} max={Math.min(max, min + (max - min > 400 ? 200 : max - min))} hardMin={min} hardMax={max} fallback={fallback} {...extra} />
  );
  return (
    <div className="mt-2 border-t border-bone pt-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate">
        <span>{title}{count ? ` (${count})` : ''}</span><span>{open ? '−' : '+'}</span>
      </button>
      {hint && <p className={`mt-1 text-[11px] ${warn ? 'font-semibold text-error' : 'text-slate'}`}>{hint}</p>}
      {open && (
        <div className="mt-2 flex flex-col gap-3">
          <Pick label="Position of the badge / small text" value={badge.position} onChange={v => setKey('position', v)} options={[['above', 'Above the heading'], ['below', 'Below the heading'], ['left', 'Left of the heading'], ['right', 'Right of the heading']]} />
          {extra && <div className="flex flex-col gap-3">{extra}</div>}
          <label className="flex flex-col gap-1 text-[11px] text-slate">
            Ready looks
            <select className={inp} value="" onChange={e => { const p = BADGE_PRESETS.find(x => x.id === e.target.value); if (p) onChange({ ...p.badge }); }}>
              <option value="">Pick a starting look…</option>
              {BADGE_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <p className="text-[10.5px] font-semibold text-slate">Colours</p>
          <div className="grid grid-cols-2 gap-2">
            <Color label="Background" value={badge.bg} onChange={v => setKey('bg', v)} />
            <Color label="Gradient to (optional)" value={badge.bgTo} onChange={v => setKey('bgTo', v)} />
            <Color label="Text colour" value={badge.color} onChange={v => setKey('color', v)} />
            <Color label="Border colour" value={badge.borderColor} onChange={v => setKey('borderColor', v)} />
          </div>
          {badge.bg && badge.bgTo && num('bgAngle', 'Gradient angle (°)', 0, 360, 135)}
          <p className="text-[10.5px] font-semibold text-slate">Shape</p>
          {num('radius', 'Corner roundness (px, 999 = pill)', 0, 999, 999)}
          {num('padX', 'Space left / right (px)', 0, 200, 12)}
          {num('padY', 'Space top / bottom (px)', 0, 100, 5)}
          {num('borderWidth', 'Border thickness (px)', 0, 20, 0)}
          <Pick label="Border style" value={badge.borderStyle} onChange={v => setKey('borderStyle', v)} options={[['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted'], ['double', 'Double']]} />
          {num('tilt', 'Tilt (°, negative = left)', -180, 180, 0)}
          {num('badgeOpacity', 'Badge opacity (%)', 0, 100, 100)}
          <p className="text-[10.5px] font-semibold text-slate">Shadow</p>
          <div className="grid grid-cols-2 gap-2">
            <Color label="Shadow colour" value={badge.shadowColor} onChange={v => setKey('shadowColor', v)} />
          </div>
          {num('shadowX', 'Shadow left / right (px)', -100, 100, 0)}
          {num('shadowY', 'Shadow up / down (px)', -100, 100, 4)}
          {num('shadowBlur', 'Shadow blur (px)', 0, 200, 12)}
          <p className="text-[10.5px] font-semibold text-slate">Icon and position</p>
          <label className="flex flex-col gap-1 text-[11px] text-slate">
            Icon or emoji (optional)
            <input className={inp} maxLength={12} value={typeof badge.icon === 'string' ? badge.icon : ''} placeholder="★  🔥  ✦" onChange={e => setKey('icon', e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Pick label="Icon side" value={badge.iconPosition} onChange={v => setKey('iconPosition', v)} options={[['before', 'Before the text'], ['after', 'After the text']]} />
            <Pick label="Badge position" value={badge.align} onChange={v => setKey('align', v)} options={[['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]} />
          </div>
          {num('gap', 'Space between icon and text (px)', 0, 60, 6)}
          <p className="text-[10.5px] font-semibold text-slate">Badge text</p>
          <TextStylePanel style={badge} setKey={setKey} scope="block" />
          {count > 0 && <button type="button" className="text-left text-[11px] underline text-slate" onClick={() => onChange(undefined)}>Remove badge look</button>}
        </div>
      )}
    </div>
  );
}
