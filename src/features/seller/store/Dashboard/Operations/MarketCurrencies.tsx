import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { apiUpdateStore, apiGetEnabledCurrencies, type SupportedCurrency } from '@/api/services/store';
import { SettingsCard, SettingsRow, SettingsGroupLabel } from '@/components/comman/settings';
import { Toggle } from '@/components/comman/ui';
import { Button } from '@/components/comman/ui/Button';

const listOf = (value: string[] | null | undefined) => (value && value.length > 0 ? [...value].sort() : null);

/** Which currencies buyers can pay in at checkout. Adding a market switches its currency on here. */
export function MarketCurrencies() {
  const { store, storeId, refetch, entitlements } = useStoreWorkspace();
  // Plan limit on checkout currencies, the store's own included (-1 = unlimited): the server enforces the same rule.
  const maxMarkets = typeof entitlements?.maxMarkets === 'number' ? entitlements.maxMarkets : -1;
  // null = no restriction, every platform currency is accepted.
  const [enabledCurrencies, setEnabledCurrencies] = useState<SupportedCurrency[] | null>(null);
  const [platformCurrencies, setPlatformCurrencies] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    apiGetEnabledCurrencies().then(res => setPlatformCurrencies(res.data.map(c => c.code))).catch(() => {});
  }, []);
  useEffect(() => {
    if (!store) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnabledCurrencies(store.enabledCurrencies && store.enabledCurrencies.length > 0 ? store.enabledCurrencies : null);
  }, [store]);

  if (!store) return null;
  const isDirty = JSON.stringify(listOf(enabledCurrencies)) !== JSON.stringify(listOf(store.enabledCurrencies));
  const save = async () => {
    setSaving(true); setMessage(null);
    try {
      await apiUpdateStore({ storeId, enabledCurrencies });
      refetch();
      setMessage({ ok: true, text: 'Currencies saved.' });
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Failed to save currencies.' });
    } finally { setSaving(false); }
  };

  return (
    <div className="flex flex-col gap-3">
        <SettingsCard
          title="Checkout currencies"
          icon={<Globe size={14} />}
          description="Which currencies buyers can pay in at checkout on your store."
        >
          {maxMarkets !== -1 && (
            <p className="mb-3 text-[11.5px] text-slate">
              Your plan allows up to <span className="font-semibold text-charcoal">{maxMarkets}</span> {maxMarkets === 1 ? 'currency' : 'currencies'}, your store currency included. Upgrade your plan for more.
            </p>
          )}

          <div className="border-y border-fog -mx-5 px-5">
            <SettingsRow
              label="Restrict to specific currencies"
              description={enabledCurrencies !== null
                ? 'On — buyers can only pay in the currencies switched on below.'
                : maxMarkets === -1
                  ? 'Off — buyers can pay in any currency this platform supports.'
                  : `Off — buyers can pay in your store currency plus the first ${Math.max(0, maxMarkets - 1)} other supported ${maxMarkets - 1 === 1 ? 'currency' : 'currencies'}.`}
            >
              <Toggle
                checked={enabledCurrencies !== null}
                ariaLabel="Restrict which currencies buyers can pay in"
                onChange={v => {
                  if (!v) { setEnabledCurrencies(null); return; }
                  // With a plan limit, seed only what fits — store currency first.
                  const base = store?.baseCurrency;
                  const ordered = base && platformCurrencies.includes(base)
                    ? [base, ...platformCurrencies.filter(c => c !== base)]
                    : [...platformCurrencies];
                  setEnabledCurrencies(maxMarkets === -1 ? ordered : ordered.slice(0, Math.max(1, maxMarkets)));
                }}
              />
            </SettingsRow>
          </div>

          {enabledCurrencies !== null && platformCurrencies.length > 0 && (
            <div className="mt-1">
              <SettingsGroupLabel className="mb-1">Accepted currencies · {enabledCurrencies.length}{maxMarkets !== -1 ? ` of ${maxMarkets}` : ''}</SettingsGroupLabel>
              <div className="divide-y divide-fog">
                {platformCurrencies.map(c => {
                  const isBase = c === store?.baseCurrency;
                  const checked = enabledCurrencies.includes(c);
                  const atLimit = maxMarkets !== -1 && enabledCurrencies.length >= maxMarkets;
                  return (
                    <SettingsRow
                      key={c}
                      label={c}
                      description={isBase ? 'Your store currency — always accepted.' : undefined}
                      className="py-2.5"
                    >
                      <Toggle
                        checked={checked}
                        disabled={isBase || (!checked && atLimit)}
                        ariaLabel={`Accept ${c} at checkout`}
                        onChange={v => {
                          if (isBase && !v) return; // can never disable your own store currency
                          setEnabledCurrencies(prev => (v ? [...(prev ?? []), c] : (prev ?? []).filter(x => x !== c)));
                        }}
                      />
                    </SettingsRow>
                  );
                })}
              </div>
            </div>
          )}
        </SettingsCard>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={save} loading={saving} disabled={!isDirty}>Save currencies</Button>
        {message && <p role={message.ok ? 'status' : 'alert'} className={`m-0 text-[12.5px] ${message.ok ? 'text-success' : 'text-error'}`}>{message.text}</p>}
      </div>
    </div>
  );
}
