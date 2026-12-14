import { useState, type ReactNode } from 'react';
import { FONT_CATALOG } from '@/utils/googleFonts';

/** No-code TEXT styling controls (sliders + a number box that accepts any value in the allowed range).
 *  Used by the block Style panel (`settings.style`) and the section "Text style" group (`settings.textStyle`).
 *  Keys and ranges: keep equal to `storefront-themes/textStyle.ts` and the API `TEXT_STYLE_*` tables. */
type Style = Record<string, any>;

const inp = 'w-full px-2 py-1.5 text-[12px] border border-bone rounded-lg text-charcoal bg-white outline-none';
const NAMED_WEIGHT: Record<string, number> = { normal: 400, medium: 500, semibold: 600, bold: 700, black: 900 };

export function Slide({ label, value, onChange, min, max, hardMin, hardMax, step = 1, unit = '', fallback, chips, hint }: {
  label: string; value: unknown; onChange: (v: number | undefined) => void; min: number; max: number; hardMin?: number; hardMax?: number; step?: number; unit?: string; fallback: number; chips?: [string, number][]; hint?: string;
}) {
  const has = typeof value === 'number' && Number.isFinite(value);
  const cur = has ? (value as number) : fallback;
  const lo = hardMin ?? min, hi = hardMax ?? max;
  const clamp = (v: number) => Math.max(lo, Math.min(hi, v));
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[11px] text-slate">
        <span className="font-semibold">{label}</span>
        <span className="flex items-center gap-1.5">
          {has ? <button type="button" className="underline" onClick={() => onChange(undefined)}>Reset</button> : <span className="text-slate/70">Default</span>}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <input type="range" aria-label={label} className="flex-1 accent-brand-orange" min={min} max={max} step={step} value={Math.max(min, Math.min(max, cur))}
          onChange={e => onChange(clamp(Number(e.target.value)))} />
        <span className="flex items-center gap-1">
          <input type="number" aria-label={`${label} value`} className="w-[68px] px-1.5 py-1 text-[12px] border border-bone rounded-lg bg-white" step={step} min={lo} max={hi}
            value={has ? cur : ''} placeholder="Auto" onChange={e => onChange(e.target.value === '' ? undefined : clamp(Number(e.target.value)))} />
          {unit && <span className="text-[11px] text-slate">{unit}</span>}
        </span>
      </div>
      {chips && (
        <div className="flex flex-wrap gap-1">
          {chips.map(([l, v]) => (
            <button key={l} type="button" onClick={() => onChange(v)}
              className={`rounded-md border px-2 py-0.5 text-[10.5px] ${has && cur === v ? 'border-charcoal bg-charcoal text-white' : 'border-bone bg-white text-slate'}`}>{l}</button>
          ))}
        </div>
      )}
      {hint && <p className="text-[10.5px] text-slate/80">{hint}</p>}
    </div>
  );
}

function Choice({ label, value, options, onChange }: { label: string; value: unknown; options: [string, string][]; onChange: (v: string | undefined) => void }) {
  return (
    <div className="flex flex-col gap-1 text-[11px] text-slate">
      <span className="font-semibold">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map(([v, l]) => (
          <button key={v} type="button" onClick={() => onChange(value === v ? undefined : v)}
            className={`rounded-md border px-2 py-1 text-[11px] ${value === v ? 'border-charcoal bg-charcoal text-white' : 'border-bone bg-white text-slate'}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}

function Colour({ label, value, onChange }: { label: string; value: unknown; onChange: (v: string | undefined) => void }) {
  const on = typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className="flex flex-col gap-1 text-[11px] text-slate">
      <span className="font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={label} className="h-8 w-10 rounded border border-bone bg-white" value={on ? (value as string) : '#000000'} onChange={e => onChange(e.target.value)} />
        {on ? <button type="button" className="text-[11px] underline" onClick={() => onChange(undefined)}>Clear</button> : <span>Default</span>}
      </div>
    </div>
  );
}

function Group({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-lg border border-bone/80">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between px-2.5 py-2 text-[11px] font-semibold text-charcoal">
        <span>{title}</span><span>{open ? '−' : '+'}</span>
      </button>
      {open && <div className="flex flex-col gap-3 border-t border-bone/70 px-2.5 py-3">{children}</div>}
    </div>
  );
}

/** Popular Google fonts offered as suggestions; the box also accepts any other Google font name. */
export const FONT_SUGGESTIONS = [...FONT_CATALOG.map(f => f.name), 'Georgia', 'Arial', 'Courier New', 'Impact', 'Verdana', 'Tahoma', 'Trebuchet MS'];

export function TextStylePanel({ style, setKey, scope }: { style: Style; setKey: (key: string, v: unknown) => void; scope: 'block' | 'section' }) {
  const block = scope === 'block';
  // older blocks stored `fontSize` (direct children only) and named weights: show them in the new controls
  const size = style.textSize ?? style.fontSize;
  const sizeM = style.textSizeMobile ?? style.fontSizeMobile;
  const weight = typeof style.fontWeight === 'string' ? NAMED_WEIGHT[style.fontWeight] : style.fontWeight;
  const sample: React.CSSProperties = {
    fontSize: Math.min(typeof size === 'number' ? size : 22, 60),
    fontWeight: typeof weight === 'number' ? weight : 600,
    fontStyle: typeof style.italic === 'number' && style.italic > 0 ? `oblique ${style.italic}deg` : 'normal',
    letterSpacing: typeof style.letterSpacing === 'number' ? style.letterSpacing : undefined,
    lineHeight: typeof style.lineHeight === 'number' && style.lineHeight > 0 ? style.lineHeight : 1.25,
    wordSpacing: typeof style.wordSpacing === 'number' ? style.wordSpacing : undefined,
    textTransform: style.textTransform,
    textDecoration: style.textDecoration && style.textDecoration !== 'none' ? style.textDecoration : undefined,
    fontFamily: typeof style.fontFamily === 'string' ? `"${style.fontFamily}", system-ui, sans-serif` : undefined,
    color: typeof style.textColor === 'string' ? style.textColor : undefined,
    textShadow: style.textShadowX !== undefined || style.textShadowY !== undefined || style.textShadowBlur !== undefined || style.textShadowColor
      ? `${style.textShadowX ?? 0}px ${style.textShadowY ?? 2}px ${style.textShadowBlur ?? 6}px ${style.textShadowColor ?? 'rgba(0,0,0,.35)'}` : undefined,
    WebkitTextStroke: style.textStrokeWidth ? `${style.textStrokeWidth}px ${style.textStrokeColor ?? 'currentColor'}` : undefined,
    opacity: typeof style.textOpacity === 'number' ? style.textOpacity / 100 : undefined,
    ...(style.textGradFrom && style.textGradTo ? { backgroundImage: `linear-gradient(${style.textGradAngle ?? 90}deg,${style.textGradFrom},${style.textGradTo})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' } : {}),
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="overflow-hidden rounded-lg border border-bone bg-cream/60 px-3 py-3 text-center" aria-label="Text preview">
        <span style={sample}>Your text looks like this</span>
      </div>
      <Group title="Size & weight" defaultOpen>
        <Slide label="Text size" value={size} onChange={v => setKey('textSize', v)} min={8} max={160} hardMin={1} hardMax={2000} unit="px" fallback={18}
          hint="The number box accepts any size, even beyond the slider." />
        <Slide label="Text size on phone" value={sizeM} onChange={v => setKey('textSizeMobile', v)} min={8} max={120} hardMin={1} hardMax={2000} unit="px" fallback={16} />
        <Slide label="Bold (weight)" value={weight} onChange={v => setKey('fontWeight', v)} min={100} max={900} hardMin={1} hardMax={1000} step={10} fallback={400}
          chips={[['Thin', 100], ['Light', 300], ['Normal', 400], ['Medium', 500], ['Semibold', 600], ['Bold', 700], ['Extra bold', 800], ['Black', 900]]}
          hint="Smooth steps work with variable fonts (Inter, Poppins…); other fonts jump to their nearest available weight." />
        <Slide label="Italic (slant)" value={style.italic} onChange={v => setKey('italic', v)} min={0} max={30} hardMin={0} hardMax={60} unit="°" fallback={0}
          chips={[['Upright', 0], ['Slight', 8], ['Italic', 14], ['Strong', 24]]} />
      </Group>
      <Group title="Spacing">
        <Slide label="Letter spacing" value={style.letterSpacing} onChange={v => setKey('letterSpacing', v)} min={-5} max={30} hardMin={-50} hardMax={500} step={0.5} unit="px" fallback={0} />
        <Slide label="Line height" value={style.lineHeight} onChange={v => setKey('lineHeight', v)} min={0.8} max={3} hardMin={0.1} hardMax={20} step={0.05} fallback={1.4} />
        <Slide label="Word spacing" value={style.wordSpacing} onChange={v => setKey('wordSpacing', v)} min={-5} max={40} hardMin={-50} hardMax={500} unit="px" fallback={0} />
        <Slide label="First-line indent" value={style.textIndent} onChange={v => setKey('textIndent', v)} min={0} max={120} hardMin={-500} hardMax={1000} unit="px" fallback={0} />
      </Group>
      <Group title="Look">
        <Choice label="Capital letters" value={style.textTransform} onChange={v => setKey('textTransform', v)} options={[['none', 'As typed'], ['uppercase', 'UPPERCASE'], ['lowercase', 'lowercase'], ['capitalize', 'Capitalize']]} />
        <Choice label="Line" value={style.textDecoration} onChange={v => setKey('textDecoration', v)} options={[['none', 'None'], ['underline', 'Underline'], ['line-through', 'Strikethrough'], ['overline', 'Overline'], ['underline line-through', 'Both']]} />
        {style.textDecoration && style.textDecoration !== 'none' && (
          <>
            <Choice label="Line style" value={style.decorationStyle} onChange={v => setKey('decorationStyle', v)} options={[['solid', 'Solid'], ['dotted', 'Dotted'], ['dashed', 'Dashed'], ['wavy', 'Wavy'], ['double', 'Double']]} />
            <div className="grid grid-cols-2 gap-2"><Colour label="Line colour" value={style.decorationColor} onChange={v => setKey('decorationColor', v)} /></div>
            <Slide label="Line thickness" value={style.decorationThickness} onChange={v => setKey('decorationThickness', v)} min={1} max={10} hardMin={0} hardMax={50} unit="px" fallback={1} />
            <Slide label="Underline distance" value={style.underlineOffset} onChange={v => setKey('underlineOffset', v)} min={0} max={20} hardMin={-20} hardMax={100} unit="px" fallback={2} />
          </>
        )}
        <label className="flex items-center gap-2 text-[11px] text-slate"><input type="checkbox" checked={style.smallCaps === true} onChange={e => setKey('smallCaps', e.target.checked ? true : undefined)} /> Small capitals</label>
        <Slide label="Text opacity" value={style.textOpacity} onChange={v => setKey('textOpacity', v)} min={0} max={100} unit="%" fallback={100} />
        <Choice label="Line breaking" value={style.textWrap} onChange={v => setKey('textWrap', v)} options={[['balance', 'Balanced lines'], ['pretty', 'No lonely last word'], ['nowrap', 'One line']]} />
      </Group>
      <Group title="Font">
        <label className="flex flex-col gap-1 text-[11px] text-slate">
          <span className="font-semibold">Font family</span>
          <input className={inp} list="sx-font-suggestions" value={typeof style.fontFamily === 'string' ? style.fontFamily : ''} placeholder="Theme font"
            maxLength={60} onChange={e => setKey('fontFamily', e.target.value.replace(/[^A-Za-z0-9 \-]/g, '') || undefined)} />
          <datalist id="sx-font-suggestions">{FONT_SUGGESTIONS.map(f => <option key={f} value={f} />)}</datalist>
          <span className="text-[10.5px] text-slate/80">Pick one or type any Google Fonts name. It loads automatically.</span>
        </label>
      </Group>
      <Group title="Colour, shadow, outline & gradient">
        {block && <div className="grid grid-cols-2 gap-2"><Colour label="Text colour" value={style.textColor} onChange={v => setKey('textColor', v)} /></div>}
        <p className="text-[10.5px] font-semibold text-slate">Shadow</p>
        <Slide label="Shadow blur" value={style.textShadowBlur} onChange={v => setKey('textShadowBlur', v)} min={0} max={40} hardMax={400} unit="px" fallback={6} />
        <Slide label="Shadow right / left" value={style.textShadowX} onChange={v => setKey('textShadowX', v)} min={-20} max={20} hardMin={-200} hardMax={200} unit="px" fallback={0} />
        <Slide label="Shadow down / up" value={style.textShadowY} onChange={v => setKey('textShadowY', v)} min={-20} max={20} hardMin={-200} hardMax={200} unit="px" fallback={2} />
        <div className="grid grid-cols-2 gap-2"><Colour label="Shadow colour" value={style.textShadowColor} onChange={v => setKey('textShadowColor', v)} /></div>
        <p className="text-[10.5px] font-semibold text-slate">Outline</p>
        <Slide label="Outline width" value={style.textStrokeWidth} onChange={v => setKey('textStrokeWidth', v)} min={0} max={10} hardMax={50} step={0.5} unit="px" fallback={0} />
        <div className="grid grid-cols-2 gap-2"><Colour label="Outline colour" value={style.textStrokeColor} onChange={v => setKey('textStrokeColor', v)} /></div>
        <p className="text-[10.5px] font-semibold text-slate">Colour gradient on text</p>
        <div className="grid grid-cols-2 gap-2">
          <Colour label="From" value={style.textGradFrom} onChange={v => setKey('textGradFrom', v)} />
          <Colour label="To" value={style.textGradTo} onChange={v => setKey('textGradTo', v)} />
        </div>
        <Slide label="Gradient angle" value={style.textGradAngle} onChange={v => setKey('textGradAngle', v)} min={0} max={360} unit="°" fallback={90} />
      </Group>
    </div>
  );
}

/** Keys written by this panel (used to count / reset). */
export const TEXT_PANEL_KEYS = ['textSize', 'textSizeMobile', 'fontSize', 'fontSizeMobile', 'fontWeight', 'italic', 'letterSpacing', 'lineHeight', 'wordSpacing', 'textIndent', 'textTransform', 'textDecoration', 'decorationStyle', 'decorationColor', 'decorationThickness', 'underlineOffset', 'smallCaps', 'textOpacity', 'textWrap', 'fontFamily', 'textShadowX', 'textShadowY', 'textShadowBlur', 'textShadowColor', 'textStrokeWidth', 'textStrokeColor', 'textGradFrom', 'textGradTo', 'textGradAngle'];
