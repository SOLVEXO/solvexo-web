import { useState } from 'react';
import { useInlineEdit } from '../inlineEdit';
import { useStorefrontOptional } from '@/features/storefront/StorefrontContext';

const chip = (on: boolean) => ({
  border: `1px solid ${on ? '#4f46e5' : '#cbd5e1'}`, background: on ? '#eef2ff' : '#fff', color: on ? '#312e81' : '#64748b',
  borderRadius: 9999, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'grab', lineHeight: 1.2,
}) as const;

type FooterBlock = { _id?: string; type: string; enabled?: boolean; settings?: Record<string, unknown> & { heading?: string; links?: { label?: string }[] } };

const TYPE_LABEL: Record<string, string> = {
  footer_brand: 'Brand', footer_column: 'Links', footer_text: 'Text', footer_contact: 'Contact', footer_image: 'Image', footer_app: 'App download', footer_newsletter: 'Newsletter', social_link: 'Social',
};

/**
 * Customize preview only (renders nothing on the live store): a floating bar shown while the footer is selected. Drag a footer block to
 * reorder the columns, open a links column to reorder or remove its links. Edits go through the same footer draft as the side panel.
 */
export function FooterEditBar() {
  const inline = useInlineEdit();
  const sf = useStorefrontOptional();
  const [dragBlock, setDragBlock] = useState<string | null>(null);
  const [dragLink, setDragLink] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  if (!inline || !sf) return null;
  const footer = (sf.theme?.footer ?? {}) as { blocks?: FooterBlock[]; showCurrency?: boolean };
  const edit = (blockId: string | null, key: string, value: string) => inline.onEdit('footer', blockId, key, value);
  const blocks = (footer.blocks ?? []).filter(b => b._id && b.type !== 'social_link' && b.enabled !== false);
  const openBlock = blocks.find(b => b._id === open);
  const links = Array.isArray(openBlock?.settings?.links) ? openBlock!.settings!.links! : [];
  return (
    <div role="toolbar" aria-label="Footer items" data-footer-edit-bar
      style={{ position: 'fixed', left: '50%', bottom: 12, transform: 'translateX(-50%)', zIndex: 2147483000, pointerEvents: 'auto', width: 'max-content', maxWidth: 'calc(100vw - 24px)', maxHeight: '45vh', overflowY: 'auto', background: '#fff', color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 16, boxShadow: '0 8px 30px rgba(15,23,42,.25)', padding: '8px 10px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontFamily: 'system-ui, sans-serif', fontSize: 12 }}>
      <span style={{ fontWeight: 700 }}>Footer (drag to reorder)</span>
      {blocks.map(b => (
        <span key={b._id} draggable title="Drag to change the order" onDragStart={() => setDragBlock(b._id!)} onDragOver={e => { if (dragBlock) e.preventDefault(); }}
          onDrop={e => { e.preventDefault(); if (dragBlock && dragBlock !== b._id) edit(dragBlock, 'moveBlock', b._id!); setDragBlock(null); }} onDragEnd={() => setDragBlock(null)}
          style={{ ...chip(open === b._id), display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {'⋮⋮ '}
          <button type="button" onClick={() => setOpen(open === b._id ? null : b._id!)} aria-expanded={open === b._id}
            style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'inherit', font: 'inherit', padding: 0 }}>
            {b.settings?.heading || TYPE_LABEL[b.type] || 'Block'}
          </button>
        </span>
      ))}
      <button type="button" aria-pressed={footer.showCurrency === true} onClick={() => edit(null, 'showCurrency', footer.showCurrency === true ? 'false' : 'true')}
        style={{ ...chip(footer.showCurrency === true), cursor: 'pointer' }}>{footer.showCurrency === true ? '✓ ' : '+ '}Currency selector</button>
      {openBlock && links.length > 0 && (
        <div style={{ flexBasis: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, borderTop: '1px solid #e2e8f0', paddingTop: 6 }}>
          <span style={{ fontWeight: 600 }}>Links of {openBlock.settings?.heading || 'this column'}</span>
          {links.map((l, i) => (
            <span key={i} draggable title="Drag to change the order" onDragStart={() => setDragLink(i)} onDragOver={e => { if (dragLink !== null) e.preventDefault(); }}
              onDrop={e => { e.preventDefault(); if (dragLink !== null) edit(openBlock._id!, 'moveLink', `${dragLink},${i}`); setDragLink(null); }} onDragEnd={() => setDragLink(null)}
              style={{ ...chip(false), display: 'inline-flex', gap: 6 }}>{'⋮⋮ '}{l.label || 'Link'}
              <button type="button" aria-label={`Remove ${l.label || 'link'}`} onClick={() => edit(openBlock._id!, 'removeLink', `${i}`)} style={{ border: 0, background: 'transparent', cursor: 'pointer', color: '#b91c1c', fontWeight: 700, padding: 0 }}>×</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
