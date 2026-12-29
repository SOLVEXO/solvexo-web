import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { useToast } from '@/contexts/ToastContext';
import { TokenStorage } from '@/api/services/auth';
import { apiClaimReferral } from '@/api/services/loyalty';

const KEEP_MS = 30 * 24 * 3600 * 1000;
const tried = new Set<string>();

/**
 * Remembers a friend's `?ref=` link and applies it once the visitor has a real account
 * (they may sign up on a later page or another day). Renders nothing.
 */
export function ReferralWatcher({ storeId }: { storeId: string }) {
  const { pathname, search } = useLocation();
  const toast = useToast();

  useEffect(() => {
    const key = `sx:ref:${storeId}`;
    const user = TokenStorage.isLoggedIn() ? TokenStorage.getUser<{ _id?: string; userId?: string; email?: string; isGuest?: boolean }>() : null;
    const member = user && !user.isGuest ? String(user._id ?? user.userId ?? user.email) : null;
    let stored: { code: string; at: number } | null = null;
    try {
      const code = new URLSearchParams(search).get('ref');
      if (code && /^[a-z0-9]{4,32}$/i.test(code)) {
        localStorage.setItem(key, JSON.stringify({ code, at: Date.now() }));
        if (!member) toast.info(ts('pg.referral_sign_up', 'A friend sent you here. Create an account to get your welcome reward.'));
      }
      stored = JSON.parse(localStorage.getItem(key) ?? 'null');
    } catch { return; }
    if (!stored || !member || Date.now() - stored.at > KEEP_MS || tried.has(`${key}:${member}`)) return;
    tried.add(`${key}:${member}`);
    apiClaimReferral(storeId, stored.code)
      .then(res => {
        localStorage.removeItem(key);
        if (res.data?.voucherCode) toast.success(ts('pg.referral_reward_ready', 'Your welcome reward is ready. You can use it at checkout.'));
      })
      // Refused (not a new customer, own link...): forget it, so it is not asked again.
      .catch((e: { status?: number }) => { if (e?.status === 400) localStorage.removeItem(key); });
    // `toast` is a new object on every render; this must run only when the page or the store changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId, pathname, search]);

  return null;
}
