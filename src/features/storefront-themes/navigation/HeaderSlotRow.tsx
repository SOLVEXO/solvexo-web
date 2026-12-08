import type { CSSProperties, ReactNode } from 'react';
import { slotColumns, type HeaderSlots, type SlotItem, type SlotName } from './headerSlots';

const MOBILE_ORDER: Record<SlotItem, string> = { logo: 'max-lg:order-1', menu: 'max-lg:order-2', icons: 'max-lg:order-3 max-lg:ms-auto' };
const COL: Record<SlotName, string> = { left: 'lg:col-start-1', center: 'lg:col-start-2', right: 'lg:col-start-3' };
const LEAN: Record<SlotName, string> = { left: '', center: 'lg:justify-center', right: 'lg:justify-end' };

/**
 * One header row laid out from the seller's choices (see computeHeaderSlots): up to three parts, each holding the logo, the menu and/or the icons,
 * and optionally the menu on its own row below. On phones every item is just placed in a line (logo, then icons at the end).
 */
export function HeaderSlotRow({ slots, nodes, menuButton, style, className = '' }: {
  slots: HeaderSlots;
  nodes: Record<SlotItem, ReactNode>;
  menuButton?: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  const cols = slotColumns(slots);
  return (
    <div className={`mx-auto flex items-center gap-3 lg:grid lg:[grid-template-columns:var(--hs-cols)] ${className}`} style={{ ...style, ['--hs-cols' as string]: cols }}>
      {menuButton}
      {(['left', 'center', 'right'] as const).map(name => slots[name].length > 0 && (
        <div key={name} className={`flex min-w-0 items-center gap-3 max-lg:contents lg:row-start-1 ${COL[name]} ${slots[name].includes('menu') ? '' : LEAN[name]}`}>
          {slots[name].map(item => <span key={item} className={`flex min-w-0 items-center ${item === 'menu' ? 'lg:flex-1' : ''} ${MOBILE_ORDER[item]}`}>{nodes[item]}</span>)}
        </div>
      ))}
      {slots.below && <div className="hidden min-w-0 lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:flex">{nodes.menu}</div>}
    </div>
  );
}
