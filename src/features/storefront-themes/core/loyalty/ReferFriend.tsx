import { useState } from 'react';
import { ts } from '@/utils/tStatic';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { errorMessage } from '@/api/errorMessage';
import { apiGetMyReferralCode, type LoyaltyBalance } from '@/api/services/loyalty';

/** The customer's share link and what each side gets. Colours come from the surrounding theme. */
export function ReferFriend({ storeId, referral }: { storeId: string; referral: NonNullable<LoyaltyBalance['referral']> }) {
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const { store } = useStorefront();
  const [error, setError] = useState('');
  const shown = code ?? referral.code;
  const link = shown ? `${window.location.origin}/?ref=${shown}` : '';
  const field = { border: '1px solid currentColor', color: 'inherit' } as const;

  const create = async () => {
    setBusy(true); setError('');
    try { setCode((await apiGetMyReferralCode(storeId)).data.code); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setError(ts('pg.copy_failed', 'Copy the link by hand.')); }
  };
  const friendGets = referral.friendDiscount > 0
    ? referral.friendDiscountType === 'percentage_discount'
      ? ts('pg.friend_gets_percent', 'Your friend gets {{value}}% off their first order.', { value: referral.friendDiscount })
      : ts('pg.friend_gets_amount', 'Your friend gets {{value}} off their first order.', { value: new Intl.NumberFormat(undefined, { style: 'currency', currency: store.baseCurrency || 'USD' }).format(referral.friendDiscount) })
    : '';

  return (
    <div className="mt-6" data-refer-friend>
      <h2 className="m-0 mb-2 text-lg font-semibold">{ts('pg.refer_a_friend', 'Refer a friend')}</h2>
      <p className="m-0 mb-3 text-[14px]">
        {friendGets}{friendGets && ' '}
        {referral.points > 0 && ts('pg.you_get_points', 'You get {{points}} points after their first order is completed.', { points: referral.points.toLocaleString() })}
      </p>
      {link ? (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <input readOnly aria-label={ts('pg.your_referral_link', 'Your referral link')} value={link} onFocus={e => e.target.select()} className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5" style={field} />
          <button type="button" className="cursor-pointer rounded-lg bg-transparent px-3 py-1.5 font-medium" style={field} onClick={() => void copy()}>{copied ? ts('pg.copied', 'Copied') : ts('pg.copy_link', 'Copy link')}</button>
        </div>
      ) : (
        <button type="button" className="cursor-pointer rounded-lg bg-transparent px-3 py-1.5 text-[13px] font-medium disabled:opacity-60" style={field} disabled={busy} onClick={() => void create()}>
          {ts('pg.get_my_link', 'Get my link')}
        </button>
      )}
      {referral.friendsJoined > 0 && <p className="m-0 mt-2 text-[13px] opacity-70">{ts('pg.friends_joined', 'Friends who joined: {{total}}', { total: referral.friendsJoined })}</p>}
      {error && <p role="alert" className="m-0 mt-2 text-[13px]">{error}</p>}
    </div>
  );
}
