import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import type { PublicStoreData } from '@/api/services/store';
import { apiVerifyStorePassword } from '@/api/services/store';
import { ts } from '@/utils/tStatic';
import { setStorefrontToken } from '@/utils/currentStorefront';
import { gravityTheme as t, applyMerchantThemeOverrides } from '../theme.config';
import '../gravity.css';

export function GravityStorefrontGate({ store, onUnlocked }: { store: PublicStoreData; onUnlocked: () => void }) {
  applyMerchantThemeOverrides(store.gateTheme?.theme as Parameters<typeof applyMerchantThemeOverrides>[0]);
  const comingSoon = store.privacyMode === 'coming_soon';
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiVerifyStorePassword(store.storeId, password);
      if (res.data?.valid) {
        setStorefrontToken(store.storeId, res.data.token);
        onUnlocked();
      } else {
        setError(ts('pg.incorrect_password', 'Incorrect password.'));
      }
    } catch {
      setError(ts('pg.something_went_wrong_try_again', 'Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center px-6 py-16 bg-[#F5F5F5] text-gray-900" style={{ fontFamily: t.fonts.body }}>
      <div className="w-full max-w-[460px] rounded-none bg-white p-8 md:p-12 text-center border border-[#E6E6E6]">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-none bg-[#F5F5F5] text-[#252525]">
          <Lock size={24} />
        </div>
        <h1 className="m-0 text-2xl font-normal tracking-tight text-[#252525]">
          {comingSoon ? ts('pg.opening_soon', 'Opening soon') : ts('pg.store_password_protected', 'This store is password protected')}
        </h1>
        <p className="mt-2 text-sm text-gray-500 leading-relaxed">
          {store.passwordMessage ? store.passwordMessage : comingSoon ? ts('pg.we_are_getting_ready_check_back_soon', 'We are getting ready. Please check back soon.') : ts('pg.enter_the_password_to_visit', 'Enter the password to visit the store.')}
        </p>

        {!comingSoon && (
          <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={ts('auth.password', 'Password')} aria-label={ts('auth.password', 'Password')}
              className="h-12 w-full rounded-none border border-transparent bg-[#F5F5F5] px-5 text-sm text-black focus:border-[#252525] focus:outline-none"
            />
            {error && <p className="text-xs text-red-500 m-0">{error}</p>}
            <button
              type="submit"
              disabled={busy || !password}
              className="mt-2 flex h-12 w-full items-center justify-center rounded-none text-sm font-medium transition hover:brightness-90 disabled:opacity-50"
              style={{ background: t.colors.accent, color: t.colors.accentInk }}
            >
              {busy ? ts('pg.checking', 'Checking…') : ts('pg.enter_store', 'Enter store')}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
