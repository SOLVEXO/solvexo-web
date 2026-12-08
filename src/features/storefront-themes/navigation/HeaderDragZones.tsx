import { useState, type DragEvent, type HTMLAttributes, type ReactNode } from 'react';
import { useInlineEdit } from '../inlineEdit';

/** Customize preview only: while the logo or the menu is dragged, these zones show where it can be dropped. */
export type DragKind = 'logo' | 'menu' | 'icons' | 'cta';

export function DragZones({ kind, below = true, centerIcons = true, onPick }: { kind: DragKind; below?: boolean; centerIcons?: boolean; onPick: (patch: Record<string, string>) => void }) {
  const [over, setOver] = useState<number | null>(null);
  const aligns = ['left', 'center', 'right'] as const;
  const cells: { label: string; patch: Record<string, string> }[] = kind === 'logo'
    ? aligns.map(v => ({ label: `Logo ${v}`, patch: { logoPosition: v } }))
    : kind === 'icons'
      ? aligns.filter(v => centerIcons || v !== 'center').map(v => ({ label: `Icons ${v}`, patch: { iconsPosition: v } }))
      : kind === 'cta'
        ? [{ label: 'Button next to the menu', patch: { ctaPosition: 'menu' } }, { label: 'Button on the right', patch: { ctaPosition: 'right' } }]
    : below
      ? (['beside', 'below'] as const).flatMap(pos => aligns.map(a => ({ label: `${pos === 'beside' ? 'Beside logo' : 'Below logo'}, ${a}`, patch: { menuPosition: pos, navAlignment: a } })))
      : aligns.map(a => ({ label: `Menu ${a}`, patch: { navAlignment: a } }));
  return (
    <div className={`absolute inset-0 z-[60] grid gap-1 p-1 ${kind === 'cta' ? 'grid-cols-2' : kind === 'icons' && !centerIcons ? 'grid-cols-2' : 'grid-cols-3'} ${kind === 'menu' && below ? 'grid-rows-2' : ''}`} style={{ borderRadius: 'inherit' }}>
      {cells.map((c, i) => (
        <div key={c.label} onDragOver={e => { e.preventDefault(); setOver(i); }} onDragLeave={() => setOver(null)} onDrop={e => { e.preventDefault(); onPick(c.patch); }}
          className="grid place-items-center text-xs font-semibold" style={{ border: '2px dashed #4f46e5', borderRadius: 12, background: over === i ? 'rgba(79,70,229,.28)' : 'rgba(79,70,229,.1)', color: '#312e81' }}>{c.label}</div>
      ))}
    </div>
  );
}

/**
 * Customize preview only (every value is null/undefined on the live store): drag the logo or the menu to a zone, drag a menu link onto
 * another to reorder. The edits go through the same header draft as the Layout panel. `below:false` for themes whose header has one row only.
 */
export function useHeaderDrag({ below = true, centerIcons = true }: { below?: boolean; centerIcons?: boolean } = {}) {
  const inline = useInlineEdit();
  const [dragKind, setDragKind] = useState<DragKind | null>(null);
  const [navFrom, setNavFrom] = useState<string | null>(null);
  const logoProps: HTMLAttributes<HTMLElement> | undefined = inline ? {
    draggable: true, title: 'Drag to move the logo',
    onDragStart: (e: DragEvent) => { e.dataTransfer.setData('text/plain', 'logo'); setDragKind('logo'); },
    onDragEnd: () => setDragKind(null),
  } : undefined;
  const iconsProps: HTMLAttributes<HTMLElement> | undefined = inline ? {
    draggable: true, title: 'Drag to move the icons',
    onDragStart: (e: DragEvent) => { e.dataTransfer.setData('text/plain', 'icons'); setDragKind('icons'); },
    onDragEnd: () => setDragKind(null),
  } : undefined;
  const ctaProps: HTMLAttributes<HTMLElement> | undefined = inline ? {
    draggable: true, title: 'Drag to move the button',
    onDragStart: (e: DragEvent) => { e.dataTransfer.setData('text/plain', 'cta'); setDragKind('cta'); },
    onDragEnd: () => setDragKind(null),
  } : undefined;
  const menuHandle: ReactNode = inline ? (
    <span draggable title="Drag to move the menu" onDragStart={e => { e.dataTransfer.setData('text/plain', 'menu'); setDragKind('menu'); }} onDragEnd={() => setDragKind(null)}
      className="me-1 hidden cursor-grab select-none self-center rounded px-1 text-xs lg:inline" style={{ border: '1px dashed currentColor', opacity: 0.6 }}>⋮⋮</span>
  ) : null;
  const zones: ReactNode = inline && dragKind ? (
    <DragZones kind={dragKind} below={below} centerIcons={centerIcons} onPick={patch => { Object.entries(patch).forEach(([k, v]) => inline.onEdit('header', null, k, v)); setDragKind(null); }} />
  ) : null;
  /** Spread on the element of one menu link; `reorderable` is false when the links come from a shared Navigation menu. */
  const navItemProps = (id: string, reorderable: boolean): HTMLAttributes<HTMLElement> | undefined => inline && reorderable ? {
    draggable: true,
    onDragStart: (e: DragEvent) => { e.stopPropagation(); setNavFrom(id); e.dataTransfer.setData('text/plain', id); },
    onDragOver: (e: DragEvent) => { if (navFrom) e.preventDefault(); },
    onDrop: (e: DragEvent) => { if (!navFrom) return; e.preventDefault(); e.stopPropagation(); const to = /^nav-(\d+)$/.exec(id); if (to) inline.onEdit('header', navFrom, 'moveTo', to[1]); setNavFrom(null); },
    onDragEnd: () => setNavFrom(null),
  } : undefined;
  return { inline: !!inline, logoProps, iconsProps, ctaProps, menuHandle, zones, navItemProps };
}
