import client from '../client';

export interface KeyStockStats { available: number; sold: number; waitingForKey: number }
export interface KeyStockAddResult extends KeyStockStats { added: number; duplicates: number; invalid: number; servedWaitingOrders: number }

const base = (storeId: string, productId: string) => `/api/licenses/store/${storeId}/stock/${productId}`;

/** Seller: how many pre-loaded keys are ready / sold / waiting for a key (paid orders that came after the stock ran out). */
export const apiGetKeyStock = (storeId: string, productId: string): Promise<KeyStockStats> =>
  client.get(base(storeId, productId)) as Promise<KeyStockStats>;

/** Seller: add keys (one per entry). Duplicates and bad rows are skipped and reported; waiting buyers are served at once. */
export const apiAddKeyStock = (storeId: string, productId: string, keys: string[]): Promise<KeyStockAddResult> =>
  client.post(base(storeId, productId), { keys }) as Promise<KeyStockAddResult>;

/** Splits pasted text / a CSV or TXT file into keys: one per line, or the first column of each CSV row. */
export function parseKeyText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(',')[0].trim().replace(/^"|"$/g, '').trim())
    .filter(Boolean);
}
