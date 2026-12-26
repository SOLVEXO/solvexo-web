import { inStoreZone } from '@/utils/storeTimeZone';
import { errorMessage } from '@/api/errorMessage';

export const PAGE_SIZE = 20;

/** An amount in MAJOR units of a currency, e.g. 1250 + 'PKR' -> "PKR 1,250.00". Falls back to a plain number for an unknown currency code. */
export function money(amount: number | null | undefined, currency: string | null | undefined, exponent = 2): string {
  const n = Number(amount ?? 0);
  const digits = Math.max(0, Math.min(4, exponent));
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  } catch {
    return `${currency ?? ''} ${n.toFixed(digits)}`.trim();
  }
}

export const when = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleString(undefined, inStoreZone(iso)) : '-');
export const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString(undefined, inStoreZone(iso)) : '-');
export const toDateInput = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Words for the sale / shift / device statuses. */
export const STATUS_LABEL: Record<string, string> = {
  completed: 'Completed', partially_refunded: 'Partly refunded', refunded: 'Refunded', voided: 'Voided', held: 'On hold',
  open: 'Open', closed: 'Closed', force_closed: 'Force closed', active: 'Active', revoked: 'Signed out', inactive: 'Inactive',
};
export const statusLabel = (s: string) => STATUS_LABEL[s] ?? s.replace(/_/g, ' ');


export const errText = (e: unknown) => errorMessage(e);


/** Same words the till app uses for the refund reasons. */
export const REFUND_REASONS: { id: string; label: string }[] = [
  { id: 'wrong_item', label: 'Wrong item' },
  { id: 'damaged_or_defective', label: 'Damaged or defective' },
  { id: 'customer_changed_mind', label: 'Customer changed their mind' },
  { id: 'price_error', label: 'Price error' },
  { id: 'duplicate_charge', label: 'Duplicate charge' },
  { id: 'other', label: 'Other' },
];

/** An amount in MINOR units (paisa, cents) shown in the store currency. 12550 + PKR (2 decimals) -> "PKR 125.50". */
export function moneyMinor(minor: number | null | undefined, currency: string | null | undefined, exponent = 2): string {
  return money(Number(minor ?? 0) / 10 ** exponent, currency, exponent);
}

/** What a person types ("125.5") -> minor units (12550). NaN when it is not a number. */
export function toMinor(input: string, exponent = 2): number {
  const n = Number(String(input).replace(/,/g, '').trim());
  return Number.isFinite(n) ? Math.round(n * 10 ** exponent) : NaN;
}

/** Minor units -> the text shown in an input ("125.5"). */
export function fromMinor(minor: number | null | undefined, exponent = 2): string {
  if (minor == null) return '';
  return String(Number((minor / 10 ** exponent).toFixed(exponent)));
}

/** Hours and minutes, e.g. 495 -> "8h 15m". */
export function hours(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

/** A fresh id for a retry-safe request (the server refuses to record the same one twice). */
export const newRequestId = () => `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** An ISO instant -> the "YYYY-MM-DDTHH:mm" text of a date-time field (your own time zone). */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${toDateInput(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** The text of a date-time field -> an ISO instant the server understands ('' when empty). */
export function fromLocalInput(v: string): string {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

/** Start of a day typed as "YYYY-MM-DD" (your own time zone) as an ISO instant; `endOfDay` gives the start of the NEXT day. */
export function dayStartIso(day: string, endOfDay = false): string {
  const d = new Date(`${day}T00:00:00`);
  if (endOfDay) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

/** A day offset from today as "YYYY-MM-DD". */
export function daysFromToday(offset: number): string {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return toDateInput(d);
}
