import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gift, X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { TokenStorage } from '@/api/services/auth';
import { apiGetPublicLoyalty, type PublicLoyalty } from '@/api/services/loyalty';
import { readableOn } from '../readableColor';

/** Floating "Rewards" button on every storefront page. The seller switches it on in Loyalty → Earning rules. */
export function RewardsButton({ storeId, color, radius }: { storeId: string; color: string; radius?: number | string }) {
  const [program, setProgram] = useState<PublicLoyalty | null>(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    let alive = true;
    apiGetPublicLoyalty(storeId).then(r => { if (alive) setProgram(r.data); }).catch(() => {});
    return () => { alive = false; };
  }, [storeId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Never over the checkout, and not on the rewards page itself.
  if (!program?.show || /(^|\/)(checkout|loyalty)(\/|$)/.test(pathname)) return null;
  const earn = program.earn;
  const side = program.position === 'right' ? { right: 16 } : { left: 16 };
  const text = readableOn('#ffffff', [color]);
  const plus = (n: number) => ts('pg.plus_points', '+{{points}} points', { points: n.toLocaleString() });
  const rows = earn ? [
    earn.perCurrency > 0 && [ts('pg.earn_shop', 'Place an order'), ts('pg.points_per_unit', '{{points}} points for every 1 spent', { points: earn.perCurrency })],
    earn.signup > 0 && [ts('pg.earn_signup', 'Create an account'), plus(earn.signup)],
    earn.review > 0 && [ts('pg.earn_review', 'Review a product you bought'), plus(earn.review)],
    earn.birthday > 0 && [ts('pg.earn_birthday', 'Celebrate your birthday'), plus(earn.birthday)],
    earn.referral > 0 && [ts('pg.refer_a_friend', 'Refer a friend'), plus(earn.referral)],
  ].filter(Boolean) as [string, string][] : [];

  return (
    <div className="fixed z-[60] flex flex-col gap-2 bottom-[84px] md:bottom-4" style={{ ...side, alignItems: program.position === 'right' ? 'flex-end' : 'flex-start' }} data-rewards-button>
      {open && (
        <div role="dialog" aria-label={ts('pg.rewards', 'Rewards')} className="w-[min(320px,calc(100vw-32px))] rounded-xl border border-black/10 bg-white p-4 text-[13px] text-[#222] shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <strong className="text-[15px]">{ts('pg.rewards', 'Rewards')}</strong>
            <button type="button" aria-label={ts('pg.close', 'Close')} onClick={() => setOpen(false)} className="cursor-pointer border-none bg-transparent p-1"><X size={16} aria-hidden /></button>
          </div>
          <ul className="m-0 mb-3 flex list-none flex-col gap-1.5 p-0">
            {rows.map(([label, value]) => <li key={label} className="flex justify-between gap-3"><span>{label}</span><span className="text-right font-semibold">{value}</span></li>)}
          </ul>
          <Link to={TokenStorage.isLoggedIn() ? '/loyalty' : '/login'} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-center font-semibold no-underline" style={{ background: color, color: text }}>
            {TokenStorage.isLoggedIn() ? ts('pg.view_my_rewards', 'View my rewards') : ts('pg.sign_in_to_earn', 'Sign in to start earning')}
          </Link>
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex h-11 cursor-pointer items-center gap-2 border-none px-4 text-[14px] font-semibold shadow-lg" style={{ background: color, color: text, borderRadius: radius ?? 999 }}>
        <Gift size={18} aria-hidden />{ts('pg.rewards', 'Rewards')}
      </button>
    </div>
  );
}
