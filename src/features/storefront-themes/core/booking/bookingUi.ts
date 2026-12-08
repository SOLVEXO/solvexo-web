import type { LocationType, ServicePackage } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';

/** Read at call time so the page language is always the current one. */
export const LOCATION_LABEL: Record<LocationType, string> = {
  get virtual() { return ts('bkx.loc_online', 'Online'); },
  get in_person() { return ts('bkx.loc_store', 'At the store'); },
  get customer_address() { return ts('bkx.loc_address', 'At your address'); },
};
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const money = (n: number, c: string) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(n); } catch { return `${c} ${n}`; } };

/** A booking status in words the visitor reads (the server sends the raw status). */
export function statusLabel(status: string): string {
  switch (status) {
    case 'confirmed': return ts('bkx.st_confirmed', 'confirmed');
    case 'pending_payment': return ts('bkx.st_pending_payment', 'waiting for payment');
    case 'completed': return ts('bkx.st_completed', 'completed');
    case 'cancelled_by_buyer': return ts('bkx.st_cancelled_by_buyer', 'cancelled by you');
    case 'cancelled_by_seller': return ts('bkx.st_cancelled_by_seller', 'cancelled by the store');
    case 'no_show': return ts('bkx.st_no_show', 'missed');
    default: return status.replace(/_/g, ' ');
  }
}
/** The buy button of a package: a package the client pays the store for is a reservation, not a card payment. */
export const pkgBuyLabel = (p: ServicePackage, cardLabel: string) => (p.paysLater ? ts('bkx.pkg_reserve', 'Reserve (pay at the store)') : cardLabel);
