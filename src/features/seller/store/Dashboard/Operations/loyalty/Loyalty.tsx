import { inStoreZone } from '@/utils/storeTimeZone';
import { PageJump } from '@/components/comman/ui/Pagination';
import { useEffect, useState } from 'react';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { Modal } from '@/components/comman/ui/Modal';
import { EmptyState, SkeletonBox, Table, TabBar, type TableColumn, type Tab, Select } from '@/components/comman/ui';
import { Star, Trophy, Gift, Users, Settings, Award, Gem, Trash2, Plus, Ticket } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  apiGetLoyaltyOverview, apiGetLoyaltyProgram, apiUpdateLoyaltyProgram, apiUpdateEarningRules,
  apiCancelVoucher, apiUpdateTiers, apiGetLoyaltyMembers, apiGetMemberTransactions, apiAwardPoints,
  apiCreateReward, apiGetRewardsForManagement, apiUpdateReward, apiDeleteReward, apiGetLoyaltyVouchers,
  type LoyaltyProgram, type LoyaltyOverview, type LoyaltyMember, type LoyaltyTransaction,
  type Reward, type RewardType, type LoyaltyTier, type RewardVoucher, type VoucherStatus,
} from '@/api/services/loyalty';
import { useUrlKeepAliveTabs } from '@/hooks/useUrlKeepAliveTabs';

type TabId = 'overview' | 'tiers' | 'rewards' | 'vouchers' | 'members' | 'earning-rules';

const TABS: Tab[] = [
  { id: 'overview',      label: 'Overview',        icon: <Star size={14} />     },
  { id: 'tiers',         label: 'Tiers',           icon: <Trophy size={14} />   },
  { id: 'rewards',       label: 'Rewards Catalog', icon: <Gift size={14} />     },
  { id: 'vouchers',      label: 'Vouchers',        icon: <Ticket size={14} />   },
  { id: 'members',       label: 'Member Activity', icon: <Users size={14} />    },
  { id: 'earning-rules', label: 'Earning Rules',   icon: <Settings size={14} /> },
];

const TIER_ICONS: Record<string, { Icon: LucideIcon; color: string }> = {
  bronze:   { Icon: Award, color: '#CD7F32' },
  silver:   { Icon: Award, color: '#A0A0A0' },
  gold:     { Icon: Award, color: '#D4A017' },
  platinum: { Icon: Gem,   color: '#4A90D9' },
};

const INPUT_CLS = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg outline-none text-charcoal bg-white box-border transition-shadow duration-150 focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange/50';

const ACTIVITY_LABELS: Record<string, string> = {
  purchase: 'Points Earned from Purchases',
  review: 'Points Earned from Reviews',
  referral: 'Points Earned from Referrals',
  birthday: 'Birthday Bonuses',
  adjustment: 'Manual Adjustments',
  expire: 'Points Expired',
  redeem: 'Points Redeemed',
};

export function StoreLoyalty() {
  const { storeId } = useStoreWorkspace();
  const { activeTab, setActiveTab, isVisited, paneClassName } = useUrlKeepAliveTabs<TabId>('overview', { allowed: TABS.map((t) => t.id) });

  const [program, setProgram] = useState<LoyaltyProgram | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showCreateReward, setShowCreateReward] = useState(false);
  const [awardingMember, setAwardingMember] = useState<LoyaltyMember | null>(null);

  useEffect(() => {
    if (!storeId) return;
    apiGetLoyaltyProgram(storeId).then(res => setProgram(res.data)).catch(() => {});
  }, [storeId]);

  return (
    <>
      <StorePageHeader
        title="Loyalty & Rewards"
        subtitle="Build lasting customer relationships with a points-based loyalty program."
        actions={
          <>
            <button onClick={() => setShowSettings(true)} className="flex items-center gap-1.5 px-2.5 sm:px-4 py-[7px] bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">
              <Settings size={13} className="sm:hidden" /> <span className="hidden sm:inline">Program Settings</span>
            </button>
            <button onClick={() => setShowCreateReward(true)} className="flex items-center gap-1.5 px-2.5 sm:px-4 py-[7px] bg-brand-orange border-none rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors duration-150 hover:bg-brand-deep-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-orange/50">
              <Plus size={13} /> <span className="hidden sm:inline">Create Reward</span>
            </button>
          </>
        }
      />

      <div className="px-4 lg:px-7 pb-8 pt-5 flex flex-col gap-5">

        {program && !program.isEnabled && (
          <div className="bg-[#fff4dc] border border-[#f0d9a0] rounded-[10px] px-4 py-3 text-xs text-[#8a6200]">
            Loyalty program is currently <strong>disabled</strong> — customers aren't earning points yet. Enable it from Program Settings.
          </div>
        )}

        <TabBar tabs={TABS} active={activeTab} onChange={(id) => setActiveTab(id as TabId)} />

        {isVisited('overview') && <div className={paneClassName('overview')}><OverviewTab storeId={storeId} /></div>}
        {isVisited('tiers') && program && <div className={paneClassName('tiers')}><TiersTab storeId={storeId} program={program} onSaved={setProgram} /></div>}
        {isVisited('rewards') && <div className={paneClassName('rewards')}><RewardsTab storeId={storeId} showCreate={showCreateReward} onCloseCreate={() => setShowCreateReward(false)} /></div>}
        {isVisited('vouchers') && <div className={paneClassName('vouchers')}><VouchersTab storeId={storeId} /></div>}
        {isVisited('members') && <div className={paneClassName('members')}><MembersTab storeId={storeId} onAward={setAwardingMember} /></div>}
        {isVisited('earning-rules') && program && <div className={paneClassName('earning-rules')}><EarningRulesTab storeId={storeId} program={program} onSaved={setProgram} /></div>}
      </div>

      {showSettings && program && (
        <ProgramSettingsModal storeId={storeId} program={program} onClose={() => setShowSettings(false)} onSaved={p => { setProgram(p); setShowSettings(false); }} />
      )}
      {awardingMember && (
        <AwardPointsModal storeId={storeId} member={awardingMember} onClose={() => setAwardingMember(null)} />
      )}
    </>
  );
}

// ── Overview ──────────────────────────────────────────────────────────────────

function OverviewTab({ storeId }: { storeId: string }) {
  const [data, setData] = useState<LoyaltyOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!storeId) return;
    apiGetLoyaltyOverview(storeId).then(res => setData(res.data)).finally(() => setLoading(false));
  }, [storeId]);

  if (loading) return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white border border-bone rounded-[10px] px-5 py-4 flex flex-col gap-2">
            <SkeletonBox width="60%" height={11} />
            <SkeletonBox width="40%" height={24} />
          </div>
        ))}
      </div>
    </div>
  );
  if (!data) return <p className="text-xs text-error">Failed to load overview.</p>;

  const metrics = [
    { label: 'Program Members', value: data.programMembers.toLocaleString() },
    { label: 'Points Issued (30d)', value: data.pointsIssuedLast30Days.toLocaleString() },
    { label: 'Points Redeemed', value: data.pointsRedeemedTotal.toLocaleString() },
    { label: 'Revenue from Members (30d)', value: `$${data.revenueFromMembersLast30Days.toFixed(2)}` },
  ];

  const activityRows = Object.entries(ACTIVITY_LABELS).map(([type, label]) => ({
    label, value: data.pointsActivityLast30Days[type] ?? 0,
  }));

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map(m => (
          <div key={m.label} className="bg-white border border-bone rounded-[10px] px-5 py-4">
            <p className="text-[11px] font-medium text-slate uppercase tracking-[0.06em] mb-1">{m.label}</p>
            <p className="text-[28px] font-bold text-carbon leading-[1.15]">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-bone rounded-[10px] px-[22px] py-5">
          <p className="text-[14px] font-bold text-carbon mb-[18px]">Member Distribution</p>
          {(data.memberDistribution ?? []).length === 0 ? (
            <p className="text-xs text-slate italic">No tiers configured yet.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {(data.memberDistribution ?? []).map(tier => {
                const style = TIER_ICONS[tier.tier.toLowerCase()] ?? { Icon: Award, color: '#8C8A82' };
                return (
                  <div key={tier.tier}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <style.Icon size={18} style={{ color: style.color }} />
                        <span className="text-[13px] font-semibold text-graphite">{tier.tier}</span>
                      </div>
                      <span className="text-xs text-slate">{tier.members.toLocaleString()} members</span>
                    </div>
                    <div className="h-2 rounded-[4px] bg-bone overflow-hidden">
                      <div className="h-full rounded-[4px]" style={{ width: `${tier.percent}%`, background: style.color }} />
                    </div>
                    <p className="text-[11px] text-slate mt-[3px] text-right">{tier.percent}%</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-bone rounded-[10px] px-[22px] py-5">
          <p className="text-[14px] font-bold text-carbon mb-[18px]">Points Activity (Last 30 Days)</p>
          <div className="flex flex-col">
            {activityRows.map((item, i) => {
              const isRedeemLike = item.value < 0;
              return (
                <div key={item.label} className="flex items-center justify-between py-[10px]" style={{ borderBottom: i < activityRows.length - 1 ? '1px solid #F0EEE6' : 'none' }}>
                  <span className="text-[13px] text-graphite">{item.label}</span>
                  <span className="text-[13px] font-bold" style={{ color: isRedeemLike ? '#C13030' : '#2D8A4E' }}>
                    {item.value > 0 ? '+' : ''}{item.value.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tiers ─────────────────────────────────────────────────────────────────────

function TiersTab({ storeId, program, onSaved }: { storeId: string; program: LoyaltyProgram; onSaved: (p: LoyaltyProgram) => void }) {
  const [tiers, setTiers] = useState<LoyaltyTier[]>(program.tiers ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(i: number, patch: Partial<LoyaltyTier>) {
    setTiers(prev => prev.map((t, idx) => idx === i ? { ...t, ...patch } : t));
  }

  async function save() {
    setError('');
    if (tiers.some(t => !t.name.trim())) {
      setError('Every tier needs a name.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiUpdateTiers(storeId, tiers.map(t => ({ ...t, benefits: t.benefits.map(b => b.trim()).filter(Boolean) })));
      onSaved(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save tiers.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white border border-bone rounded-[10px] px-[22px] py-5 flex flex-col gap-4">
      <p className="text-[14px] font-bold text-carbon">Tier Thresholds</p>
      {tiers.map((tier, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_110px_110px_120px_1fr_32px] gap-2.5 items-end">
          <div>
            <label className="text-xs font-medium text-graphite mb-[5px] block">Tier Name</label>
            <input value={tier.name} onChange={e => update(i, { name: e.target.value })}
              className={INPUT_CLS} />
          </div>
          <div>
            <label className="text-xs font-medium text-graphite mb-[5px] block">Min Points</label>
            <input type="number" value={tier.minPoints} onChange={e => update(i, { minPoints: Number(e.target.value) })}
              className={INPUT_CLS} />
          </div>
          <div>
            <label className="text-xs font-medium text-graphite mb-[5px] block">Points multiplier</label>
            <input type="number" min={1} max={10} step={0.25} aria-label="Points multiplier" value={tier.pointsMultiplier ?? 1} onChange={e => update(i, { pointsMultiplier: Number(e.target.value) })}
              className={INPUT_CLS} />
          </div>
          <div>
            <label className="text-xs font-medium text-graphite mb-[5px] block">Entry bonus points</label>
            <input type="number" min={0} aria-label="Entry bonus points" value={tier.entryBonusPoints ?? 0} onChange={e => update(i, { entryBonusPoints: Number(e.target.value) })}
              className={INPUT_CLS} />
          </div>
          <div>
            <label className="text-xs font-medium text-graphite mb-[5px] block">Other perks (comma-separated)</label>
            <input value={tier.benefits.join(',')} onChange={e => update(i, { benefits: e.target.value.split(',') })}
              className={INPUT_CLS} />
          </div>
          <button onClick={() => setTiers(prev => prev.filter((_, idx) => idx !== i))} className="w-8 h-8 flex items-center justify-center bg-white border border-bone rounded-lg text-error cursor-pointer transition-colors duration-150 hover:bg-error hover:text-white hover:border-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <p className="text-[12px] text-slate">The multiplier applies to points earned on orders (1 = no change). The entry bonus is given once, when a member reaches the level. Other perks are text your customers see; you deliver them yourself.</p>
      {error && <p role="alert" className="text-[12.5px] text-error">{error}</p>}
      <div className="flex gap-2">
        <button onClick={() => setTiers(prev => [...prev, { name: '', minPoints: 0, benefits: [] }])} className="px-3.5 py-[7px] bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">
          + Add Tier
        </button>
        <button onClick={save} disabled={saving} className="px-6 py-[7px] bg-brand-orange border-none rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors duration-150 hover:bg-brand-deep-orange disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-orange/50">
          {saving ? 'Saving…' : 'Save Tiers'}
        </button>
      </div>
    </div>
  );
}

// ── Rewards Catalog ───────────────────────────────────────────────────────────

const emptyRewardForm = { name: '', description: '', pointsCost: '', type: 'fixed_discount' as RewardType, discountValue: '', productId: '', stockLimit: '' };

/** Reward types that carry a number, and what that number is (amounts are in the store's currency). */
const REWARD_VALUE_LABEL: Partial<Record<RewardType, string>> = {
  fixed_discount: 'Amount off', percentage_discount: 'Percent off', store_credit: 'Store credit amount', incremental_discount: 'Amount off per step',
};

function describeReward(r: Reward): string {
  if (r.type === 'fixed_discount') return `${r.discountValue} off`;
  if (r.type === 'percentage_discount') return `${r.discountValue}% off`;
  if (r.type === 'free_shipping') return 'Free shipping';
  if (r.type === 'store_credit') return `${r.discountValue} store credit`;
  if (r.type === 'incremental_discount') return `${r.discountValue} off per ${r.pointsCost} points`;
  return 'Free product';
}

function RewardsTab({ storeId, showCreate, onCloseCreate }: { storeId: string; showCreate: boolean; onCloseCreate: () => void }) {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyRewardForm);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!storeId) return;
    apiGetRewardsForManagement(storeId).then(res => setRewards(res.data ?? [])).finally(() => setLoading(false));
  }, [storeId]);

  async function handleCreate() {
    if (!form.name || !form.pointsCost) { setFormError('Enter a name and a points cost'); return; }
    setFormError('');
    try {
      const res = await apiCreateReward(storeId, {
        name: form.name,
        description: form.description || undefined,
        pointsCost: Number(form.pointsCost),
        type: form.type,
        discountValue: REWARD_VALUE_LABEL[form.type] && form.discountValue ? Number(form.discountValue) : undefined,
        productId: form.type === 'free_product' ? form.productId || undefined : undefined,
        stockLimit: form.stockLimit ? Number(form.stockLimit) : undefined,
      });
      setRewards(prev => [res.data, ...prev]);
      setForm(emptyRewardForm);
      onCloseCreate();
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Could not create the reward'); }
  }

  async function toggleActive(r: Reward) {
    const res = await apiUpdateReward(storeId, r._id, { isActive: !r.isActive });
    setRewards(prev => prev.map(x => x._id === r._id ? res.data : x));
  }

  async function remove(r: Reward) {
    await apiDeleteReward(storeId, r._id);
    setRewards(prev => prev.filter(x => x._id !== r._id));
  }

  return (
    <div className="flex flex-col gap-5">
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white border border-bone rounded-[10px] px-[22px] py-5 flex flex-col gap-3">
              <SkeletonBox width="70%" height={16} />
              <SkeletonBox width="40%" height={13} />
              <SkeletonBox width="100%" height={30} rounded="7px" />
            </div>
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <EmptyState
          icon={<Gift size={28} className="text-brand-orange opacity-55" />}
          title="No rewards yet"
          description={'Click "+ Create Reward" to add your first reward.'}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rewards.map(r => (
            <div key={r._id} className="bg-white border border-bone rounded-[10px] px-[22px] py-5 transition-transform duration-200 hover:-translate-y-[1px]">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-carbon">{r.name}</p>
                <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold" style={{ background: r.isActive ? '#E3F4EA' : '#F0EEE6', color: r.isActive ? '#1E7A3C' : '#5A5852' }}>
                  {r.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {r.description && <p className="text-xs text-slate mb-2">{r.description}</p>}
              <p className="text-[13px] font-bold text-brand-orange mb-3">{r.pointsCost} points</p>
              <p className="text-xs text-slate mb-3">
                {describeReward(r)}
                {r.stockLimit != null && ` — ${r.redeemedCount}/${r.stockLimit} redeemed`}
              </p>
              <div className="flex gap-2">
                <button onClick={() => toggleActive(r)} className="flex-1 py-[7px] bg-white border border-bone rounded-[7px] text-xs text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">
                  {r.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button onClick={() => remove(r)} className="flex-1 py-[7px] bg-white border border-bone rounded-[7px] text-xs text-error cursor-pointer transition-colors duration-150 hover:bg-error hover:text-white hover:border-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <Modal title="Create Reward" onClose={onCloseCreate} mobileSheet footer={
          <>
            <button onClick={onCloseCreate} className="px-4 py-2 bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">Cancel</button>
            <button onClick={handleCreate} className="px-4 py-2 bg-brand-orange border-none rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors duration-150 hover:bg-brand-deep-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-orange/50">Create</button>
          </>
        }>
          <div className="flex flex-col gap-3.5">
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Name</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className={INPUT_CLS} />
            </div>
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Points Cost</label>
              <input type="number" value={form.pointsCost} onChange={e => setForm(f => ({ ...f, pointsCost: e.target.value }))}
                className={INPUT_CLS} />
            </div>
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Type</label>
              <Select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as RewardType }))}>
                <option value="fixed_discount">Amount off</option>
                <option value="percentage_discount">Percentage off</option>
                <option value="free_shipping">Free shipping</option>
                <option value="free_product">Free product</option>
                <option value="store_credit">Store credit</option>
                <option value="incremental_discount">Customer chooses the amount</option>
              </Select>
            </div>
            {form.type === 'incremental_discount' && <p className="m-0 text-xs text-slate">The customer spends this many points per step, as many steps as they like. Set the amount one step is worth.</p>}
            {REWARD_VALUE_LABEL[form.type] ? (
              <div>
                <label className="text-xs font-medium text-graphite mb-[5px] block">{REWARD_VALUE_LABEL[form.type]}</label>
                <input type="number" min={0} aria-label={REWARD_VALUE_LABEL[form.type]} value={form.discountValue} onChange={e => setForm(f => ({ ...f, discountValue: e.target.value }))}
                  className={INPUT_CLS} />
              </div>
            ) : form.type === 'free_product' && (
              <div>
                <label className="text-xs font-medium text-graphite mb-[5px] block">Product ID</label>
                <input value={form.productId} onChange={e => setForm(f => ({ ...f, productId: e.target.value }))}
                  className={INPUT_CLS} />
              </div>
            )}
            {formError && <p role="alert" className="m-0 text-xs text-error">{formError}</p>}
            <div>
              <label className="text-xs font-medium text-graphite mb-[5px] block">Stock Limit (optional)</label>
              <input type="number" value={form.stockLimit} onChange={e => setForm(f => ({ ...f, stockLimit: e.target.value }))}
                className={INPUT_CLS} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── Vouchers ──────────────────────────────────────────────────────────────────

// Real, redeemed reward codes — the actual claimable benefit `RewardsTab`'s
// point-cost/stock only sets the PRICE of. Without this tab a seller could
// see a reward get redeemed (stock/points decrement) with no way to ever
// see the resulting code again, or tell an outstanding voucher apart from
// one already spent at checkout or quietly gone stale.
const VOUCHER_FILTERS: { id: VoucherStatus | 'all'; label: string }[] = [
  { id: 'all',     label: 'All'     },
  { id: 'active',  label: 'Active'  },
  { id: 'used',    label: 'Used'    },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'expired', label: 'Expired' },
];

function VoucherStatusBadge({ voucher }: { voucher: RewardVoucher }) {
  if (voucher.status === 'used') {
    return <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold bg-[#F0EEE6] text-[#5A5852]">Used</span>;
  }
  if (voucher.status === 'cancelled') {
    return <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold bg-[#F0EEE6] text-[#5A5852]">Cancelled</span>;
  }
  if (voucher.status === 'expired' || voucher.isExpired) {
    return <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold bg-error-bg text-error">Expired</span>;
  }
  return <span className="px-2.5 py-[3px] rounded-[5px] text-[11px] font-semibold bg-[#E3F4EA] text-[#1E7A3C]">Active</span>;
}

function VouchersTab({ storeId }: { storeId: string }) {
  const [vouchers, setVouchers] = useState<RewardVoucher[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<VoucherStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const limit = 20;
  const [reload, setReload] = useState(0);
  const [cancelling, setCancelling] = useState<RewardVoucher | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);

  async function confirmCancel() {
    if (!cancelling) return;
    setCancelBusy(true);
    try {
      await apiCancelVoucher(storeId, cancelling._id);
      setCancelling(null);
      setReload(n => n + 1);
    } catch { /* the error toast is shown by the API client */ } finally {
      setCancelBusy(false);
    }
  }

  useEffect(() => {
    if (!storeId) return;
    setLoading(true);
    apiGetLoyaltyVouchers(storeId, page, limit, filter === 'all' ? undefined : filter)
      .then(res => { setVouchers(res.data.vouchers ?? []); setTotal(res.data.pagination.total); })
      .finally(() => setLoading(false));
  }, [storeId, page, filter, reload]);

  const columns: TableColumn<RewardVoucher>[] = [
    {
      key: 'code', header: 'Voucher Code',
      render: v => <span className="font-mono font-semibold text-charcoal">{v.code}</span>,
    },
    {
      key: 'reward', header: 'Reward',
      render: v => <span className="text-charcoal">{v.reward?.name ?? '—'}</span>,
    },
    {
      key: 'user', header: 'Redeemed By',
      render: v => (
        <div>
          <p className="text-charcoal">{v.user?.name ?? 'Unknown'}</p>
          <p className="text-[11px] text-slate">{v.user?.email}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: v => <VoucherStatusBadge voucher={v} /> },
    { key: 'createdAt', header: 'Redeemed', render: v => <span className="text-slate">{new Date(v.createdAt).toLocaleDateString(undefined, inStoreZone(v.createdAt))}</span> },
    {
      key: 'expiresAt', header: 'Expires',
      render: v => <span className="text-slate">{new Date(v.expiresAt).toLocaleDateString(undefined, inStoreZone(v.expiresAt))}</span>,
    },
    {
      key: 'orderId', header: 'Order',
      render: v => v.orderId ? <span className="text-slate">#{v.orderId.slice(-6).toUpperCase()}</span> : <span className="text-slate">—</span>,
    },
    {
      key: 'actions', header: 'Actions',
      render: v => v.status === 'active' && !v.isExpired
        ? <button type="button" onClick={() => setCancelling(v)} className="text-xs font-medium text-error cursor-pointer bg-transparent border-none underline">Cancel code</button>
        : <span className="text-slate">—</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible">
        {VOUCHER_FILTERS.map(f => (
          <button
            key={f.id}
            onClick={() => { setFilter(f.id); setPage(1); }}
            className="shrink-0 whitespace-nowrap px-3 py-[6px] rounded-full text-xs font-medium cursor-pointer border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50"
            style={{
              background: filter === f.id ? '#141413' : '#fff',
              color: filter === f.id ? '#fff' : '#4A4945',
              borderColor: filter === f.id ? '#141413' : '#E8E6DC',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {cancelling && (
        <Modal title="Cancel this code?" onClose={() => setCancelling(null)} mobileSheet footer={
          <>
            <button onClick={() => setCancelling(null)} className="px-4 py-2 bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer">Keep it</button>
            <button onClick={() => void confirmCancel()} disabled={cancelBusy} className="px-4 py-2 bg-error border-none rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50">{cancelBusy ? 'Cancelling…' : 'Cancel code'}</button>
          </>
        }>
          <p className="text-[13px] text-graphite">{cancelling.code} will stop working and the points spent on it go back to {cancelling.user?.name ?? 'the customer'}.</p>
        </Modal>
      )}

      <div className="bg-white border border-bone rounded-[10px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-bone">
          <p className="text-[13px] font-semibold text-carbon">{loading ? 'Loading vouchers…' : `${total} Voucher${total === 1 ? '' : 's'}`}</p>
        </div>
        <Table
          columns={columns}
          data={vouchers}
          keyExtractor={v => v._id}
          loading={loading}
          emptyState={{
            icon: <Ticket size={28} className="text-brand-orange opacity-55" />,
            title: 'No vouchers issued yet',
            description: 'A voucher code appears here every time a customer redeems a reward — track which ones are still outstanding vs. already used.',
          }}
        />
      </div>

      {total > limit && (
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] text-slate">Page {page} of {Math.max(1, Math.ceil(total / limit))}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              className="px-3 py-[6px] bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">
              Previous
            </button>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / limit)}
              className="px-3 py-[6px] bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">
              Next
            </button>
            <PageJump page={page} totalPages={Math.max(1, Math.ceil(total / limit))} onChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Member Activity ───────────────────────────────────────────────────────────

function MembersTab({ storeId, onAward }: { storeId: string; onAward: (m: LoyaltyMember) => void }) {
  const [members, setMembers] = useState<LoyaltyMember[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!storeId) return;
    apiGetLoyaltyMembers(storeId).then(res => { setMembers(res.data.members ?? []); setTotal(res.data.pagination.total); }).finally(() => setLoading(false));
  }, [storeId]);

  const columns: TableColumn<LoyaltyMember>[] = [
    {
      key: 'user', header: 'Customer',
      render: m => (
        <div>
          <p className="font-semibold text-charcoal">{m.user?.name ?? 'Unknown'}</p>
          <p className="text-[11px] text-slate">{m.user?.email}</p>
        </div>
      ),
    },
    { key: 'pointsBalance', header: 'Points Balance', render: m => <span className="font-semibold text-charcoal">{m.pointsBalance.toLocaleString()}</span> },
    { key: 'lifetimePoints', header: 'Lifetime Points', render: m => <span className="text-slate">{m.lifetimePoints.toLocaleString()}</span> },
    { key: 'currentTier', header: 'Tier', render: m => <span className="text-slate">{m.currentTier ?? '—'}</span> },
    { key: 'lastActivityAt', header: 'Last Activity', render: m => <span className="text-slate">{new Date(m.lastActivityAt).toLocaleDateString(undefined, inStoreZone(m.lastActivityAt))}</span> },
    {
      key: 'actions', header: '',
      render: m => <button onClick={() => onAward(m)} className="text-xs font-medium text-brand-orange bg-transparent border-none cursor-pointer transition-opacity duration-150 hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50 rounded-sm">Award Points</button>,
    },
  ];

  return (
    <div className="bg-white border border-bone rounded-[10px] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-bone">
        <p className="text-[13px] font-semibold text-carbon">{loading ? 'Loading members…' : `${total} Member${total === 1 ? '' : 's'}`}</p>
      </div>
      <Table
        columns={columns}
        data={members}
        keyExtractor={m => m._id}
        loading={loading}
        emptyState={{ icon: <Users size={28} className="text-brand-orange opacity-55" />, title: 'No loyalty members yet', description: 'Members will appear here once customers start earning points.' }}
      />
    </div>
  );
}

// ── Earning Rules ─────────────────────────────────────────────────────────────

function EarningRulesTab({ storeId, program, onSaved }: { storeId: string; program: LoyaltyProgram; onSaved: (p: LoyaltyProgram) => void }) {
  const [form, setForm] = useState({
    pointsPerDollar: String(program.pointsPerDollar),
    pointsPerReview: String(program.pointsPerReview),
    pointsPerReferral: String(program.pointsPerReferral),
    pointsPerSignup: String(program.pointsPerSignup ?? 0),
    referralFriendDiscount: String(program.referralFriendDiscount ?? 0),
    referralFriendDiscountType: program.referralFriendDiscountType ?? 'fixed_discount',
    birthdayBonusPoints: String(program.birthdayBonusPoints),
    socialFollowPoints: String(program.socialFollowPoints ?? 0),
    instagramUrl: program.instagramUrl ?? '',
    facebookUrl: program.facebookUrl ?? '',
    tiktokUrl: program.tiktokUrl ?? '',
    rewardsButtonPosition: program.rewardsButtonPosition ?? 'left',
  });
  const [showButton, setShowButton] = useState(!!program.showRewardsButton);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await apiUpdateEarningRules(storeId, {
        pointsPerDollar: Number(form.pointsPerDollar),
        pointsPerReview: Number(form.pointsPerReview),
        pointsPerReferral: Number(form.pointsPerReferral),
        pointsPerSignup: Number(form.pointsPerSignup),
        referralFriendDiscount: Number(form.referralFriendDiscount),
        referralFriendDiscountType: form.referralFriendDiscountType as 'fixed_discount' | 'percentage_discount',
        birthdayBonusPoints: Number(form.birthdayBonusPoints),
        socialFollowPoints: Number(form.socialFollowPoints),
        instagramUrl: form.instagramUrl.trim(),
        facebookUrl: form.facebookUrl.trim(),
        tiktokUrl: form.tiktokUrl.trim(),
        showRewardsButton: showButton,
        rewardsButtonPosition: form.rewardsButtonPosition as 'left' | 'right',
      });
      onSaved(res.data);
    } finally {
      setSaving(false);
    }
  }

  const fields: { key: keyof typeof form; label: string; hint: string }[] = [
    { key: 'pointsPerDollar', label: 'Points per $1 spent', hint: 'Awarded automatically when an order is completed' },
    { key: 'pointsPerReview', label: 'Points per verified review', hint: 'Awarded automatically for a star rating on a verified purchase' },
    { key: 'pointsPerReferral', label: 'Points per referral', hint: 'Given when a referred friend completes their first order' },
    { key: 'referralFriendDiscount', label: 'Referred friend gets (discount)', hint: 'Welcome discount for a new customer who joins through a referral link. 0 = none' },
    { key: 'pointsPerSignup', label: 'Points for creating an account', hint: 'Given once, when a new customer confirms their account' },
    { key: 'birthdayBonusPoints', label: 'Birthday bonus points', hint: 'Given once a year. The customer saves their birthday on the rewards page at least 30 days before' },
    { key: 'socialFollowPoints', label: 'Points for following you', hint: 'Given once per network when the customer opens your page below (a follow itself cannot be checked)' },
  ];

  return (
    <div className="bg-white border border-bone rounded-[10px] px-[22px] py-5 flex flex-col gap-4 max-w-[480px]">
      <p className="text-[14px] font-bold text-carbon">Earning Rules</p>
      {fields.map(f => (
        <div key={f.key}>
          <label className="text-xs font-medium text-graphite mb-[5px] block">{f.label}</label>
          <input type="number" value={form[f.key]} onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
            className={INPUT_CLS} />
          <p className="text-[11px] text-slate mt-1">{f.hint}</p>
        </div>
      ))}
      {(['instagramUrl', 'facebookUrl', 'tiktokUrl'] as const).map(key => {
        const label = { instagramUrl: 'Instagram page link', facebookUrl: 'Facebook page link', tiktokUrl: 'TikTok page link' }[key];
        return (
          <div key={key}>
            <label className="text-xs font-medium text-graphite mb-[5px] block">{label}</label>
            <input type="url" aria-label={label} placeholder="https://" value={form[key]} onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))} className={INPUT_CLS} />
          </div>
        );
      })}
      <label className="flex items-center gap-2.5 cursor-pointer">
        <input type="checkbox" checked={showButton} onChange={e => setShowButton(e.target.checked)} className="w-4 h-4 cursor-pointer" />
        <span className="text-[13px] text-graphite">Show a floating "Rewards" button on my store</span>
      </label>
      {showButton && (
        <div>
          <label className="text-xs font-medium text-graphite mb-[5px] block">Button position</label>
          <Select value={form.rewardsButtonPosition} onChange={e => setForm(prev => ({ ...prev, rewardsButtonPosition: e.target.value as 'left' | 'right' }))}>
            <option value="left">Bottom left</option>
            <option value="right">Bottom right</option>
          </Select>
        </div>
      )}
      <button onClick={save} disabled={saving} className="px-6 py-2.5 bg-brand-orange border-none rounded-lg text-[13px] font-semibold text-white cursor-pointer self-start transition-colors duration-150 hover:bg-brand-deep-orange disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-orange/50">
        {saving ? 'Saving…' : 'Save Earning Rules'}
      </button>
    </div>
  );
}

// ── Modals ────────────────────────────────────────────────────────────────────

function ProgramSettingsModal({ storeId, program, onClose, onSaved }: { storeId: string; program: LoyaltyProgram; onClose: () => void; onSaved: (p: LoyaltyProgram) => void }) {
  const [isEnabled, setIsEnabled] = useState(program.isEnabled);
  const [expiry, setExpiry] = useState(program.pointsExpiryMonths != null ? String(program.pointsExpiryMonths) : '');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await apiUpdateLoyaltyProgram(storeId, { isEnabled, pointsExpiryMonths: expiry ? Number(expiry) : null });
      onSaved(res.data);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Program Settings" onClose={onClose} mobileSheet footer={
      <>
        <button onClick={onClose} className="px-4 py-2 bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">Cancel</button>
        <button onClick={save} disabled={saving} className="px-4 py-2 bg-brand-orange border-none rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors duration-150 hover:bg-brand-deep-orange disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-orange/50">
          {saving ? 'Saving…' : 'Save'}
        </button>
      </>
    }>
      <div className="flex flex-col gap-4">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input type="checkbox" checked={isEnabled} onChange={e => setIsEnabled(e.target.checked)} className="w-4 h-4 cursor-pointer" />
          <span className="text-[13px] text-graphite">Loyalty program enabled</span>
        </label>
        <div>
          <label className="text-xs font-medium text-graphite mb-[5px] block">Points expire after (months)</label>
          <input type="number" min={1} step={1} aria-label="Points expire after (months)" placeholder="Leave blank for never" value={expiry} onChange={e => setExpiry(e.target.value)}
            className={INPUT_CLS} />
        </div>
      </div>
    </Modal>
  );
}

function AwardPointsModal({ storeId, member, onClose }: { storeId: string; member: LoyaltyMember; onClose: () => void }) {
  const [points, setPoints] = useState('');
  const [type, setType] = useState<'referral' | 'birthday' | 'adjustment'>('birthday');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<LoyaltyTransaction[]>([]);

  useEffect(() => {
    apiGetMemberTransactions(storeId, member._id).then(res => setHistory(res.data.transactions ?? [])).catch(() => {});
  }, [storeId, member._id]);

  async function submit() {
    if (!points || !description) return;
    setSaving(true);
    try {
      await apiAwardPoints(storeId, member._id, { points: Number(points), type, description });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Award Points — ${member.user?.name ?? 'Member'}`} onClose={onClose} width={480} mobileSheet footer={
      <>
        <button onClick={onClose} className="px-4 py-2 bg-white border border-bone rounded-lg text-xs font-medium text-graphite cursor-pointer transition-colors duration-150 hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50">Cancel</button>
        <button onClick={submit} disabled={saving} className="px-4 py-2 bg-brand-orange border-none rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors duration-150 hover:bg-brand-deep-orange disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-orange/50">
          {saving ? 'Awarding…' : 'Award'}
        </button>
      </>
    }>
      <div className="flex flex-col gap-3.5 mb-4">
        <div>
          <label className="text-xs font-medium text-graphite mb-[5px] block">Points (negative to deduct)</label>
          <input type="number" value={points} onChange={e => setPoints(e.target.value)}
            className={INPUT_CLS} />
        </div>
        <div>
          <label className="text-xs font-medium text-graphite mb-[5px] block">Reason</label>
          <Select value={type} onChange={e => setType(e.target.value as 'referral' | 'birthday' | 'adjustment')}>
            <option value="birthday">Birthday bonus</option>
            <option value="referral">Referral bonus</option>
            <option value="adjustment">Manual adjustment</option>
          </Select>
        </div>
        <div>
          <label className="text-xs font-medium text-graphite mb-[5px] block">Description</label>
          <input value={description} onChange={e => setDescription(e.target.value)}
            className={INPUT_CLS} />
        </div>
      </div>

      <p className="text-[11px] font-semibold text-slate uppercase tracking-[0.07em] mb-2">Recent History</p>
      <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto">
        {history.length === 0 ? (
          <p className="text-xs text-slate italic">No transactions yet.</p>
        ) : history.map(tx => (
          <div key={tx._id} className="flex justify-between items-center bg-cream rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-bone">
            <div>
              <p className="text-[11px] font-semibold text-carbon">{tx.description ?? tx.type}</p>
              <p className="text-[11px] text-slate">{new Date(tx.createdAt).toLocaleDateString(undefined, inStoreZone(tx.createdAt))}</p>
            </div>
            <span className="text-xs font-bold" style={{ color: tx.points > 0 ? '#2D8A4E' : '#C13030' }}>
              {tx.points > 0 ? '+' : ''}{tx.points}
            </span>
          </div>
        ))}
      </div>
    </Modal>
  );
}
