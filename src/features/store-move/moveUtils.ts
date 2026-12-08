import { currencySymbol, fmt2 } from '@/utils/currency';

/** Helpers every store move screen shares (Move from Shopify, Move from WordPress). */
export const errMsg = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
export const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const fmt = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString());
export const money = (sales: Record<string, number> | null | undefined) =>
  !sales || !Object.keys(sales).length ? '—' : Object.entries(sales).map(([cur, n]) => `${currencySymbol(cur)}${fmt2(n)}`).join(' · ');

/** The check report, with the old platform's numbers under one name so one table serves every move. */
export interface MoveReportView {
  rows: { id: string; label: string; source: number | null; solvexo: number }[];
  sales: { source: Record<string, number> | null; solvexo: Record<string, number> };
}
