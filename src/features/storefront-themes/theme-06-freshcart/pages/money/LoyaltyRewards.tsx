import { useState } from 'react';
import { ts, tsNodes } from '@/utils/tStatic';
import { Award, Check, Copy, Gift } from 'lucide-react';
import { StepsPicker } from '../../../core/loyalty/StepsPicker';
import { WaysToEarn } from '../../../core/loyalty/WaysToEarn';
import { apiRedeemReward, type LoyaltyBalance, type Reward } from '@/api/services/loyalty';
import { freshcartTheme as t } from '../../theme.config';
import { Notice, PillButton, SectionHeading } from '../../ui/freshcartForm';

/** Compact loyalty view: points + tier, optional redeemed voucher, and the reward list. */
export function LoyaltyRewards({ storeId, balance, rewards }: { storeId: string; balance: LoyaltyBalance | null; rewards: Reward[] }) {
  const [points, setPoints] = useState<number | null>(null);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [voucher, setVoucher] = useState<{ code: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [steps, setSteps] = useState<Record<string, number>>({});
  const [creditAdded, setCreditAdded] = useState('');

  const current = points ?? balance?.pointsBalance ?? 0;

  const redeem = async (reward: Reward) => {
    setError(''); setRedeeming(reward._id);
    try {
      setCreditAdded('');
      const res = await apiRedeemReward(storeId, reward._id, steps[reward._id]);
      if (res.data.voucherCode) setVoucher({ code: res.data.voucherCode, name: reward.name });
      else { setVoucher(null); setCreditAdded(reward.name); }
      setPoints(res.data.remainingBalance);
      setCopied(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : ts('pg.we_could_not_redeem_this_reward', 'We could not redeem this reward.'));
    } finally { setRedeeming(null); }
  };

  const copy = async () => {
    if (!voucher) return;
    try { await navigator.clipboard.writeText(voucher.code); setCopied(true); } catch { setError(ts('pg.copy_is_not_available_here_select_the', 'Copy is not available here. Select the code instead.')); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="p-6 md:p-8" style={{ background: t.colors.dark, color: t.colors.darkInk, borderRadius: t.cardRadiusPx }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="m-0 text-sm" style={{ opacity: 0.72 }}>{ts('pg.your_balance', 'Your balance')}</p>
            <p className="m-0 mt-1 text-4xl font-medium tracking-tight" aria-live="polite">{current.toLocaleString()} <span className="text-base font-normal" style={{ opacity: 0.72 }}>{ts('pg.word_points', 'points')}</span></p>
          </div>
          {balance?.currentTier && <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold" style={{ borderRadius: t.fieldRadiusPx, background: t.colors.bg, border: `1px solid ${t.colors.border}` }}><Award size={15} aria-hidden />{balance.currentTier}</span>}
        </div>
        {balance?.nextTier && <p className="m-0 mt-4 text-sm" style={{ opacity: 0.72 }}>{tsNodes('pg.points_to_reach', '{{points}} more points to reach {{tier}}', { tier: <strong style={{ color: t.colors.ink }}>{balance.nextTier.name}</strong> }, { points: balance.nextTier.pointsNeeded.toLocaleString() })}</p>}
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {creditAdded && <p role="status" className="m-0 text-sm font-medium">{ts('pg.reward_added_to_store_credit', '{{name}} was added to your store credit. It is used at checkout.', { name: creditAdded })}</p>}
      {voucher && (
        <Notice tone="success" action={<PillButton variant="outline" onClick={() => void copy()} style={{ height: 40, padding: '0 16px' }}>{copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}{copied ? ts('pg.word_copied', 'Copied') : ts('pg.copy_code', 'Copy code')}</PillButton>}>
          <p className="m-0">{ts('pg.redeemed_name', 'Redeemed {{name}}.', { name: voucher.name })} {ts('pg.use_this_code_in_the_promo_field_at', 'Use this code in the promo field at checkout.')}</p>
          <p className="m-0 mt-1 font-mono text-base font-semibold">{voucher.code}</p>
        </Notice>
      )}

      <WaysToEarn storeId={storeId} balance={balance} />

      <section aria-labelledby="loyalty-rewards">
        <SectionHeading><span id="loyalty-rewards">{ts('pg.available_rewards', 'Available rewards')}</span></SectionHeading>
        {rewards.length === 0 ? <p className="m-0 text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.no_rewards_available_right_now', 'No rewards available right now.')}</p> : (
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
            {rewards.map(r => {
              const cost = r.pointsCost * (r.type === 'incremental_discount' ? Math.max(1, Math.min(steps[r._id] ?? 1, Math.floor(current / r.pointsCost))) : 1);
              const can = current >= cost;
              return (
                <li key={r._id} className="flex flex-wrap items-center justify-between gap-3 p-4 md:p-5" style={{ border: `1px solid ${t.colors.border}`, borderTop: `3px solid ${t.colors.accent}`, borderRadius: t.cardRadiusPx }}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center" style={{ background: t.colors.bgAlt, borderRadius: t.fieldRadiusPx }}><Gift size={17} aria-hidden /></span>
                    <div className="min-w-0">
                      <p className="m-0 text-[15px] font-medium">{r.name}</p>
                      {r.description && <p className="m-0 text-[13px]" style={{ color: t.colors.inkMuted }}>{r.description}</p>}
                      <p className="m-0 text-[13px] font-semibold">{r.pointsCost.toLocaleString()} {ts('pg.word_points', 'points')}</p>
                    </div>
                  </div>
                  {r.type === 'incremental_discount' && <StepsPicker reward={r} points={current} value={steps[r._id] ?? 1} onChange={n => setSteps(s => ({ ...s, [r._id]: n }))} />}
<PillButton disabled={!can} loading={redeeming === r._id} onClick={() => void redeem(r)} aria-label={can ? ts('pg.redeem_name', 'Redeem {{name}}', { name: r.name }) : ts('pg.not_enough_points_to_redeem_name', 'Not enough points to redeem {{name}}', { name: r.name })}>{can ? ts('pg.word_redeem', 'Redeem') : ts('pg.not_enough_points', 'Not enough points')}</PillButton>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
