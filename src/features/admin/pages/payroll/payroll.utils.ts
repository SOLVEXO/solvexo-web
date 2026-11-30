import { formatPKR } from '@/api/services/salesOps';

/** Pakistan time, like the server: the month being paid right now. */
export const thisMonth = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 7);
export const today = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
export const monthLabel = (m: string) => new Date(`${m}-15T00:00:00Z`).toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const rangeLabel = (from: string, to: string) => (from === to ? dayLabel(from) : `${dayLabel(from)} – ${dayLabel(to)}`);
/** A timestamp as a Pakistan-time date, e.g. 30 Nov 2026. */
export const dateLabel = (iso: string) => dayLabel(new Date(Date.parse(iso) + 5 * 3_600_000).toISOString().slice(0, 10));
export const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
export { formatPKR };
