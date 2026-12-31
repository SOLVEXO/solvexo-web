export type PosTab = 'overview' | 'sales' | 'shifts' | 'cash' | 'customers' | 'people' | 'attendance' | 'catalog' | 'reports' | 'settings' | 'insights' | 'orders';

/** `perm` = the staff permission that opens the tab (a store owner always passes). */
export const POS_TABS: { id: PosTab; label: string; perm: string }[] = [
  { id: 'overview', label: 'Overview', perm: 'pos.view' },
  { id: 'sales', label: 'Sales', perm: 'pos.view' },
  { id: 'shifts', label: 'Shifts & cash', perm: 'pos.view' },
  { id: 'cash', label: 'Cash & expenses', perm: 'pos.reports.view' },
  { id: 'customers', label: 'Customers', perm: 'pos.view' },
  { id: 'people', label: 'Devices & team', perm: 'pos.view' },
  { id: 'attendance', label: 'Attendance', perm: 'pos.reports.view' },
  { id: 'catalog', label: 'Pricing & options', perm: 'pos.settings.manage' },
  { id: 'reports', label: 'Reports', perm: 'pos.reports.view' },
  { id: 'settings', label: 'Settings', perm: 'pos.settings.manage' },
];

/** Tabs the role may open. */
export function visiblePosTabs(allowedByRole: (perm: string) => boolean) {
  return POS_TABS.filter(t => allowedByRole(t.perm));
}

/** The tab to show: the chosen one when still visible, else the first visible one. */
export function activePosTab(chosen: PosTab, visible: { id: PosTab }[]): PosTab {
  return visible.some(t => t.id === chosen) ? chosen : (visible[0]?.id ?? 'overview');
}
