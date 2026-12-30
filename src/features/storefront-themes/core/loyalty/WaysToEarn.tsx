import { useState } from 'react';
import { Cake, ShoppingBag, Star, UserPlus } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { errorMessage } from '@/api/errorMessage';
import { ReferFriend } from './ReferFriend';
import { SocialFollow } from './SocialFollow';
import { apiSetMyBirthday, type LoyaltyBalance } from '@/api/services/loyalty';

/** How this store gives points, and where the customer saves their birthday. Colours come from the surrounding theme. */
export function WaysToEarn({ storeId, balance }: { storeId: string; balance: LoyaltyBalance | null }) {
  const [saved, setSaved] = useState<string | null>(null);
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const earn = balance?.earn;
  if (!earn || balance?.programEnabled === false) return null;
  const birthday = saved ?? balance?.birthday ?? null;
  const points = (n: number) => ts('pg.plus_points', '+{{points}} points', { points: n.toLocaleString() });
  const rows = [
    earn.perCurrency > 0 && { icon: ShoppingBag, label: ts('pg.earn_shop', 'Place an order'), value: ts('pg.points_per_unit', '{{points}} points for every 1 spent', { points: earn.perCurrency }) },
    earn.signup > 0 && { icon: UserPlus, label: ts('pg.earn_signup', 'Create an account'), value: points(earn.signup) },
    earn.review > 0 && { icon: Star, label: ts('pg.earn_review', 'Review a product you bought'), value: points(earn.review) },
    earn.birthday > 0 && { icon: Cake, label: ts('pg.earn_birthday', 'Celebrate your birthday'), value: points(earn.birthday) },
  ].filter(Boolean) as { icon: typeof Cake; label: string; value: string }[];
  const tiers = balance?.tiers ?? [];
  if (!rows.length && !tiers.length && !balance?.referral && !balance?.social) return null;

  const birthdayText = birthday
    ? new Date(2000, Number(birthday.slice(0, 2)) - 1, Number(birthday.slice(3))).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
    : '';
  const save = async () => {
    setBusy(true); setError('');
    try {
      const res = await apiSetMyBirthday(storeId, Number(month), Number(day));
      setSaved(res.data.birthday);
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  const field = { border: '1px solid currentColor', color: 'inherit' } as const;

  return (
    <section aria-label={ts('pg.ways_to_earn', 'Ways to earn')} data-ways-to-earn>
      <h2 className="m-0 mb-3 text-lg font-semibold">{ts('pg.ways_to_earn', 'Ways to earn')}</h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {rows.map(r => (
          <li key={r.label} className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <span className="flex items-center gap-2"><r.icon size={16} aria-hidden />{r.label}</span>
            <span className="font-semibold">{r.value}</span>
          </li>
        ))}
      </ul>
      {balance?.social && <SocialFollow storeId={storeId} social={balance.social} />}
      {balance?.referral && <ReferFriend storeId={storeId} referral={balance.referral} />}
      {tiers.length > 0 && (
        <div className="mt-6">
          <h2 className="m-0 mb-3 text-lg font-semibold">{ts('pg.vip_levels', 'VIP levels')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {tiers.map(tier => {
              const current = tier.name === balance?.currentTier;
              const perks = [
                (tier.pointsMultiplier ?? 1) > 1 && ts('pg.tier_multiplier', '{{times}}x points on orders', { times: tier.pointsMultiplier }),
                (tier.entryBonusPoints ?? 0) > 0 && ts('pg.tier_bonus', '{{points}} bonus points when you reach it', { points: tier.entryBonusPoints?.toLocaleString() }),
                ...tier.benefits,
              ].filter(Boolean) as string[];
              return (
                <li key={tier.name} className="rounded-lg p-3 text-[14px]" style={{ border: `${current ? 2 : 1}px solid currentColor` }} aria-current={current ? 'true' : undefined}>
                  <div className="flex flex-wrap justify-between gap-2 font-semibold">
                    <span>{tier.name}{current && <> · {ts('pg.your_level', 'Your level')}</>}</span>
                    <span>{ts('pg.tier_from', 'From {{points}} points', { points: tier.minPoints.toLocaleString() })}</span>
                  </div>
                  {perks.length > 0 && <p className="m-0 mt-1 opacity-80">{perks.join(' · ')}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {earn.birthday > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
          {birthday && <span>{ts('pg.your_birthday_is', 'Your birthday: {{date}}', { date: birthdayText })}</span>}
          <select aria-label={ts('pg.birthday_month', 'Birthday month')} className="rounded-lg bg-transparent px-2 py-1.5" style={field} value={month} onChange={e => setMonth(e.target.value)}>
            <option value="">{ts('pg.month', 'Month')}</option>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2000, i, 1).toLocaleDateString(undefined, { month: 'long' })}</option>)}
          </select>
          <select aria-label={ts('pg.birthday_day', 'Birthday day')} className="rounded-lg bg-transparent px-2 py-1.5" style={field} value={day} onChange={e => setDay(e.target.value)}>
            <option value="">{ts('pg.day', 'Day')}</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <button type="button" className="cursor-pointer rounded-lg bg-transparent px-3 py-1.5 font-medium disabled:opacity-60" style={field} disabled={busy || !month || !day} onClick={() => void save()}>
            {birthday ? ts('pg.change_birthday', 'Change') : ts('pg.save_birthday', 'Save birthday')}
          </button>
          <p className="m-0 w-full opacity-70">{ts('pg.birthday_rule', 'Save it at least 30 days before your birthday to get the points this year.')}</p>
          {error && <p role="alert" className="m-0 w-full">{error}</p>}
        </div>
      )}
    </section>
  );
}
