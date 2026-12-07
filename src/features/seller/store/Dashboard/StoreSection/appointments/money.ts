/** Amount in the store's own currency (never a fixed symbol). */
export function money(n: number, currency: string): string {
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n); } catch { return `${currency} ${n}`; }
}
