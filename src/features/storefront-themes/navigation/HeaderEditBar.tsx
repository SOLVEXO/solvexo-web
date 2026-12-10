import { useState } from 'react';
import { useInlineEdit } from '../inlineEdit';
import { useStorefrontOptional } from '@/features/storefront/StorefrontContext';
import { usePublicCollections, usePublicPages } from '../core/hooks/usePublicLists';

const TOGGLES = [
  { key: 'showSearch', label: 'Search' },
  { key: 'showAccount', label: 'Account' },
  { key: 'showWishlist', label: 'Wishlist' },
  { key: 'showCart', label: 'Cart' },
] as const;

const LINK_TYPES: { value: string; label: string }[] = [
  { value: 'home', label: 'Home' }, { value: 'search', label: 'Shop (all products)' }, { value: 'blog', label: 'Blog' }, { value: 'faqs', label: 'FAQs' },
  { value: 'bookings', label: 'Book' }, { value: 'cart', label: 'Cart' }, { value: 'account', label: 'Account' },
  { value: 'page', label: 'A page' }, { value: 'collection', label: 'A collection' }, { value: 'external', label: 'Web address' }, { value: 'none', label: 'No link (dropdown only)' },
];

const chip = (on: boolean) => ({
  border: `1px solid ${on ? '#4f46e5' : '#cbd5e1'}`, background: on ? '#eef2ff' : '#fff', color: on ? '#312e81' : '#64748b',
  borderRadius: 9999, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer', lineHeight: 1.2,
}) as const;
const field = { border: '1px solid #cbd5e1', borderRadius: 8, padding: '4px 8px', fontSize: 12, background: '#fff', color: '#0f172a' } as const;

type NavBlock = { type: string; enabled?: boolean; settings?: Record<string, unknown> & { label?: string; linkType?: string; pageSlug?: string; collectionId?: string; url?: string } };
type HeaderLike = { searchStyle?: string; topBarItems?: { id: string; label: string; zone: string }[]; blocks?: NavBlock[]; menuId?: string | null; ctaLabel?: string; showSearch?: boolean; showAccount?: boolean; showWishlist?: boolean; showCart?: boolean };

/**
 * Customize preview only (renders nothing on the live store): a floating bar shown while the header is selected. The seller switches header
 * items on or off, adds, removes and re-targets menu links, and can turn a shared Navigation menu into links edited right here.
 * Edits go through the same header draft as the side panel.
 */
export function HeaderEditBar() {
  const inline = useInlineEdit();
  const sf = useStorefrontOptional();
  const [label, setLabel] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [dragIcon, setDragIcon] = useState<string | null>(null);
  const [dragKid, setDragKid] = useState<number | null>(null);
  const [dragTop, setDragTop] = useState<number | null>(null);
  const storeId = sf?.store?.storeId ?? '';
  const collections = usePublicCollections(storeId);
  const pages = usePublicPages(storeId);
  if (!inline || !sf) return null;
  const header = (sf.theme?.header ?? {}) as HeaderLike;
  const edit = (blockId: string | null, key: string, value: string) => inline.onEdit('header', blockId, key, value);
  const links = (header.blocks ?? []).filter(b => b.type === 'nav_link' && b.enabled !== false);
  const hasCta = typeof header.ctaLabel === 'string' && header.ctaLabel.trim() !== '';
  const ICON_KEYS = TOGGLES.map(x => x.key.replace('show', '').toLowerCase());
  const savedOrder = (header as { iconsOrder?: string[] }).iconsOrder;
  const iconOrder = [...(Array.isArray(savedOrder) ? savedOrder.filter(k => ICON_KEYS.includes(k)) : []), ...ICON_KEYS.filter(k => !(savedOrder ?? []).includes(k))];
  const dropIcon = (to: string) => {
    if (!dragIcon || dragIcon === to) { setDragIcon(null); return; }
    const next = iconOrder.filter(k => k !== dragIcon);
    next.splice(next.indexOf(to), 0, dragIcon);
    edit(null, 'iconsOrder', next.join(','));
    setDragIcon(null);
  };
  const topItems = header.topBarItems ?? [];
  const add = () => { const v = label.trim(); if (!v) return; edit(null, 'addNav', v); setLabel(''); };
  const setTarget = (i: number, patch: Record<string, unknown>) => edit(`nav-${i}`, 'setNav', JSON.stringify(patch));
  const current = open !== null ? links[open] : undefined;
  const cs = current?.settings ?? {};
  const kids = Array.isArray(current?.settings?.children) ? (current!.settings!.children as { label?: string }[]) : [];
  return (
    <div role="toolbar" aria-label="Header items" data-header-edit-bar
      style={{ position: 'fixed', left: '50%', bottom: 12, transform: 'translateX(-50%)', zIndex: 2147483000, pointerEvents: 'auto', width: 'max-content', maxWidth: 'calc(100vw - 24px)', maxHeight: '45vh', overflowY: 'auto', background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 16, boxShadow: '0 8px 30px rgba(15,23,42,.25)', padding: '8px 10px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontFamily: 'system-ui, sans-serif', fontSize: 12 }}>
      <span style={{ fontWeight: 700 }}>Header</span>
      {[...TOGGLES].sort((a, b) => iconOrder.indexOf(a.key.replace('show', '').toLowerCase()) - iconOrder.indexOf(b.key.replace('show', '').toLowerCase())).map(x => {
        const on = header[x.key] !== false;
        const id = x.key.replace('show', '').toLowerCase();
        return <button key={x.key} type="button" draggable title="Drag to change the icon order" aria-pressed={on} onClick={() => edit(null, x.key, on ? 'false' : 'true')}
          onDragStart={e => { e.dataTransfer.setData('text/plain', id); setDragIcon(id); }} onDragOver={e => { if (dragIcon) e.preventDefault(); }} onDrop={e => { e.preventDefault(); dropIcon(id); }} onDragEnd={() => setDragIcon(null)}
          style={{ ...chip(on), cursor: 'grab' }}>{'⋮⋮ '}{on ? '✓ ' : '+ '}{x.label}</button>;
      })}
      {header.showSearch !== false && <button type="button" aria-pressed={header.searchStyle === 'bar'} onClick={() => edit(null, 'searchStyle', header.searchStyle === 'bar' ? 'icon' : 'bar')} style={chip(header.searchStyle === 'bar')}>{header.searchStyle === 'bar' ? '✓ ' : '+ '}Search bar</button>}
      <button type="button" aria-pressed={hasCta} onClick={() => edit(null, 'cta', hasCta ? 'off' : 'on')} style={chip(hasCta)}>{hasCta ? '✓ ' : '+ '}Button</button>
      <span style={{ width: 1, alignSelf: 'stretch', background: '#e2e8f0', margin: '0 2px' }} />
      <button type="button" onClick={() => edit(null, 'announcementPlacement', 'above')} style={chip(false)}>Announcement above</button>
      <button type="button" onClick={() => edit(null, 'announcementPlacement', 'below')} style={chip(false)}>Announcement below</button>
      {topItems.length > 0 && (
        <span style={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <span style={{ fontWeight: 600 }}>Top strip (drag to reorder)</span>
          {topItems.map((it, i) => (
            <span key={it.id} draggable onDragStart={() => setDragTop(i)} onDragOver={e => { if (dragTop !== null) e.preventDefault(); }}
              onDrop={e => { e.preventDefault(); if (dragTop !== null) edit(null, 'moveTop', `${dragTop},${i}`); setDragTop(null); }} onDragEnd={() => setDragTop(null)}
              style={{ ...chip(false), cursor: 'grab', display: 'inline-flex', gap: 6, alignItems: 'center' }}>{'⋮⋮ '}{it.label || 'Item'}
              <select aria-label={`Zone of ${it.label || 'item'}`} value={it.zone} onChange={e => edit(null, 'topZone', `${i},${e.target.value}`)} style={{ ...field, padding: '0 4px' }}>
                <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></span>
          ))}
        </span>
      )}
      <span style={{ width: 1, alignSelf: 'stretch', background: '#e2e8f0', margin: '0 2px' }} />
      {header.menuId
        ? (
          <>
            <span style={{ color: '#64748b' }}>Menu links come from a shared Navigation menu.</span>
            <button type="button" onClick={() => edit(null, 'detachMenu', JSON.stringify(links.map(b => b.settings ?? {})))} style={chip(false)}>Edit the links here instead</button>
          </>
        )
        : (
          <>
            {links.length === 0 && <span style={{ color: '#64748b' }}>Menu is automatic (shop, pages, blog). Adding a link makes it manual.</span>}
            {links.map((b, i) => (
              <span key={i} style={{ ...chip(open === i), display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <button type="button" aria-label={`Edit ${b.settings?.label || 'link'}`} aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'inherit', font: 'inherit', padding: 0 }}>{b.settings?.label || 'Link'}</button>
                <button type="button" aria-label={`Remove ${b.settings?.label || 'link'}`} onClick={() => { setOpen(null); edit(`nav-${i}`, 'removeNav', '1'); }} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#b91c1c', fontWeight: 700, padding: 0, fontSize: 14, lineHeight: 1 }}>×</button>
              </span>
            ))}
            <input value={label} onChange={e => setLabel(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') add(); }} placeholder="New link name" aria-label="New link name" style={{ ...field, borderRadius: 9999, width: 120 }} />
            <button type="button" onClick={add} disabled={!label.trim()} style={{ ...chip(false), opacity: label.trim() ? 1 : 0.5 }}>+ Add link</button>
            {open !== null && current && kids.length > 0 && (
              <div style={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, borderTop: '1px solid #e2e8f0', paddingTop: 6 }}>
                <span style={{ fontWeight: 600 }}>Dropdown of {cs.label || 'link'} (drag to reorder)</span>
                {kids.map((k, i) => (
                  <span key={i} draggable title="Drag to change the order" onDragStart={() => setDragKid(i)} onDragOver={e => { if (dragKid !== null) e.preventDefault(); }}
                    onDrop={e => { e.preventDefault(); if (dragKid !== null) edit(`nav-${open}`, 'moveChild', `${dragKid},${i}`); setDragKid(null); }} onDragEnd={() => setDragKid(null)}
                    style={{ ...chip(false), cursor: 'grab', display: 'inline-flex', gap: 6 }}>{'⋮⋮ '}{k.label || 'Item'}
                    <button type="button" aria-label={`Remove ${k.label || 'item'}`} onClick={() => edit(`nav-${open}`, 'removeChild', `${i}`)} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#b91c1c', fontWeight: 700, padding: 0 }}>×</button></span>
                ))}
              </div>
            )}
            {open !== null && current && (
              <div style={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, borderTop: '1px solid #e2e8f0', paddingTop: 6 }}>
                <span style={{ fontWeight: 600 }}>{cs.label || 'Link'} goes to</span>
                <select aria-label="Link type" value={cs.linkType ?? 'home'} style={field} onChange={e => setTarget(open, { linkType: e.target.value })}>
                  {LINK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                {cs.linkType === 'page' && (
                  <select aria-label="Page" value={cs.pageSlug ?? ''} style={field} onChange={e => setTarget(open, { linkType: 'page', pageSlug: e.target.value })}>
                    <option value="">Choose a page</option>
                    {pages.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}
                  </select>
                )}
                {cs.linkType === 'collection' && (
                  <select aria-label="Collection" value={cs.collectionId ?? ''} style={field} onChange={e => setTarget(open, { linkType: 'collection', collectionId: e.target.value })}>
                    <option value="">Choose a collection</option>
                    {collections.map(c => <option key={c._id} value={c.slug || c._id}>{c.name}</option>)}
                  </select>
                )}
                {cs.linkType === 'external' && (
                  <input aria-label="Web address" defaultValue={cs.url ?? ''} placeholder="https://" style={{ ...field, width: 200 }} onBlur={e => setTarget(open, { linkType: 'external', url: e.target.value.trim() })} />
                )}
              </div>
            )}
          </>
        )}
    </div>
  );
}
