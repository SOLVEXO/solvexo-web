import { useState, type ReactNode } from 'react';
import { ImageIcon } from 'lucide-react';
import { MediaLibraryPickerModal } from '../builder/MediaLibraryPickerModal';
import { CampaignIcon } from '@/features/storefront/campaigns/campaignArt';
import { ICON_NAMES, ILLUSTRATION_NAMES } from '@/features/storefront/campaigns/campaignTypes';

/** Small form controls shared by the popup editor panels (kept plain on purpose: dense, labelled, keyboard friendly). */
export const inp = 'w-full px-2.5 py-1.5 text-[12.5px] border border-bone rounded-lg text-charcoal bg-white outline-none focus:border-brand-orange';

export function Field({ label, help, children, wide }: { label: string; help?: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 text-[11.5px] text-slate ${wide ? 'col-span-2' : ''}`}>
      <span className="font-medium">{label}</span>
      {children}
      {help && <span className="text-[10.5px] text-slate/80 leading-snug">{help}</span>}
    </label>
  );
}

export function TextF({ label, value, onChange, placeholder, max, help, wide }: { label: string; value: unknown; onChange: (v: string | undefined) => void; placeholder?: string; max?: number; help?: string; wide?: boolean }) {
  return <Field label={label} help={help} wide={wide}><input className={inp} value={typeof value === 'string' ? value : ''} maxLength={max} placeholder={placeholder} onChange={e => onChange(e.target.value === '' ? undefined : e.target.value)} /></Field>;
}
export function AreaF({ label, value, onChange, max, rows = 3, help }: { label: string; value: unknown; onChange: (v: string | undefined) => void; max?: number; rows?: number; help?: string }) {
  return <Field label={label} help={help} wide><textarea className={`${inp} resize-y`} rows={rows} maxLength={max} value={typeof value === 'string' ? value : ''} onChange={e => onChange(e.target.value === '' ? undefined : e.target.value)} /></Field>;
}
export function NumF({ label, value, onChange, min, max, step = 1, placeholder = 'Auto', help }: { label: string; value: unknown; onChange: (v: number | undefined) => void; min: number; max: number; step?: number; placeholder?: string; help?: string }) {
  return <Field label={label} help={help}><input type="number" className={inp} min={min} max={max} step={step} placeholder={placeholder} value={typeof value === 'number' ? value : ''} onChange={e => { if (e.target.value === '') return onChange(undefined); const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} /></Field>;
}
export function SelectF({ label, value, onChange, options, help, def = 'Default' }: { label: string; value: unknown; onChange: (v: string | undefined) => void; options: readonly (readonly [string, string])[]; help?: string; def?: string }) {
  return (
    <Field label={label} help={help}>
      <select className={inp} value={typeof value === 'string' ? value : ''} onChange={e => onChange(e.target.value || undefined)}>
        <option value="">{def}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
  );
}
export function BoolF({ label, value, onChange, def = false, help }: { label: string; value: unknown; onChange: (v: boolean) => void; def?: boolean; help?: string }) {
  const on = typeof value === 'boolean' ? value : def;
  return (
    <label className="col-span-2 flex items-start gap-2 text-[12px] text-charcoal cursor-pointer">
      <input type="checkbox" className="mt-0.5" checked={on} onChange={e => onChange(e.target.checked)} />
      <span>{label}{help && <span className="block text-[10.5px] text-slate/80">{help}</span>}</span>
    </label>
  );
}

const TOKENS: [string, string][] = [['@primary', 'Theme primary'], ['@accent', 'Theme accent'], ['@bg', 'Theme background'], ['@text', 'Theme text'], ['@white', 'White'], ['@black', 'Black'], ['transparent', 'Transparent']];
/** A colour: a theme colour (follows Brand Kit / theme changes) or any custom hex. */
export function ColorF({ label, value, onChange, help }: { label: string; value: unknown; onChange: (v: string | undefined) => void; help?: string }) {
  const v = typeof value === 'string' ? value : '';
  const isToken = TOKENS.some(([t]) => t === v);
  const isHex = /^#[0-9a-fA-F]{6}/.test(v);
  return (
    <Field label={label} help={help}>
      <div className="flex items-center gap-1.5">
        <select className={`${inp} flex-1`} value={isToken ? v : isHex ? '__custom' : ''} onChange={e => { const x = e.target.value; if (x === '') onChange(undefined); else if (x === '__custom') onChange(isHex ? v : '#6366f1'); else onChange(x); }}>
          <option value="">Default</option>
          {TOKENS.map(([t, l]) => <option key={t} value={t}>{l}</option>)}
          <option value="__custom">Custom colour…</option>
        </select>
        {isHex && <input type="color" aria-label={`${label} custom colour`} className="h-8 w-9 rounded border border-bone bg-white p-0.5" value={v.slice(0, 7)} onChange={e => onChange(e.target.value)} />}
      </div>
    </Field>
  );
}

export function IconF({ label, value, onChange, allowNone }: { label: string; value: unknown; onChange: (v: string | undefined) => void; allowNone?: boolean }) {
  const [open, setOpen] = useState(false);
  const v = typeof value === 'string' ? value : '';
  return (
    <div className="col-span-2 flex flex-col gap-1 text-[11.5px] text-slate">
      <span className="font-medium">{label}</span>
      <button type="button" onClick={() => setOpen(o => !o)} className={`${inp} flex items-center gap-2 text-left`} aria-expanded={open}>
        {v ? <CampaignIcon name={v} size={16} /> : <span className="w-4" />}<span>{v || 'None'}</span><span className="ml-auto">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="grid grid-cols-8 gap-1 rounded-lg border border-bone bg-white p-1.5">
          {allowNone && <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="col-span-8 rounded border border-bone py-1 text-[11px]">No icon</button>}
          {ICON_NAMES.map(n => (
            <button key={n} type="button" title={n} aria-label={n} onClick={() => { onChange(n); setOpen(false); }} className={`grid h-8 place-items-center rounded ${v === n ? 'bg-brand-pale-orange text-brand-deep-orange' : 'hover:bg-cream text-charcoal'}`}>
              <CampaignIcon name={n} size={16} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function IllustrationF({ label, value, onChange }: { label: string; value: unknown; onChange: (v: string) => void }) {
  return <SelectF label={label} value={value} onChange={v => v && onChange(v)} options={ILLUSTRATION_NAMES.map(n => [n, n.replace('-', ' ')] as const)} def="Choose…" />;
}

/** Link target: type it, or pick a common page. */
const QUICK_LINKS: [string, string][] = [['/', 'Home'], ['/collections', 'All collections'], ['/cart', 'Cart'], ['/blog', 'Blog'], ['/faqs', 'FAQs'], ['/account', 'My account']];
export function LinkF({ label, value, onChange, help }: { label: string; value: unknown; onChange: (v: string | undefined) => void; help?: string }) {
  return (
    <Field label={label} help={help ?? 'A store page like /collections/sale, a full https:// link, mailto: or tel:'} wide>
      <input className={inp} value={typeof value === 'string' ? value : ''} placeholder="/collections" onChange={e => onChange(e.target.value === '' ? undefined : e.target.value.trim())} />
      <span className="flex flex-wrap gap-1">
        {QUICK_LINKS.map(([href, l]) => <button key={href} type="button" onClick={() => onChange(href)} className="rounded-full border border-bone px-2 py-0.5 text-[10.5px] hover:bg-cream">{l}</button>)}
      </span>
    </Field>
  );
}

export function MediaF({ label, value, onChange, storeId, kind = 'image' }: { label: string; value: unknown; onChange: (v: string | undefined) => void; storeId: string; kind?: 'image' | 'video' }) {
  const [open, setOpen] = useState(false);
  const v = typeof value === 'string' ? value : '';
  return (
    <div className="col-span-2 flex flex-col gap-1 text-[11.5px] text-slate">
      <span className="font-medium">{label}</span>
      <div className="flex items-center gap-2">
        {kind === 'image' && v && <img src={v} alt="" className="h-9 w-9 shrink-0 rounded border border-bone object-cover" />}
        <input className={inp} value={v} placeholder="https://…" onChange={e => onChange(e.target.value === '' ? undefined : e.target.value.trim())} />
        <button type="button" onClick={() => setOpen(true)} className="flex shrink-0 items-center gap-1 rounded-lg border border-bone bg-white px-2.5 py-1.5 text-[12px] text-charcoal hover:bg-cream"><ImageIcon size={13} />Files</button>
      </div>
      <MediaLibraryPickerModal open={open} onClose={() => setOpen(false)} storeId={storeId} mediaType={kind} onSelect={url => { onChange(url); setOpen(false); }} />
    </div>
  );
}

export function Section({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-bone py-2.5">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between py-1 text-[11.5px] font-semibold uppercase tracking-wide text-charcoal">
        <span>{title}</span><span className="text-slate">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="grid grid-cols-2 gap-2.5 pt-2">{children}</div>}
    </section>
  );
}
