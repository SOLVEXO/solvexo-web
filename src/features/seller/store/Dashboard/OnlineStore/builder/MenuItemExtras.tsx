import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Field, ImageUpload, Select, DateTimeField, ColorField } from '@/components/comman/ui';
import { LinkTargetFields, type LinkTarget } from './LinkTargetFields';

const inp = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none focus:border-brand-orange';

/** What a menu item can carry beyond its label and link: a badge, show-when rules, and (top level, mega) columns and promo cards. */
export interface MegaPromoValue {
  imageUrl?: string | null; title?: string | null; text?: string | null; buttonLabel?: string | null; badge?: string | null; link?: LinkTarget | null;
  bgColor?: string | null; textColor?: string | null; buttonBg?: string | null; buttonText?: string | null; badgeBg?: string | null; badgeText?: string | null;
  align?: 'left' | 'center' | null; fill?: boolean | null;
}
export interface NavExtrasValue {
  badge?: string | null; badgeColor?: string | null;
  showTo?: string | null; showFrom?: string | null; showUntil?: string | null; showCountries?: string | null; hideCountries?: string | null; showLanguages?: string | null;
  megaColumns?: number | null; megaPromos?: MegaPromoValue[] | null;
  megaLayout?: 'default' | 'columns' | 'az' | 'grid' | 'sidebar' | null; megaSource?: 'none' | 'collections' | 'vendors' | 'categories' | null;
  megaPromoSide?: 'auto' | 'left' | 'right' | 'top' | 'bottom' | null; megaMaxHeight?: number | null; megaWidth?: number | null; megaHeading?: string | null; megaFooterLabel?: string | null; megaFooterLink?: LinkTarget | null; megaViewAll?: boolean | null;
  megaPanelBg?: string | null; megaPanelBorder?: string | null; megaPanelText?: string | null; megaPanelRadius?: number | null;
}

type MegaKeys = 'megaColumns' | 'megaPromos' | 'megaLayout' | 'megaSource' | 'megaMaxHeight' | 'megaPromoSide' | 'megaWidth' | 'megaHeading' | 'megaFooterLabel' | 'megaFooterLink' | 'megaViewAll' | 'megaPanelBg' | 'megaPanelBorder' | 'megaPanelText' | 'megaPanelRadius';
export type MegaExtrasPatch = Partial<Pick<NavExtrasValue, MegaKeys>>;

/** One column of a mega panel (a first-level dropdown item) can fill itself from the store, so a panel can mix hand-made columns with automatic ones. */
export function ColumnSourceField({ value, onChange }: { value?: NavExtrasValue['megaSource']; onChange: (v: NonNullable<NavExtrasValue['megaSource']>) => void }) {
  return (
    <Field label="This column's links come from">
      <Select value={value || 'none'} onChange={e => onChange(e.target.value as NonNullable<NavExtrasValue['megaSource']>)}>
        <option value="none">The links I add below</option>
        <option value="collections">All my collections (automatic)</option>
        <option value="vendors">All my brands (automatic)</option>
        <option value="categories">All my categories (automatic)</option>
      </Select>
      {value && value !== 'none' && <p className="text-[11px] text-slate mt-1">This column fills itself from your store and stays up to date. The label above is its heading; links added by hand are kept but not shown.</p>}
    </Field>
  );
}

/** A colour the seller may leave on "theme default": empty = the theme's own, the swatch sets one. */
function OptColor({ label, value, onChange }: { label: string; value?: string | null; onChange: (hex: string) => void }) {
  const color = value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : '';
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <ColorField compact aria-label={label} value={color || '#ffffff'} onChange={e => onChange(e.target.value)} />
        {color
          ? <button type="button" onClick={() => onChange('')} className="text-[11px] text-slate bg-transparent border-none cursor-pointer underline shrink-0">Theme default</button>
          : <span className="text-[11px] text-slate">Theme default</span>}
      </div>
    </Field>
  );
}

/** The saved moment (ISO, UTC) on the seller's own clock for a datetime-local input, and back. */
function isoToLocalInput(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const localToIso = (v: string): string => (v ? new Date(v).toISOString() : '');

/** A small tag next to the label ("New", "Sale") with its own colour. */
export function NavBadgeField({ value, onChange }: {
  value: Pick<NavExtrasValue, 'badge' | 'badgeColor'>;
  onChange: (patch: Pick<NavExtrasValue, 'badge' | 'badgeColor'>) => void;
}) {
  const color = value.badgeColor && /^#[0-9a-fA-F]{6}$/.test(value.badgeColor) ? value.badgeColor : '';
  return (
    <Field label="Badge (optional)">
      <div className="flex items-center gap-2">
        <input className={inp} value={value.badge ?? ''} maxLength={12} placeholder="e.g. New, Sale" aria-label="Badge text"
          onChange={e => onChange({ badge: e.target.value.replace(/[<>]/g, ''), badgeColor: value.badgeColor })} />
        <ColorField compact aria-label="Badge colour" value={color || '#111111'} onChange={e => onChange({ badge: value.badge, badgeColor: e.target.value })} />
        {color && <button type="button" onClick={() => onChange({ badge: value.badge, badgeColor: '' })} className="text-[11px] text-slate bg-transparent border-none cursor-pointer underline shrink-0">Theme colour</button>}
      </div>
      <p className="text-[11px] text-slate mt-1">A small tag shown next to the name. Empty = none.</p>
    </Field>
  );
}

const hasRules = (v: NavExtrasValue) => !!(v.showFrom || v.showUntil || v.showCountries || v.hideCountries || v.showLanguages || (v.showTo && v.showTo !== 'all'));

/** Show this item only to some visitors, or only for a while. */
export function NavRulesField({ value, onChange }: { value: NavExtrasValue; onChange: (patch: Partial<NavExtrasValue>) => void }) {
  const [open, setOpen] = useState(() => hasRules(value));
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="self-start text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer p-0">
        {open ? 'Hide' : 'Show only to certain visitors or for a limited time'}{!open && hasRules(value) ? ' · in use' : ''}
      </button>
      {open && (
        <div className="flex flex-col gap-2 rounded-lg border border-bone bg-cream/40 p-3">
          <Field label="Show to">
            <Select value={value.showTo || 'all'} onChange={e => onChange({ showTo: e.target.value })}>
              <option value="all">Everyone</option>
              <option value="guests">Visitors who are not signed in</option>
              <option value="customers">Signed-in customers</option>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Show from"><DateTimeField value={isoToLocalInput(value.showFrom)} onChange={e => onChange({ showFrom: localToIso(e.target.value) })} /></Field>
            <Field label="Hide after"><DateTimeField value={isoToLocalInput(value.showUntil)} onChange={e => onChange({ showUntil: localToIso(e.target.value) })} /></Field>
          </div>
          <Field label="Only in these countries">
            <input className={inp} value={value.showCountries ?? ''} maxLength={200} placeholder="PK, AE, GB" onChange={e => onChange({ showCountries: e.target.value })} />
          </Field>
          <Field label="Hide in these countries">
            <input className={inp} value={value.hideCountries ?? ''} maxLength={200} placeholder="US, CA" onChange={e => onChange({ hideCountries: e.target.value })} />
          </Field>
          <Field label="Only in these languages">
            <input className={inp} value={value.showLanguages ?? ''} maxLength={100} placeholder="en, ur" onChange={e => onChange({ showLanguages: e.target.value })} />
          </Field>
          <p className="text-[11px] text-slate">Country codes are two letters, separated by commas. Times use your own time zone. Empty = no restriction.</p>
        </div>
      )}
    </div>
  );
}

/** Top-level mega menu: how many columns, and up to two promo cards beside them. */
export function MegaExtrasField({ value, onChange, storeId, pageOptions }: {
  value: Pick<NavExtrasValue, MegaKeys>;
  onChange: (patch: MegaExtrasPatch) => void;
  storeId: string;
  pageOptions: { slug: string; title: string }[];
}) {
  const promos = value.megaPromos ?? [];
  const setPromo = (i: number, patch: Partial<MegaPromoValue>) =>
    onChange({ megaColumns: value.megaColumns, megaPromos: promos.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-bone bg-cream/40 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate">Mega menu content</p>
      <p className="text-[11.5px] text-slate -mt-1">The store-wide look is set in Theme Settings → Mega menu. Anything you change here applies to this item only; leave it on "Same as theme" to follow the store.</p>
      <Field label="Layout">
        <Select value={value.megaLayout || 'default'} onChange={e => onChange({ megaLayout: e.target.value as NonNullable<NavExtrasValue['megaLayout']> })}>
          <option value="default">Same as theme</option>
          <option value="columns">In columns</option>
          <option value="az">A–Z, grouped by first letter</option>
          <option value="grid">Picture grid</option>
          <option value="sidebar">Sidebar (links left, sub-links right)</option>
        </Select>
      </Field>
      <Field label="Columns">
        <Select value={String(value.megaColumns || 0)} onChange={e => onChange({ megaColumns: Number(e.target.value), megaPromos: value.megaPromos })}>
          <option value="0">Same as theme</option>
          {[2, 3, 4, 5, 6, 7, 8].map(n => <option key={n} value={n}>{n} columns</option>)}
        </Select>
      </Field>
      <Field label="Links come from">
        <Select value={value.megaSource || 'none'} onChange={e => onChange({ megaSource: e.target.value as NonNullable<NavExtrasValue['megaSource']> })}>
          <option value="none">The links I add below</option>
          <option value="collections">All my collections (automatic)</option>
          <option value="vendors">All my brands (automatic)</option>
          <option value="categories">All my categories (automatic)</option>
        </Select>
        {value.megaSource && value.megaSource !== 'none' && <p className="text-[11px] text-slate mt-1">The panel fills itself from your store and stays up to date. The links you added by hand are kept but not shown.</p>}
      </Field>
      <Field label="Heading above the links (optional)">
        <input className={inp} value={value.megaHeading ?? ''} maxLength={120} placeholder="e.g. SHOP BY BRAND (empty = the item's name)"
          onChange={e => onChange({ megaHeading: e.target.value.replace(/[<>]/g, '') })} />
      </Field>
      <Field label="Bottom link text (optional)">
        <input className={inp} value={value.megaFooterLabel ?? ''} maxLength={120} placeholder="e.g. Mixed brand bundles"
          onChange={e => onChange({ megaFooterLabel: e.target.value.replace(/[<>]/g, ''), ...(value.megaFooterLink ? {} : { megaFooterLink: { linkType: 'home' } }) })} />
      </Field>
      {!!(value.megaFooterLabel ?? '').trim() && value.megaFooterLink && (
        <LinkTargetFields value={value.megaFooterLink} onChange={next => onChange({ megaFooterLink: next })} pageOptions={pageOptions} storeId={storeId} />
      )}
      <Field label="Promo cards sit on">
        <Select value={value.megaPromoSide ?? 'auto'} onChange={e => onChange({ megaPromoSide: e.target.value as 'auto' | 'left' | 'right' | 'top' | 'bottom' })}>
          <option value="auto">Same as theme</option>
          <option value="left">Left</option>
          <option value="right">Right</option>
          <option value="top">Above the links</option>
          <option value="bottom">Below the links</option>
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-2 items-end">
        <Field label="Panel width (px)">
          <input type="number" min={0} max={2400} step={20} className={inp} value={value.megaWidth || ''} placeholder="Same as theme"
            onChange={e => { const n = Math.round(Number(e.target.value)); onChange({ megaWidth: !n ? 0 : Math.min(2400, Math.max(300, n)) }); }} />
        </Field>
        <Field label="Maximum height (px)">
          <input type="number" min={0} max={2000} step={20} className={inp} value={value.megaMaxHeight || ''} placeholder="Same as theme"
            onChange={e => { const n = Math.round(Number(e.target.value)); onChange({ megaMaxHeight: !n ? 0 : Math.min(2000, Math.max(100, n)) }); }} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-[12.5px] text-charcoal">
        <input type="checkbox" checked={!!value.megaViewAll} onChange={e => onChange({ megaViewAll: e.target.checked })} /> Show a "View all" link on this item
      </label>

      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate">Panel look <span className="font-normal normal-case">(empty = the theme's own)</span></p>
      <div className="grid grid-cols-2 gap-2 items-end">
        <OptColor label="Background" value={value.megaPanelBg} onChange={hex => onChange({ megaPanelBg: hex })} />
        <OptColor label="Border" value={value.megaPanelBorder} onChange={hex => onChange({ megaPanelBorder: hex })} />
        <OptColor label="Text" value={value.megaPanelText} onChange={hex => onChange({ megaPanelText: hex })} />
        <Field label="Corner radius (px)">
          <input type="number" min={0} max={48} step={2} className={inp} value={value.megaPanelRadius || ''} placeholder="Theme default"
            onChange={e => { const n = Math.round(Number(e.target.value)); onChange({ megaPanelRadius: !n ? 0 : Math.min(48, Math.max(0, n)) }); }} />
        </Field>
      </div>

      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate">Promo cards <span className="font-normal normal-case">(up to 4, shown beside the links on large screens)</span></p>
      {promos.map((p, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-lg border border-bone bg-white p-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-charcoal">Card {i + 1}</span>
            <button type="button" aria-label={`Remove card ${i + 1}`} onClick={() => onChange({ megaColumns: value.megaColumns, megaPromos: promos.filter((_, j) => j !== i) })}
              className="text-error/80 bg-transparent border-none cursor-pointer p-1"><Trash2 size={13} /></button>
          </div>
          <Field label="Picture">
            <ImageUpload value={p.imageUrl ? [p.imageUrl] : []} onChange={urls => setPromo(i, { imageUrl: urls[0] ?? '' })} maxFiles={1} storeId={storeId} />
          </Field>
          <Field label="Title"><input className={inp} value={p.title ?? ''} maxLength={300} onChange={e => setPromo(i, { title: e.target.value.replace(/[<>]/g, '') })} /></Field>
          <Field label="Short text"><input className={inp} value={p.text ?? ''} maxLength={500} onChange={e => setPromo(i, { text: e.target.value.replace(/[<>]/g, '') })} /></Field>
          <Field label="Tag on the card (optional)"><input className={inp} value={p.badge ?? ''} maxLength={30} placeholder="WHOLESALE" onChange={e => setPromo(i, { badge: e.target.value.replace(/[<>]/g, '') })} /></Field>
          <Field label="Button text (optional)"><input className={inp} value={p.buttonLabel ?? ''} maxLength={200} placeholder="Shop now" onChange={e => setPromo(i, { buttonLabel: e.target.value.replace(/[<>]/g, '') })} /></Field>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate">Card look <span className="font-normal normal-case">(empty = the theme's own)</span></p>
          <div className="grid grid-cols-2 gap-2 items-end">
            <OptColor label="Card background" value={p.bgColor} onChange={hex => setPromo(i, { bgColor: hex })} />
            <OptColor label="Card text" value={p.textColor} onChange={hex => setPromo(i, { textColor: hex })} />
            <OptColor label="Button" value={p.buttonBg} onChange={hex => setPromo(i, { buttonBg: hex })} />
            <OptColor label="Button text" value={p.buttonText} onChange={hex => setPromo(i, { buttonText: hex })} />
            <OptColor label="Tag" value={p.badgeBg} onChange={hex => setPromo(i, { badgeBg: hex })} />
            <OptColor label="Tag text" value={p.badgeText} onChange={hex => setPromo(i, { badgeText: hex })} />
          </div>
          <Field label="Text alignment">
            <Select value={p.align || 'left'} onChange={e => setPromo(i, { align: e.target.value as 'left' | 'center' })}>
              <option value="left">Left</option>
              <option value="center">Centre</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-[12.5px] text-charcoal">
            <input type="checkbox" checked={!!p.fill} onChange={e => setPromo(i, { fill: e.target.checked })} /> Fill the panel height and keep the button at the bottom
          </label>
          <label className="flex items-center gap-2 text-[12.5px] text-charcoal">
            <input type="checkbox" checked={!!p.link} onChange={e => setPromo(i, { link: e.target.checked ? { linkType: 'home' } : null })} /> The card is a link
          </label>
          {p.link && <LinkTargetFields value={p.link} onChange={next => setPromo(i, { link: next })} pageOptions={pageOptions} storeId={storeId} />}
          {!p.imageUrl && !(p.title ?? '').trim() && <p role="alert" className="text-[11.5px] text-error">A card needs a picture or a title.</p>}
        </div>
      ))}
      {promos.length < 12 && (
        <button type="button" onClick={() => onChange({ megaColumns: value.megaColumns, megaPromos: [...promos, { imageUrl: '', title: '', text: '', buttonLabel: '', link: null }] })}
          className="self-start flex items-center gap-1 text-[12px] font-semibold text-brand-orange bg-transparent border-none cursor-pointer"><Plus size={13} /> Add a promo card</button>
      )}
    </div>
  );
}
