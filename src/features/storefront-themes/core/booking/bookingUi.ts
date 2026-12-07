import type { LocationType } from '@/api/services/bookings';

export const LOCATION_LABEL: Record<LocationType, string> = { virtual: 'Online', in_person: 'At the store', customer_address: 'At your address' };
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const money = (n: number, c: string) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(n); } catch { return `${c} ${n}`; } };
