import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { ImageUpload, Toggle, Select, ColorField as ColorPickerField } from '@/components/comman/ui';
import type { StorefrontHeader, StorefrontFooter, LogoLink } from '@/api/services/storeTheme';
import { LinkTargetFields, type LinkTarget } from '../builder/LinkTargetFields';
import { ChromeItemsEditor } from './ChromeItemsEditor';
import { readHeaderOptions } from '@/features/storefront-themes/navigation/headerOptions';
import type { FooterOptionKey, HeaderChoice, HeaderIconSetDef, HeaderOptionKey } from '@/features/storefront-themes/themeManifest';
import { HeaderIconGlyph, type HeaderIconKind, type IconSkin } from '@/features/storefront-themes/navigation/headerIcons';

const SELECT = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none';
const INPUT = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none';

/** A number box that commits on blur, clamped to [min, max]; empty means "use the theme default" (null). */
function SizeField(props: {
  label: string; value: number | null | undefined; min: number; max: number; onChange: (v: number | null) => void; hint?: string;
}) {
  return <SizeFieldInner {...props} />;
}

function SizeFieldInner({ label, value, min, max, onChange, hint }: {
  label: string; value: number | null | undefined; min: number; max: number; onChange: (v: number | null) => void; hint?: string;
}) {
  const [text, setText] = useState(value == null ? '' : String(value));
  // The value changed from outside (undo, reset, clamp): show it. While typing, the value we just sent equals the text's number, so nothing jumps.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    const typed = text.trim() === '' ? null : Number(text);
    if (typed !== value) setText(value == null ? '' : String(value));
  }
  const commit = () => {
    if (text.trim() === '') { onChange(null); return; }
    const n = Number(text);
    if (!Number.isFinite(n)) { setText(value == null ? '' : String(value)); return; }
    onChange(Math.min(max, Math.max(min, Math.round(n))));
  };
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11.5px] text-charcoal">{label}</span>
      <input type="number" inputMode="numeric" min={min} max={max} value={text} placeholder="Theme default"
        onChange={e => {
          const raw = e.target.value;
          setText(raw);
          // apply at once while typing (the preview follows every keystroke); out-of-range numbers wait for blur to be clamped
          if (raw.trim() === '') { onChange(null); return; }
          const n = Number(raw);
          if (Number.isFinite(n) && n >= min && n <= max) onChange(Math.round(n));
        }}
        onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} className={INPUT} />
      {hint && <span className="text-[10.5px] text-slate">{hint}</span>}
    </label>
  );
}

// "Show advanced options": a seller starts with the basics (logo, layout, colours, icons, social...) and
// opens the rest on purpose. Remembered per browser; shared by the header and the footer panel.
const ADVANCED_KEY = 'sx:hf-advanced';
const advancedListeners = new Set<() => void>();
function readAdvanced(): boolean {
  try { return localStorage.getItem(ADVANCED_KEY) === '1'; } catch { return false; }
}
function writeAdvanced(on: boolean) {
  try { localStorage.setItem(ADVANCED_KEY, on ? '1' : '0'); } catch { /* private mode: lives only until reload */ }
  advancedListeners.forEach(fn => fn());
}
function useAdvancedMode(): boolean {
  return useSyncExternalStore(
    cb => { advancedListeners.add(cb); return () => { advancedListeners.delete(cb); }; },
    readAdvanced,
    () => false,
  );
}

/** Switch at the top of the header and footer panels. */
function AdvancedToggle({ hiddenGroups }: { hiddenGroups: string[] }) {
  const on = useAdvancedMode();
  return (
    <div className="flex items-start justify-between gap-3 border-b border-bone py-3">
      <div className="min-w-0">
        <p className="m-0 text-[12.5px] font-semibold text-charcoal">Show advanced options</p>
        <p className="m-0 mt-0.5 text-[10.5px] leading-snug text-slate">
          {on ? 'All settings are shown.' : `Hidden for now: ${hiddenGroups.join(', ')}. They keep working if you set them before.`}
        </p>
      </div>
      <Toggle checked={on} onChange={writeAdvanced} ariaLabel="Show advanced options" />
    </div>
  );
}

/** A collapsible settings group, like the setting groups in Shopify's theme editor. `advanced` groups only show when the seller asks for them. */
export function Group({ title, children, defaultOpen = false, advanced = false }: { title: string; children: ReactNode; defaultOpen?: boolean; advanced?: boolean }) {
  const showAdvanced = useAdvancedMode();
  if (advanced && !showAdvanced) return null;
  return (
    <details open={defaultOpen} className="group/acc border-b border-bone">
      <summary className="list-none flex items-center justify-between cursor-pointer py-3 text-[12.5px] font-semibold text-charcoal select-none [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={15} className="text-slate transition-transform group-open/acc:rotate-180" />
      </summary>
      <div className="flex flex-col gap-3 pb-4">{children}</div>
    </details>
  );
}

function luminanceOf(hex: string | null | undefined): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex ?? '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Tells the seller, in plain words, when the background they picked will make the text hard to read. */
export function ContrastNote({ bg, text, what }: { bg: string | null | undefined; text: string | null | undefined; what: string }) {
  const lb = luminanceOf(bg);
  if (lb === null) return null;
  const lt = luminanceOf(text);
  if (lt === null) {
    if (lb > 0.35) return null;
    return <p role="status" className="text-[11px] text-error m-0">This background is dark. Set the text colour to something light, or {what} may be hard to read.</p>;
  }
  const ratio = (Math.max(lb, lt) + 0.05) / (Math.min(lb, lt) + 0.05);
  if (ratio >= 4.5) return null;
  return <p role="status" className="text-[11px] text-error m-0">These two colours are too close to read comfortably ({ratio.toFixed(1)}:1, aim for 4.5:1 or more). Make the text lighter or darker.</p>;
}

/** A colour choice. Empty = the theme's own colour, shown as "Auto" (never a made-up swatch that is not on the store). */
export function ColorField({ label, value, fallback, onChange }: { label: string; value: string | null | undefined; fallback: string; onChange: (v: string | null) => void }) {
  return (
    <ColorPickerField label={label} value={value ?? ''} allowEmpty emptyLabel="Auto (theme)" pickerStart={fallback} onValueChange={v => onChange(v || null)} />
  );
}

function SwitchRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[12.5px] text-charcoal">{label}</p>
        {hint && <p className="text-[10.5px] text-slate">{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} ariaLabel={label} />
    </div>
  );
}

function TextField({ label, value, onChange, placeholder, maxLength, disabled }: {
  label: string; value: string | null | undefined; onChange: (v: string | null) => void; placeholder?: string; maxLength: number; disabled?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11.5px] text-charcoal">{label}</span>
      <input value={value ?? ''} maxLength={maxLength} placeholder={placeholder} disabled={disabled}
        onChange={e => onChange(e.target.value || null)} className={`${INPUT} disabled:opacity-50`} />
    </label>
  );
}

const PREVIEW_SKIN: IconSkin = { tipBg: '#111', tipInk: '#fff', tipRadius: 6, tipFont: 'inherit', tileRadius: 8, inverse: '#fff' };
const PREVIEW_KINDS: HeaderIconKind[] = ['search', 'account', 'wishlist', 'cart'];

/** Icon controls of the Header panel: cart switch, the theme's own icon sets (each previewed with its 4 icons), size, line weight, labels, tooltips. */
function IconLook({ header, sets, set }: { header: StorefrontHeader; sets: HeaderIconSetDef[]; set: (patch: Partial<StorefrontHeader>) => void }) {
  const eff = readHeaderOptions(header, '');
  const active = sets.find(x => x.id === header.iconSet) ?? sets[0];
  return (
    <>
      <SwitchRow label="Cart" hint="If you hide it, shoppers can only reach the cart through a link you add." checked={header.showCart !== false} onChange={v => set({ showCart: v })} />
      <div className="flex flex-col gap-1.5">
        <span className="text-[11.5px] text-charcoal" id="hdr-icon-style">Icon style</span>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="hdr-icon-style">
          {sets.map(def => {
            const on = def.id === active.id;
            return (
              <button key={def.id} type="button" role="radio" aria-checked={on} onClick={() => set({ iconSet: def.id })}
                className={`flex cursor-pointer flex-col items-start gap-2 rounded-lg border bg-white p-2.5 text-left ${on ? 'border-brand-orange ring-1 ring-brand-orange' : 'border-bone hover:border-slate'}`}>
                <span className="flex items-center gap-1.5 text-charcoal">
                  {PREVIEW_KINDS.map(k => <HeaderIconGlyph key={k} kind={k} base={16} skin={PREVIEW_SKIN} prefs={{ set: def, size: 'sm', stroke: eff.iconStroke, tooltips: false, labels: 'none' }} />)}
                </span>
                <span className="text-[11.5px] font-medium text-charcoal">{def.label}</span>
              </button>
            );
          })}
        </div>
        {active.hint && <span className="text-[10.5px] text-slate">{active.hint}</span>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Icon size</span>
          <Select value={eff.iconSize} onChange={e => set({ iconSize: e.target.value as StorefrontHeader['iconSize'] })}>
            <option value="sm">Small</option><option value="md">Medium</option><option value="lg">Large</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Line weight</span>
          <Select value={eff.iconStroke} onChange={e => set({ iconStroke: e.target.value as StorefrontHeader['iconStroke'] })}>
            <option value="thin">Thin</option><option value="regular">Regular</option><option value="bold">Bold</option>
          </Select>
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-[11.5px] text-charcoal">Text with the icons</span>
        <Select value={eff.iconLabels} onChange={e => set({ iconLabels: e.target.value as StorefrontHeader['iconLabels'] })}>
          <option value="none">Icons only</option>
          <option value="below">Icon with a small label below</option>
        </Select>
      </label>
      <SwitchRow label="Tooltip on hover" hint="A small name bubble when a shopper points at an icon. Not shown on touch screens or when labels are on." checked={header.iconTooltips !== false} onChange={v => set({ iconTooltips: v })} />
      {header.iconTooltips !== false && eff.iconLabels === 'none' && (
        <div className="flex flex-col gap-3 rounded-lg border border-bone p-3">
          <span className="text-[11.5px] font-medium text-charcoal">Tooltip look and words</span>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">Colour</span>
              <Select value={eff.iconTipStyle} onChange={e => set({ iconTipStyle: e.target.value as StorefrontHeader['iconTipStyle'] })}>
                <option value="theme">Theme default</option><option value="dark">Dark</option><option value="light">Light</option><option value="brand">Brand colour</option>
              </Select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">Shows</span>
              <Select value={eff.iconTipPosition} onChange={e => set({ iconTipPosition: e.target.value as StorefrontHeader['iconTipPosition'] })}>
                <option value="below">Below the icon</option><option value="above">Above the icon</option>
              </Select>
            </label>
          </div>
          {([['iconTipSearch', 'Search', 'Search'], ['iconTipAccount', 'Account', 'Sign in'], ['iconTipWishlist', 'Wishlist', 'Wishlist'], ['iconTipCart', 'Cart', 'Cart']] as const).map(([key, label, hint]) => (
            <label key={key} className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">{label} tooltip text</span>
              <input className={SELECT} maxLength={500} placeholder={hint} value={header[key] ?? ''} onChange={e => set({ [key]: e.target.value || null } as Partial<StorefrontHeader>)} />
            </label>
          ))}
          <span className="text-[10.5px] text-slate">Leave a text blank to keep the standard word (it follows the shopper's language).</span>
        </div>
      )}
    </>
  );
}

/** Header section settings, grouped like Shopify's header settings. Every control falls back to the theme's own look. */
export function HeaderSettingsPanel({ header, onChange, logoSlot, supports = [], choices }: {
  header: StorefrontHeader; onChange: (next: StorefrontHeader) => void; logoSlot?: ReactNode;
  /** Optional controls the active theme actually renders (its manifest's `supportedHeaderOptions`). */
  supports?: HeaderOptionKey[];
  /** The active theme's own choices for the options that vary per theme (its manifest `headerOptionChoices`). */
  choices?: { searchPosition?: HeaderChoice[]; iconSets?: HeaderIconSetDef[] };
}) {
  const iconSets = choices?.iconSets ?? [];
  const searchChoices = choices?.searchPosition ?? [{ value: 'icons', label: 'Next to the icons' }];
  const can = (k: HeaderOptionKey) => supports.includes(k);
  const set = (patch: Partial<StorefrontHeader>) => onChange({ ...header, ...patch });
  // Effective values (older stores only have the combined `headerStyle`); saving writes all three explicitly.
  const eff = readHeaderOptions(header, '');
  const setLayout = (patch: Partial<Pick<StorefrontHeader, 'logoPosition' | 'menuPosition' | 'navAlignment'>>) =>
    set({ logoPosition: eff.logoPosition, menuPosition: eff.menuPosition, navAlignment: eff.navAlignment, ...patch });
  return (
    <>
      <AdvancedToggle hiddenGroups={['Menu style', 'Menu overflow', 'Top info strip', 'Dropdown menu', 'Automatic menu items']} />
      <Group title="Logo">
        {logoSlot}
        <div className="grid grid-cols-2 gap-3">
          <SizeField label="Desktop width (px)" value={header.logoWidth} min={40} max={400} onChange={v => set({ logoWidth: v })} hint="40–400" />
          <SizeField label="Mobile width (px)" value={header.mobileLogoWidth} min={24} max={240} onChange={v => set({ mobileLogoWidth: v })} hint="24–240" />
        </div>
        <p className="text-[10.5px] text-slate">Leave empty to keep the theme's own logo size.</p>
      </Group>

      <Group title="Layout">
        {can('logoPosition') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Logo position</span>
            <Select value={eff.logoPosition} onChange={e => setLayout({ logoPosition: e.target.value as 'left' | 'center' | 'right' })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </Select>
          </label>
        )}
        {can('menuPosition') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Menu position</span>
            <Select value={eff.menuPosition} onChange={e => setLayout({ menuPosition: e.target.value as 'beside' | 'below' })}>
              <option value="beside">Same row as the logo</option>
              <option value="below">Own row below the logo</option>
            </Select>
          </label>
        )}
        {can('menuAlignment') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Menu alignment</span>
            <Select value={eff.navAlignment} onChange={e => setLayout({ navAlignment: e.target.value as 'left' | 'center' | 'right' })}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </Select>
          </label>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Header sections</span>
          <Select value={header.sectionsPosition ?? 'below'} onChange={e => set({ sectionsPosition: e.target.value as 'above' | 'below' })}>
            <option value="below">Below the header bar</option>
            <option value="above">Above the header bar</option>
          </Select>
          <span className="text-[11px] text-slate">Where the sections you add to the header are shown.</span>
        </label>
        {can('iconsPosition') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Icons position</span>
            <Select value={header.iconsPosition ?? 'right'} onChange={e => set({ iconsPosition: e.target.value as 'left' | 'center' | 'right' })}>
              <option value="right">Right</option>
              <option value="left">Left</option>
              <option value="center">Center (when the menu is on its own row)</option>
            </Select>
          </label>
        )}
        {can('ctaPosition') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Button position</span>
            <Select value={header.ctaPosition ?? 'menu'} onChange={e => set({ ctaPosition: e.target.value as 'menu' | 'right' })}>
              <option value="menu">Next to the menu</option>
              <option value="right">On the right, next to the icons</option>
            </Select>
          </label>
        )}
        {can('sticky') && <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">While scrolling</span>
          <Select value={header.stickyMode ?? (header.sticky ? 'always' : 'off')} onChange={e => { const stickyMode = e.target.value as 'off' | 'always' | 'scroll-up'; set({ stickyMode, sticky: stickyMode !== 'off' }); }}>
            <option value="off">Scrolls away with the page</option>
            <option value="always">Always stays at the top</option>
            <option value="scroll-up">Hides on scroll down, shows on scroll up</option>
          </Select>
        </label>}
        {can('transparent') && <><label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Transparent header</span>
          <Select value={!header.transparentOnHome ? 'solid' : header.transparentOnAllPages ? 'overAll' : 'over'} onChange={e => set({ transparentOnHome: e.target.value !== 'solid', transparentOnAllPages: e.target.value === 'overAll' })}>
            <option value="solid">Solid: the banner starts below the header</option>
            <option value="over">Over the banner on the home page: transparent, turns solid on scroll</option>
            <option value="overAll">Over the banner on every page (use only if every page starts with a banner)</option>
          </Select>
          <span className="text-[11px] text-slate-500">Pair it with a banner width of "Full width" or "Full screen" in the banner's own settings.</span>
        </label>
        {header.transparentOnHome && (
          <ColorField label="Text and icons over the banner" value={header.transparentTextColor} fallback="#ffffff" onChange={v => set({ transparentTextColor: v })} />
        )}</>}
      </Group>

      {can('menuStyle') && <Group title="Menu style" advanced>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Text size</span>
          <Select value={header.navFontSize ?? 'md'} onChange={e => set({ navFontSize: e.target.value as StorefrontHeader['navFontSize'] })}>
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">When shoppers point at a link</span>
          <Select value={header.navHoverStyle ?? 'none'} onChange={e => set({ navHoverStyle: e.target.value as StorefrontHeader['navHoverStyle'] })}>
            <option value="none">No effect</option>
            <option value="underline">Slide-in underline</option>
            <option value="pill">Soft highlight</option>
          </Select>
        </label>
      </Group>}

      {can('menuOverflow') && <Group title="Menu overflow" advanced>
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">When the menu has more links than fit</span>
          <Select value={header.menuOverflow ?? 'more'} onChange={e => set({ menuOverflow: e.target.value as 'scroll' | 'wrap' | 'more' })}>
            <option value="more">One line, extra links in a "More" menu</option>
            <option value="scroll">One line with scroll arrows</option>
            <option value="wrap">Wrap onto more lines</option>
          </Select>
        </label>
      </Group>}

      {can('button') && <Group title="Button">
        <p className="text-[10.5px] text-slate -mt-1">An eye-catching button next to the icons, e.g. “Shop sale”. Shown on desktop.</p>
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Button text" value={header.ctaLabel} maxLength={500} placeholder="Shop sale" onChange={v => set({ ctaLabel: v })} />
          <TextField label="Button link" value={header.ctaLink} maxLength={500} placeholder="/collections/sale" onChange={v => set({ ctaLink: v })} />
        </div>
        <p className="text-[10.5px] text-slate">Leave the text empty to hide it. Links start with https:// or /.</p>
      </Group>}

      {can('topBar') && <Group title="Top info strip" advanced>
        <SwitchRow label="Show a thin strip above the header" checked={header.topBarEnabled === true} onChange={v => set({ topBarEnabled: v })} />
        {header.topBarEnabled && (
          <>
            <TextField label="Text" value={header.topBarText} maxLength={500} placeholder="Free shipping on your first order" onChange={v => set({ topBarText: v })} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Phone" value={header.topBarPhone} maxLength={500} placeholder="+92 300 1234567" onChange={v => set({ topBarPhone: v })} />
              <TextField label="Email" value={header.topBarEmail} maxLength={500} placeholder="hello@yourstore.com" onChange={v => set({ topBarEmail: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ColorField label="Strip background" value={header.topBarBg} fallback="#161412" onChange={v => set({ topBarBg: v })} />
              <ColorField label="Strip text" value={header.topBarTextColor} fallback="#ffffff" onChange={v => set({ topBarTextColor: v })} />
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">Strip height and text size</span>
              <Select value={header.topBarSize ?? 'md'} onChange={e => set({ topBarSize: e.target.value as 'sm' | 'md' | 'lg' })}>
                <option value="sm">Small</option><option value="md">Medium</option><option value="lg">Large</option>
              </Select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <SizeField label="Exact text size (px)" value={header.topBarFontSize} min={8} max={48} onChange={v => set({ topBarFontSize: v })} hint="Empty = from the choice above" />
              <SizeField label="Space above/below (px)" value={header.topBarPadY} min={0} max={80} onChange={v => set({ topBarPadY: v })} hint="Empty = from the choice above" />
            </div>
            <div className="border-t border-bone pt-3">
              <p className="mb-2 text-[12.5px] font-semibold text-charcoal">On phones</p>
              <SwitchRow label="Hide the strip on phones" checked={header.topBarMobileHide === true} onChange={v => set({ topBarMobileHide: v })} />
              {header.topBarMobileHide !== true && (
                <div className="mt-2 flex flex-col gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11.5px] text-charcoal">Layout</span>
                    <Select value={header.topBarMobileLayout ?? 'center'} onChange={e => set({ topBarMobileLayout: e.target.value as 'center' | 'left' | 'split' })}>
                      <option value="center">Stacked, centred</option><option value="left">Stacked, left</option><option value="split">One row: text left, phone right</option>
                    </Select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11.5px] text-charcoal">Long text</span>
                    <Select value={header.topBarMobileText ?? 'shrink'} onChange={e => set({ topBarMobileText: e.target.value as 'shrink' | 'wrap' | 'truncate' })}>
                      <option value="shrink">Shrink to fit</option><option value="wrap">Normal size, wrap to more lines</option><option value="truncate">One line, cut with ...</option>
                    </Select>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <SizeField label="Text size (px)" value={header.topBarMobileFontSize} min={8} max={24} onChange={v => set({ topBarMobileFontSize: v })} hint="Empty = automatic" />
                    <SizeField label="Space above/below (px)" value={header.topBarMobilePadY} min={0} max={40} onChange={v => set({ topBarMobilePadY: v })} hint="Empty = automatic" />
                  </div>
                  <SwitchRow label="Show phone number" checked={header.topBarMobileShowPhone !== false} onChange={v => set({ topBarMobileShowPhone: v })} />
                  <SwitchRow label="Show email" checked={header.topBarMobileShowEmail !== false} onChange={v => set({ topBarMobileShowEmail: v })} />
                </div>
              )}
            </div>
            <div className="border-t border-bone pt-3">
              <p className="mb-1 text-[12.5px] font-semibold text-charcoal">Your own items</p>
              <p className="mb-2 text-[10.5px] text-slate">Add texts, social icons, links or popups (like a WhatsApp subscribe popup with your own QR). Place them left, middle or right. The theme styles them to match.</p>
              <ChromeItemsEditor items={header.topBarItems ?? []} onChange={next => set({ topBarItems: next })} showZone />
            </div>
          </>
        )}
      </Group>}

      {can('colours') && <Group title="Colours and spacing">
        <div className="grid grid-cols-2 gap-3">
          <ColorField label="Background" value={header.bgColor} fallback="#ffffff" onChange={v => set({ bgColor: v })} />
          <ColorField label="Text and icons" value={header.textColor} fallback="#161412" onChange={v => set({ textColor: v })} />
        </div>
        <ContrastNote bg={header.bgColor} text={header.textColor} what="the menu, logo and icons" />
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Height</span>
          <Select value={header.paddingY ?? 'normal'} onChange={e => set({ paddingY: e.target.value as StorefrontHeader['paddingY'] })}>
            <option value="compact">Compact</option>
            <option value="normal">Normal</option>
            <option value="spacious">Spacious</option>
          </Select>
        </label>
        <SwitchRow label="Show a line under the header" checked={header.showDivider !== false} onChange={v => set({ showDivider: v })} />
        <ColorField label="Line colour (optional)" value={header.dividerColor ?? null} fallback="#e5e5e5" onChange={dividerColor => set({ dividerColor })} />
        <div className="grid grid-cols-2 gap-3">
          {([['headerPadPx', 'Header space, desktop'], ['headerPadPxMobile', 'Header space, phone']] as const).map(([key, label]) => (
            <label key={key} className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">{label}</span>
              <Select value={header[key] == null ? '' : String(header[key])} onChange={e => set({ [key]: e.target.value === '' ? null : Number(e.target.value) })}>
                <option value="">Theme default</option>{[0, 4, 8, 12, 16, 20, 24, 32, 40, 56, 80].map(n => <option key={n} value={n}>{n}px top and bottom</option>)}
              </Select>
            </label>
          ))}
        </div>
        <ColorField label="Phone header background (optional)" value={header.headerBgMobile ?? null} fallback="#ffffff" onChange={headerBgMobile => set({ headerBgMobile })} />
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Header shadow</span>
          <Select value={header.headerShadow ?? ''} onChange={e => set({ headerShadow: (e.target.value || null) as StorefrontHeader['headerShadow'] })}>
            <option value="">Theme default</option><option value="none">None</option><option value="soft">Soft</option><option value="strong">Strong</option>
          </Select>
        </label>
      </Group>}

      <Group title="Icons">
        <SwitchRow label="Search" checked={header.showSearch !== false} onChange={v => set({ showSearch: v })} />
        {header.showSearch !== false && can('searchBar') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Search look</span>
            <Select value={header.searchStyle ?? 'icon'} onChange={e => set({ searchStyle: e.target.value as StorefrontHeader['searchStyle'] })}>
              <option value="icon">Icon only</option>
              <option value="bar">Search box (“Search products…”)</option>
            </Select>
          </label>
        )}
        {header.showSearch !== false && can('searchBar') && can('searchPosition') && header.searchStyle === 'bar' && searchChoices.length > 1 && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Search box position</span>
            <Select value={searchChoices.some(c => c.value === header.searchPosition) ? header.searchPosition : searchChoices[0].value} onChange={e => set({ searchPosition: e.target.value })}>
              {searchChoices.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
            {searchChoices.find(c => c.value === header.searchPosition)?.hint && <span className="text-[10.5px] text-slate">{searchChoices.find(c => c.value === header.searchPosition)?.hint}</span>}
          </label>
        )}
        <SwitchRow label="Account" checked={header.showAccount !== false} onChange={v => set({ showAccount: v })} />
        <SwitchRow label="Wishlist (signed-in shoppers)" checked={header.showWishlist !== false} onChange={v => set({ showWishlist: v })} />
        {can('icons') && iconSets.length > 0
          ? <IconLook header={header} sets={iconSets} set={set} />
          : <p className="text-[10.5px] text-slate">The cart icon always stays.</p>}
      </Group>

      {can('dropdown') && <Group title="Dropdown menu" advanced>
        <p className="m-0 text-[10.5px] text-slate">The small list that opens under a menu item. Big menus with photos keep their own design.</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Background</span>
            <Select value={eff.dropdownBg} onChange={e => set({ dropdownBg: e.target.value as StorefrontHeader['dropdownBg'] })}>
              <option value="theme">Theme default</option><option value="light">Light</option><option value="dark">Dark</option><option value="brand">Brand colour</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Corners</span>
            <Select value={eff.dropdownRadius} onChange={e => set({ dropdownRadius: e.target.value as StorefrontHeader['dropdownRadius'] })}>
              <option value="theme">Theme default</option><option value="square">Square</option><option value="soft">Soft</option><option value="round">Round</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Shadow</span>
            <Select value={eff.dropdownShadow} onChange={e => set({ dropdownShadow: e.target.value as StorefrontHeader['dropdownShadow'] })}>
              <option value="theme">Theme default</option><option value="none">None</option><option value="soft">Soft</option><option value="strong">Strong</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">When pointing at a link</span>
            <Select value={eff.dropdownHover} onChange={e => set({ dropdownHover: e.target.value as StorefrontHeader['dropdownHover'] })}>
              <option value="theme">Theme default</option><option value="tint">Soft highlight</option><option value="underline">Underline</option><option value="none">Nothing</option>
            </Select>
          </label>
        </div>
      </Group>}

      <Group title="Automatic menu items" advanced>
        <SwitchRow label="“Shop” dropdown" hint="Lists your categories and collections." checked={header.showShopMenu !== false} onChange={v => set({ showShopMenu: v })} />
        {header.showShopMenu !== false && <TextField label="Shop label" value={header.shopMenuLabel} maxLength={500} placeholder="Shop" onChange={v => set({ shopMenuLabel: v })} />}
        <SwitchRow label="Pages marked “show in navigation”" checked={header.includePagesInNav !== false} onChange={v => set({ includePagesInNav: v })} />
        <SwitchRow label="Blog link when the menu is empty" checked={header.showDefaultBlogLink !== false} onChange={v => set({ showDefaultBlogLink: v })} />
        {header.showDefaultBlogLink !== false && <TextField label="Blog link label" value={header.blogLinkLabel} maxLength={500} placeholder="Theme default" onChange={v => set({ blogLinkLabel: v })} />}
      </Group>
    </>
  );
}

/** Footer section settings: logo (used by the Brand block), colours and the built-in columns. */
export function FooterSettingsPanel({ footer, onChange, storeId, pageOptions, supports }: {
  footer: StorefrontFooter; onChange: (next: StorefrontFooter) => void; storeId: string; pageOptions: { slug: string; title: string }[];
  /** Optional controls the active theme actually renders (its manifest's `supportedFooterOptions`). Missing = all. */
  supports?: FooterOptionKey[];
}) {
  const set = (patch: Partial<StorefrontFooter>) => onChange({ ...footer, ...patch });
  const source = footer.logoSource ?? 'none';
  const can = (k: FooterOptionKey) => !supports || supports.includes(k);
  const anyLayout = can('layout') || can('shape') || can('spacing') || can('alignment') || can('newsletterTop') || can('mobileAccordion');
  const anyBottom = can('policyLinks') || can('currency') || can('backToTop') || can('bottomLayout') || can('poweredBy');
  const wordmark = footer.wordmarkSource ?? 'none';
  return (
    <>
      <AdvancedToggle hiddenGroups={['Bottom bar', 'Big logo at the bottom', 'Default Shop and Account columns']} />
      {anyLayout && (
      <Group title="Layout">
        {can('shape') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Footer shape</span>
            <Select value={footer.footerShape ?? ''} onChange={e => set({ footerShape: (e.target.value || null) as StorefrontFooter['footerShape'] })}>
              <option value="">Theme default (rounded panel)</option>
              <option value="panel">Rounded panel</option>
              <option value="full">Full width, edge to edge</option>
            </Select>
            <span className="text-[10.5px] text-slate">Full width fills the whole screen with the footer colour, with no rounded corners.</span>
          </label>
        )}
        {can('layout') && (
          <Select value={footer.footerStyle ?? 'columns'} aria-label="Footer layout" onChange={e => set({ footerStyle: e.target.value as StorefrontFooter['footerStyle'] })}>
            <option value="columns">Columns</option>
            <option value="minimal">Compact (wider columns, less space)</option>
          </Select>
        )}
        {(can('spacing') || can('alignment')) && (
          <div className="grid grid-cols-2 gap-3">
            {can('spacing') && (
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] text-charcoal">Spacing</span>
                <Select value={footer.paddingY ?? 'normal'} onChange={e => set({ paddingY: e.target.value as StorefrontFooter['paddingY'] })}>
                  <option value="compact">Compact</option>
                  <option value="normal">Normal</option>
                  <option value="spacious">Spacious</option>
                </Select>
              </label>
            )}
            {can('alignment') && (
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] text-charcoal">Alignment</span>
                <Select value={footer.align ?? 'left'} onChange={e => set({ align: e.target.value as StorefrontFooter['align'] })}>
                  <option value="left">Left</option>
                  <option value="center">Centred</option>
                </Select>
              </label>
            )}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          {([['headingSize', 'Heading size', [12, 13, 14, 16, 18, 20, 24, 28, 32]], ['headingSizeMobile', 'Heading size on phones', [10, 11, 12, 13, 14, 16, 18, 20, 24]], ['linkSize', 'Link size', [12, 13, 14, 15, 16, 18]], ['linkGap', 'Space between links', [2, 4, 8, 12, 16, 24]]] as const).map(([key, label, sizes]) => (
            <label key={key} className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">{label}</span>
              <Select value={footer[key] == null ? '' : String(footer[key])} onChange={e => set({ [key]: e.target.value === '' ? null : Number(e.target.value) })}>
                <option value="">Theme default</option>{sizes.map(n => <option key={n} value={n}>{n}px</option>)}
              </Select>
            </label>
          ))}
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Heading weight</span>
            <Select value={footer.headingWeight == null ? '' : String(footer.headingWeight)} onChange={e => set({ headingWeight: e.target.value === '' ? null : Number(e.target.value) })}>
              <option value="">Theme default</option><option value="400">Regular</option><option value="500">Medium</option><option value="600">Semi-bold</option><option value="700">Bold</option><option value="800">Extra bold</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Link hover</span>
            <Select value={footer.linkHover ?? ''} onChange={e => set({ linkHover: (e.target.value || null) as StorefrontFooter['linkHover'] })}>
              <option value="">Fade</option><option value="underline">Underline</option><option value="none">No effect</option>
            </Select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {([['columnGap', 'Space between columns'], ['rowGap', 'Space between rows']] as const).map(([key, label]) => (
            <label key={key} className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">{label}</span>
              <Select value={footer[key] == null ? '' : String(footer[key])} onChange={e => set({ [key]: e.target.value === '' ? null : Number(e.target.value) })}>
                <option value="">Default</option>{[0, 8, 16, 24, 32, 48, 64, 96, 128].map(n => <option key={n} value={n}>{n}px</option>)}
              </Select>
            </label>
          ))}
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Columns sit</span>
            <Select value={footer.columnsJustify ?? ''} onChange={e => set({ columnsJustify: (e.target.value || null) as StorefrontFooter['columnsJustify'] })}>
              <option value="">Default</option><option value="start">At the start</option><option value="center">Centred</option><option value="end">At the end</option><option value="between">Spread apart</option>
            </Select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Columns line up</span>
            <Select value={footer.columnsAlign ?? ''} onChange={e => set({ columnsAlign: (e.target.value || null) as StorefrontFooter['columnsAlign'] })}>
              <option value="">Default</option><option value="start">Top</option><option value="center">Middle</option><option value="end">Bottom</option><option value="stretch">Stretch</option>
            </Select>
          </label>
        </div>
        {can('newsletterTop') && (
          <SwitchRow label="Email sign-up as a wide strip on top" hint="Uses your Email sign-up block; add one if you have none."
            checked={footer.newsletterTop === true} onChange={v => set({ newsletterTop: v })} />
        )}
        {can('mobileAccordion') && (
          <SwitchRow label="Fold columns on phones" hint="Shoppers tap a heading to open its links." checked={footer.mobileAccordion !== false} onChange={v => set({ mobileAccordion: v })} />
        )}
      </Group>
      )}

      {(can('colours') || can('backgroundImage')) && (
      <Group title="Colours and background">
        {can('colours') && (
          <div className="grid grid-cols-2 gap-3">
            <ColorField label="Background" value={footer.bgColor} fallback="#161412" onChange={v => set({ bgColor: v })} />
            <ColorField label="Text" value={footer.textColor} fallback="#ede9e1" onChange={v => set({ textColor: v })} />
          </div>
        )}
        {can('colours') && (
          <ContrastNote bg={footer.bgColor} text={footer.textColor ?? "#ede9e1"} what="the footer text" />
        )}
        {can('backgroundImage') && (
          <>
            <span className="text-[11.5px] text-charcoal">Background image (optional)</span>
            <ImageUpload value={footer.bgImageUrl ? [footer.bgImageUrl] : []} onChange={urls => set({ bgImageUrl: urls[0] ?? null })} maxFiles={1} storeId={storeId} />
            {footer.bgImageUrl && (
              <label className="flex flex-col gap-1">
                <span className="text-[11.5px] text-charcoal">Darken the image: {footer.bgOverlay ?? 50}%</span>
                <input type="range" min={0} max={85} step={5} value={footer.bgOverlay ?? 50} onChange={e => set({ bgOverlay: Number(e.target.value) })} />
                <span className="text-[10.5px] text-slate">Keeps your text readable on a busy photo.</span>
              </label>
            )}
          </>
        )}
      </Group>
      )}

      {(can('socialStyle') || can('socialColour') || can('socialSize')) && (
      <Group title="Social icons">
        {can('socialStyle') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Social icon style</span>
            <Select value={footer.socialStyle ?? ''} onChange={e => set({ socialStyle: (e.target.value || null) as StorefrontFooter['socialStyle'] })}>
              <option value="">Theme default</option>
              <option value="plain">Plain icons</option>
              <option value="circle">Round buttons</option>
              <option value="square">Square buttons</option>
            </Select>
          </label>
        )}
        {can('socialColour') && (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-[11.5px] text-charcoal">Social icon colour</span>
              <Select value={footer.socialColor ?? ''} onChange={e => set({ socialColor: (e.target.value || null) as StorefrontFooter['socialColor'] })}>
                <option value="">Theme default</option>
                <option value="brand">Each platform's own colour</option>
                <option value="custom">One colour I choose</option>
              </Select>
              {footer.socialColor === 'brand' && <span className="text-[10.5px] text-slate">Facebook blue, Instagram pink, WhatsApp green, YouTube red and so on. X and TikTok are black, so they keep your footer text colour to stay visible.</span>}
            </label>
            {footer.socialColor === 'custom' && (
              <ColorField label="Icon colour" value={footer.socialCustomColor} fallback="#ffffff" onChange={v => set({ socialCustomColor: v })} />
            )}
            {footer.socialColor && (
              <SwitchRow label="Solid colour background" checked={footer.socialFilled === true} onChange={v => set({ socialFilled: v })}
                hint={footer.socialStyle === 'plain' ? 'Needs “Round buttons” or “Square buttons” above: plain icons have no background.' : 'Fills the whole button with the colour (Instagram gets its real gradient) and shows a white icon.'} />
            )}
          </>
        )}
        {can('socialSize') && (
          <SizeField label="Icon width and height (px)" value={footer.socialSize} min={24} max={72} onChange={v => set({ socialSize: v })} hint="24–72, default 40. The icon inside grows with it." />
        )}
      </Group>
      )}

      {anyBottom && (
      <Group title="Bottom bar" advanced>
        {can('policyLinks') && (
          <SwitchRow label="Policy links" hint="Links to your Privacy, Refund, Shipping and Terms pages." checked={footer.showPolicyLinks !== false} onChange={v => set({ showPolicyLinks: v })} />
        )}
        {can('currency') && <SwitchRow label="Country / currency selector" hint="Shows only when you have 2 or more countries in Markets. The currency follows the country." checked={footer.showCurrency === true} onChange={v => set({ showCurrency: v })} />}
        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] text-charcoal">Footer sections</span>
          <Select value={footer.sectionsPosition ?? 'above'} onChange={e => set({ sectionsPosition: e.target.value as 'above' | 'below' })}>
            <option value="above">Above the footer</option>
            <option value="below">Below the footer</option>
          </Select>
          <span className="text-[11px] text-slate">Where the sections you add to the footer are shown.</span>
        </label>
        {can('backToTop') && <SwitchRow label="“Back to top” link" checked={footer.showBackToTop === true} onChange={v => set({ showBackToTop: v })} />}
        {can('poweredBy') && <SwitchRow label="“Powered by Solvexo” link" hint="Shown in the bottom bar. Turn it off to hide it — on every plan." checked={footer.showPoweredBy !== false} onChange={v => set({ showPoweredBy: v })} />}
        {can('poweredBy') && footer.showPoweredBy !== false && (
          <>
            <TextField label="Credit text" value={footer.poweredByText} maxLength={1000} placeholder="Powered by Solvexo" onChange={v => set({ poweredByText: v })} />
            <TextField label="Credit link (https://…)" value={footer.poweredByUrl} maxLength={2048} placeholder="https://www.solvexo.store/" onChange={v => set({ poweredByUrl: v })} />
            {!!footer.poweredByUrl && !/^https:\/\//i.test(footer.poweredByUrl.trim()) && <p className="text-[10.5px] text-error">The link must start with https:// — until then the Solvexo link is used.</p>}
            <p className="text-[10.5px] text-slate">Leave both empty to keep “Powered by Solvexo”.</p>
          </>
        )}
        {can('bottomLayout') && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] text-charcoal">Bottom bar layout</span>
            <Select value={footer.bottomLayout ?? 'classic'} onChange={e => set({ bottomLayout: e.target.value as StorefrontFooter['bottomLayout'] })}>
              <option value="classic">Copyright and links in one row</option>
              <option value="stacked">Currency / language left, payment icons right, copyright centred below</option>
            </Select>
          </label>
        )}
        <p className="text-[10.5px] text-slate">Copyright and payment icons are blocks — add or edit them in Footer blocks.</p>
      </Group>
      )}

      {can('wordmark') && (
      <Group title="Big logo at the bottom" advanced>
        <Select value={wordmark} aria-label="Big footer logo" onChange={e => set({ wordmarkSource: e.target.value as StorefrontFooter['wordmarkSource'] })}>
          <option value="none">Don't show</option>
          <option value="store">Use store logo</option>
          <option value="custom">Upload a logo or signature image</option>
        </Select>
        {wordmark === 'custom' && (
          <ImageUpload value={footer.wordmarkUrl ? [footer.wordmarkUrl] : []} onChange={urls => set({ wordmarkUrl: urls[0] ?? null })} maxFiles={1} storeId={storeId} />
        )}
        {wordmark !== 'none' && (
          <SizeField label="Width (% of the footer)" value={footer.wordmarkWidth} min={20} max={100} onChange={v => set({ wordmarkWidth: v ?? undefined })} hint="20–100, default 60. A wide image across the very bottom, like a signature." />
        )}
      </Group>
      )}

      {can('logo') && (
      <Group title="Logo (Brand block)">
        <Select value={source} aria-label="Footer logo" onChange={e => set({ logoSource: e.target.value as StorefrontFooter['logoSource'] })}>
          <option value="none">Store name only</option>
          <option value="store">Use store logo</option>
          <option value="custom">Upload a footer logo</option>
        </Select>
        {source === 'custom' && (
          <ImageUpload value={footer.logoUrl ? [footer.logoUrl] : []} onChange={urls => set({ logoUrl: urls[0] ?? null })} maxFiles={1} storeId={storeId} />
        )}
        {source !== 'none' && (
          <SizeField label="Logo width (px)" value={footer.logoWidth} min={40} max={400} onChange={v => set({ logoWidth: v })} hint="40–400, default 140" />
        )}
        {source !== 'none' && (
          <>
            <p className="text-[11px] text-slate mt-2 mb-1">Logo link — where customers go when they click the logo.</p>
            <LinkTargetFields value={(footer.logoLink as LinkTarget | null | undefined) ?? { linkType: 'home' }}
              onChange={next => set({ logoLink: next as LogoLink })} pageOptions={pageOptions} storeId={storeId} />
          </>
        )}
      </Group>
      )}

      {can('defaultColumns') && (
      <Group title="Default Shop and Account columns" advanced>
        <SwitchRow label="Show them" hint="Only while you have no Link column blocks of your own." checked={footer.showDefaultColumns !== false} onChange={v => set({ showDefaultColumns: v })} />
        {footer.showDefaultColumns !== false && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Shop column title" value={footer.shopColumnHeading} maxLength={500} placeholder="Shop" onChange={v => set({ shopColumnHeading: v })} />
              <TextField label="Account column title" value={footer.accountColumnHeading} maxLength={500} placeholder="Account" onChange={v => set({ accountColumnHeading: v })} />
            </div>
            <TextField label="Blog link label" value={footer.blogLinkLabel} maxLength={500} placeholder="Theme default" onChange={v => set({ blogLinkLabel: v })} />
          </>
        )}
      </Group>
      )}
    </>
  );
}