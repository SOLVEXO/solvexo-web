export type SlotItem = 'logo' | 'menu' | 'icons';
export type SlotName = 'left' | 'center' | 'right';

export interface HeaderSlots {
  left: SlotItem[];
  center: SlotItem[];
  right: SlotItem[];
  /** The menu sits on its own row under the logo row. */
  below: boolean;
}

/**
 * Where the logo, the menu and the icons go in a three-part header row, from the seller's choices.
 * The menu sits in the middle when the logo is on the left, otherwise on the left (its alignment then decides how it leans inside that part).
 * Several items in one part keep a fixed order so the result is always the same: left = icons, logo, menu; center = logo, menu, icons;
 * right = menu, icons, logo (the logo is the outermost item).
 */
export function computeHeaderSlots(opts: { logoPosition: SlotName; menuPosition: 'beside' | 'below'; iconsPosition: SlotName | null }): HeaderSlots {
  const below = opts.menuPosition === 'below';
  const place: Record<SlotItem, SlotName> = {
    logo: opts.logoPosition,
    icons: opts.iconsPosition ?? 'right',
    menu: opts.logoPosition === 'left' ? 'center' : 'left',
  };
  const order: Record<SlotName, SlotItem[]> = {
    left: ['icons', 'logo', 'menu'],
    center: ['logo', 'menu', 'icons'],
    right: ['menu', 'icons', 'logo'],
  };
  const out: HeaderSlots = { left: [], center: [], right: [], below };
  (['left', 'center', 'right'] as const).forEach(s => {
    out[s] = order[s].filter(i => place[i] === s && !(i === 'menu' && below));
  });
  return out;
}

/** Grid column sizes (large screens) for the three parts: the part with the menu takes the free space; a part that only holds the logo keeps it centred. */
export function slotColumns(slots: HeaderSlots): string {
  const hasMenu = (s: SlotName) => slots[s].includes('menu');
  if (hasMenu('center')) return 'auto minmax(0,1fr) auto';
  if (hasMenu('left')) return slots.center.length ? 'minmax(0,1fr) auto auto' : 'minmax(0,1fr) 0px auto';
  if (slots.center.length) return 'minmax(0,1fr) auto minmax(0,1fr)';
  return 'minmax(0,1fr) 0px minmax(0,1fr)';
}
