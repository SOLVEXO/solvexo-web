import { useState } from 'react';
import { useInlineEdit } from '../inlineEdit';
import { useStorefrontOptional } from '@/features/storefront/StorefrontContext';

const TOGGLES = [
  { key: 'showSearch', label: 'Search' },
  { key: 'showAccount', label: 'Account' },
  { key: 'showWishlist', label: 'Wishlist' },
  { key: 'showCart', label: 'Cart' },
] as const;

const chip = (on: boolean) => ({
  border: `1px solid ${on ? '#4f46e5' : '#cbd5e1'}`, background: on ? '#eef2ff' : '#fff', color: on ? '#312e81' : '#64748b',
  borderRadius: 9999, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer', lineHeight: 1.2,
}) as const;

/**
 * Customize preview only (renders nothing on the live store): a floating bar shown while the header is selected. The seller switches header
 * items on or off, removes menu links and adds a new one, right inside the preview. Edits go through the same header draft as the side panel.
 */
export function HeaderEditBar() {
  const inline = useInlineEdit();
  const sf = useStorefrontOptional();
  const [label, setLabel] = useState('');
  if (!inline || !sf) return null;
  const header = (sf.theme?.header ?? {}) as { blocks?: { type: string; enabled?: boolean; settings?: { label?: string } }[]; menuId?: string | null; ctaLabel?: string; showSearch?: boolean; showAccount?: boolean; showWishlist?: boolean; showCart?: boolean };
  const edit = (blockId: string | null, key: string, value: string) => inline.onEdit('header', blockId, key, value);
  const links = (header.blocks ?? []).filter(b => b.type === 'nav_link' && b.enabled !== false);
  const hasCta = typeof header.ctaLabel === 'string' && header.ctaLabel.trim() !== '';
  const add = () => { const v = label.trim(); if (!v) return; edit(null, 'addNav', v); setLabel(''); };
  return (
    <div role="toolbar" aria-label="Header items" data-header-edit-bar
      style={{ position: 'fixed', left: '50%', bottom: 12, transform: 'translateX(-50%)', zIndex: 2147483000, pointerEvents: 'auto', maxWidth: 'calc(100vw - 24px)', background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 16, boxShadow: '0 8px 30px rgba(15,23,42,.25)', padding: '8px 10px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontFamily: 'system-ui, sans-serif', fontSize: 12 }}>
      <span style={{ fontWeight: 700 }}>Header</span>
      {TOGGLES.map(x => {
        const on = header[x.key] !== false;
        return <button key={x.key} type="button" aria-pressed={on} onClick={() => edit(null, x.key, on ? 'false' : 'true')} style={chip(on)}>{on ? '✓ ' : '+ '}{x.label}</button>;
      })}
      <button type="button" aria-pressed={hasCta} onClick={() => edit(null, 'cta', hasCta ? 'off' : 'on')} style={chip(hasCta)}>{hasCta ? '✓ ' : '+ '}Button</button>
      <span style={{ width: 1, alignSelf: 'stretch', background: '#e2e8f0', margin: '0 2px' }} />
      {header.menuId
        ? <span style={{ color: '#64748b' }}>Menu links come from a shared Navigation menu (edit them in Navigation).</span>
        : (
          <>
            {links.length === 0 && <span style={{ color: '#64748b' }}>Menu is automatic (shop, pages, blog). Adding a link makes it manual.</span>}
            {links.map((b, i) => (
              <span key={i} style={{ ...chip(true), display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {b.settings?.label || 'Link'}
                <button type="button" aria-label={`Remove ${b.settings?.label || 'link'}`} onClick={() => edit(`nav-${i}`, 'removeNav', '1')} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#b91c1c', fontWeight: 700, padding: 0, fontSize: 14, lineHeight: 1 }}>×</button>
              </span>
            ))}
            <input value={label} onChange={e => setLabel(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); }} placeholder="New link name" aria-label="New link name"
              style={{ border: '1px solid #cbd5e1', borderRadius: 9999, padding: '4px 10px', fontSize: 12, width: 120 }} />
            <button type="button" onClick={add} disabled={!label.trim()} style={{ ...chip(false), opacity: label.trim() ? 1 : 0.5 }}>+ Add link</button>
          </>
        )}
    </div>
  );
}
