/** Amount in the store's own currency (never a fixed symbol). */
export function money(n: number, currency: string): string {
  try { return withPriceFormat(new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n), n.toLocaleString(), currency); } catch { return `${currency} ${n}`; }
}import { withPriceFormat } from '@/utils/currency';

