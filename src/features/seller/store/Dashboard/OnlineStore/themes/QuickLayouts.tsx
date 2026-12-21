import type { StorefrontHeader, StorefrontFooter } from '@/api/services/storeTheme';
import type { HeaderOptionKey } from '@/features/storefront-themes/themeManifest';
import { Group } from './HeaderFooterSettingsPanels';

type HeaderPatch = Partial<StorefrontHeader>;
const HEADER_LAYOUTS: { name: string; hint: string; needs: HeaderOptionKey[]; patch: HeaderPatch }[] = [
  { name: 'Classic', hint: 'Logo left, menu next to it', needs: ['logoPosition', 'menuPosition'], patch: { logoPosition: 'left', menuPosition: 'beside', navAlignment: 'left' } },
  { name: 'Centred logo', hint: 'Logo in the middle, menu under it', needs: ['logoPosition', 'menuPosition'], patch: { logoPosition: 'center', menuPosition: 'below', navAlignment: 'center' } },
  { name: 'Minimal', hint: 'Logo left, menu pushed right', needs: ['logoPosition', 'menuAlignment'], patch: { logoPosition: 'left', menuPosition: 'beside', navAlignment: 'right' } },
  { name: 'Sticky & soft', hint: 'Stays on screen while scrolling, with a light shadow', needs: ['sticky'], patch: { stickyMode: 'always', headerShadow: 'soft' } },
];

/** One-click starting points for the header. Only the settings this theme supports are changed, and everything stays editable afterwards. */
export function HeaderQuickLayouts({ header, onChange, supports }: { header: StorefrontHeader; onChange: (h: StorefrontHeader) => void; supports?: HeaderOptionKey[] }) {
  const usable = HEADER_LAYOUTS.filter(l => !supports || l.needs.every(k => supports.includes(k)));
  if (!usable.length) return null;
  return (
    <Group title="Quick layouts" defaultOpen>
      <p className="text-[11px] text-slate m-0">Pick a starting point, then fine-tune below. You can undo with the Undo button.</p>
      <div className="grid grid-cols-2 gap-2">
        {usable.map(l => (
          <button key={l.name} type="button" onClick={() => onChange({ ...header, ...l.patch })}
            className="text-left border border-bone rounded-lg bg-white px-3 py-2 cursor-pointer hover:border-charcoal">
            <span className="block text-[12.5px] font-semibold text-charcoal">{l.name}</span>
            <span className="block text-[10.5px] text-slate">{l.hint}</span>
          </button>
        ))}
      </div>
    </Group>
  );
}

const FOOTER_LAYOUTS: { name: string; hint: string; patch: Partial<StorefrontFooter> }[] = [
  { name: 'Spread columns', hint: 'Columns spread across the full width', patch: { footerStyle: 'columns', columnsJustify: 'between', columnsAlign: 'start' } },
  { name: 'Centred', hint: 'Columns grouped in the middle', patch: { footerStyle: 'columns', columnsJustify: 'center', columnsAlign: 'start' } },
  { name: 'Compact', hint: 'Wider columns, less space', patch: { footerStyle: 'minimal', columnsJustify: 'start', columnsAlign: 'start' } },
];

export function FooterQuickLayouts({ footer, onChange }: { footer: StorefrontFooter; onChange: (f: StorefrontFooter) => void }) {
  return (
    <Group title="Quick layouts" defaultOpen>
      <p className="text-[11px] text-slate m-0">Pick a starting point for how the footer columns are arranged. Your blocks and texts are not changed.</p>
      <div className="grid grid-cols-3 gap-2">
        {FOOTER_LAYOUTS.map(l => (
          <button key={l.name} type="button" onClick={() => onChange({ ...footer, ...l.patch })}
            className="text-left border border-bone rounded-lg bg-white px-2.5 py-2 cursor-pointer hover:border-charcoal">
            <span className="block text-[12px] font-semibold text-charcoal">{l.name}</span>
            <span className="block text-[10.5px] text-slate">{l.hint}</span>
          </button>
        ))}
      </div>
    </Group>
  );
}
