import { useState } from 'react';
import { Slide } from './TextStylePanel';
import { Color, Pick } from './BadgeStylePanel';

/** Section "Cards look": restyles every card of the section (product cards, content cards, tiles). Stored in `settings.cardLook`,
 *  read by `storefront-themes/cardLook.ts`; keys and ranges must stay equal to that file and to the API `validateCardLook`. */
type Look = Record<string, any>;

export const CARD_LOOK_PRESETS: { id: string; label: string; look: Look }[] = [
  { id: 'brutal', label: 'Bold outline + flat shadow', look: { bg: '#FFFFFF', borderWidth: 2, borderColor: '#000000', radius: 18, shadowX: 6, shadowY: 6, shadowBlur: 0, shadowColor: '#000000', hover: 'lift' } },
  { id: 'tilted', label: 'Tilted card, straightens on hover', look: { bg: '#FFFFFF', borderWidth: 2, borderColor: '#000000', radius: 22, shadowX: 8, shadowY: 8, shadowBlur: 0, shadowColor: '#000000', rotate: -2, hover: 'straighten' } },
  { id: 'soft', label: 'Soft rounded + shadow', look: { bg: '#FFFFFF', radius: 24, shadowX: 0, shadowY: 12, shadowBlur: 30, shadowColor: '#0000001f', hover: 'lift' } },
  { id: 'outline', label: 'Thin outline', look: { borderWidth: 1, borderColor: '#111111', radius: 12, hover: 'none' } },
];

export function CardLookPanel({ value, onChange }: { value: unknown; onChange: (next: Look | undefined) => void }) {
  const look: Look = value && typeof value === 'object' && !Array.isArray(value) ? (value as Look) : {};
  const count = Object.keys(look).length;
  const [open, setOpen] = useState(count > 0);
  const setKey = (key: string, v: unknown) => {
    const next = { ...look };
    if (v === undefined || v === '') delete next[key]; else next[key] = v;
    onChange(Object.keys(next).length ? next : undefined);
  };
  const num = (key: string, label: string, min: number, max: number, fallback: number, unit = 'px') => (
    <Slide label={label} value={look[key]} onChange={v => setKey(key, v)} min={min} max={max} hardMin={min} hardMax={max} fallback={fallback} unit={unit} />
  );
  return (
    <div className="border-b border-bone">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center gap-2 bg-transparent border-none cursor-pointer p-0 py-3 text-left text-[14px] font-semibold text-charcoal">
        Cards look (border, shadow, tilt, hover…)
        {!open && count > 0 && <span className="size-1.5 rounded-full bg-brand-orange" aria-label="In use" />}
        <span className="ml-auto text-slate">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="flex flex-col gap-3 pb-3 pt-1">
          <label className="flex flex-col gap-1 text-[11px] text-slate">
            Ready looks
            <select className="w-full px-2 py-1.5 text-[12px] border border-bone rounded-lg text-charcoal bg-white outline-none" value="" onChange={e => { const p = CARD_LOOK_PRESETS.find(x => x.id === e.target.value); if (p) onChange({ ...p.look }); }}>
              <option value="">Pick a starting look…</option>
              {CARD_LOOK_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Color label="Card background" value={look.bg} onChange={v => setKey('bg', v)} />
            <Color label="Border colour" value={look.borderColor} onChange={v => setKey('borderColor', v)} />
            <Color label="Shadow colour" value={look.shadowColor} onChange={v => setKey('shadowColor', v)} />
          </div>
          {num('borderWidth', 'Border width', 0, 20, 0)}
          {num('radius', 'Corner radius', 0, 200, 16)}
          {num('padding', 'Inner space', 0, 80, 16)}
          {num('shadowX', 'Shadow right', -100, 100, 0)}
          {num('shadowY', 'Shadow down', -100, 100, 0)}
          {num('shadowBlur', 'Shadow blur (0 = flat)', 0, 200, 0)}
          {num('rotate', 'Tilt', -45, 45, 0, '°')}
          <Pick label="On hover" value={look.hover} options={[['none', 'Nothing'], ['lift', 'Lift up'], ['straighten', 'Straighten (when tilted)'], ['zoom', 'Zoom in'], ['glow', 'Glow']]} onChange={v => setKey('hover', v)} />
          {count > 0 && <button type="button" className="self-start text-[11px] underline text-slate" onClick={() => onChange(undefined)}>Reset cards look</button>}
        </div>
      )}
    </div>
  );
}
