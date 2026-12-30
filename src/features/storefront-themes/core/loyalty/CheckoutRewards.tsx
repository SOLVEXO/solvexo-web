import { useCallback, useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { errorMessage } from '@/api/errorMessage';
import { apiGetMyBalance, apiGetMyVouchers, apiGetRewards, apiRedeemReward, type MyVoucher, type Reward } from '@/api/services/loyalty';

interface Props {
  storeId: string;
  /** Codes already on the order. */
  applied: string[];
  busy: boolean;
  /** Puts a code on the order (same path as typing it). */
  onApply: (code: string) => void | Promise<void>;
}

/**
 * Rewards at checkout (Smile.io style): codes the customer already has apply with one click, and a reward they can afford
 * is redeemed and applied in one go. Colours come from the surrounding theme. Renders nothing when there is nothing to use.
 */
export function CheckoutRewards({ storeId, applied, busy, onApply }: Props) {
  const [vouchers, setVouchers] = useState<MyVoucher[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [points, setPoints] = useState(0);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [balance, mine] = await Promise.all([apiGetMyBalance(storeId), apiGetMyVouchers(storeId)]);
      setVouchers(mine.data ?? []);
      setPoints(balance.data.pointsBalance);
      setRewards(balance.data.programEnabled ? (await apiGetRewards(storeId)).data ?? [] : []);
    } catch { /* rewards are a convenience: the promo box still works */ }
  }, [storeId]);
  // loading on mount is the point of this effect
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (storeId) void load(); }, [storeId, load]);

  const unused = vouchers.filter(v => !applied.includes(v.code));
  // Store credit and "choose your amount" rewards are taken on the rewards page, not here.
  const affordable = rewards.filter(r => r.type !== 'store_credit' && r.type !== 'incremental_discount' && r.type !== 'free_product' && r.pointsCost <= points);
  if (!unused.length && !affordable.length) return null;

  const redeem = async (reward: Reward) => {
    setWorking(reward._id); setError('');
    try {
      const res = await apiRedeemReward(storeId, reward._id);
      if (res.data.voucherCode) await onApply(res.data.voucherCode);
      await load();
    } catch (e) { setError(errorMessage(e)); } finally { setWorking(''); }
  };

  const button = 'cursor-pointer rounded-lg bg-transparent px-3 py-2 text-left text-[13px] disabled:opacity-60';
  const look = { border: '1px solid currentColor', color: 'inherit' } as const;
  return (
    <div className="flex flex-col gap-2" data-checkout-rewards>
      <p className="m-0 flex items-center gap-1.5 text-sm font-medium"><Gift size={15} aria-hidden />{ts('pg.your_rewards', 'Your rewards')}</p>
      <div className="flex flex-wrap gap-2">
        {unused.map(v => (
          <button key={v.code} type="button" className={button} style={look} disabled={busy || !!working} onClick={() => void onApply(v.code)}>
            {ts('pg.apply_reward_name', 'Apply {{name}}', { name: v.name })}
          </button>
        ))}
        {affordable.map(r => (
          <button key={r._id} type="button" className={button} style={look} disabled={busy || !!working} onClick={() => void redeem(r)}>
            {ts('pg.use_points_for_name', 'Use {{points}} points: {{name}}', { points: r.pointsCost.toLocaleString(), name: r.name })}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="m-0 text-[13px]">{error}</p>}
    </div>
  );
}
