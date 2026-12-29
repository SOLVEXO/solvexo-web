import { apiGetMyBalance, apiGetRewards, type LoyaltyBalance, type Reward } from '@/api/services/loyalty';

export interface LoyaltyData { signedOut?: boolean; unavailable: boolean; balance: LoyaltyBalance | null; rewards: Reward[] }

/** A 4xx answer means the store has no (enabled) program for this buyer - that is "unavailable", not an error to retry.
 *  Network / 5xx failures still throw so the page can offer a retry. */
export async function loadLoyalty(storeId: string): Promise<LoyaltyData> {
  try {
    const [bal, rewards] = await Promise.all([apiGetMyBalance(storeId), apiGetRewards(storeId)]);
    return { unavailable: false, balance: bal.data, rewards: rewards.data ?? [] };
  } catch (err) {
    const e = err as { status?: number; response?: { status?: number } };
    const s = e?.status ?? e?.response?.status;
    // Not signed in (or the session ran out) is not "this store has no program".
    if (s === 401) return { signedOut: true, unavailable: false, balance: null, rewards: [] };
    if (s && s >= 400 && s < 500) return { unavailable: true, balance: null, rewards: [] };
    throw err;
  }
}
