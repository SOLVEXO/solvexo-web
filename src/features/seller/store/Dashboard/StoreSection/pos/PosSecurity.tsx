import { useState } from 'react';
import { Badge, Button, Card, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosAlerts, type PosConnectorFlags, type PosSecurity as Security, type PosStoreSettings, type PosStoreSettingsPatch } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { changedKeys, toMajor, toMinor } from './posSettingsDiff';
import { SwitchRow } from './PosSwitchRow';

type Flag = Exclude<keyof Security, 'autoLockMinutes'>;
const SECURITY: [Flag, string, string][] = [
  ['hideCostsFromManagers', 'Hide costs from managers', 'Managers no longer see cost prices or margins on the till.'],
  ['requirePinForReprint', 'Manager PIN to reprint a receipt', 'A cashier cannot print a copy alone.'],
  ['blockSalesAtZeroStock', 'Block sales when stock is 0', 'The till refuses an item that has no stock left.'],
  ['lockOnBackground', 'Lock when the app goes to the background', 'The PIN is asked again when the till app is reopened.'],
];
const ALERTS: [keyof PosAlerts, string][] = [
  ['lowStock', 'Low stock'], ['expiringLots', 'Items expiring soon'], ['largeRefund', 'Large refunds'], ['cashVariance', 'Cash drawer differences'],
  ['attendanceAnomalies', 'Attendance problems'], ['unsyncedSales', 'Sales not yet synced'], ['sealFailure', 'Audit log check failed'], ['priceDifferences', 'Price differences'],
];

const zones = (current: string): string[] => {
  const all = (Intl as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? ['Asia/Karachi', 'Asia/Dubai', 'Europe/London', 'America/New_York', 'UTC'];
  return all.includes(current) ? all : [current, ...all];
};

/** Owner only: till security, alerts, the price-difference threshold, the store time zone and provider switches. */
export function PosSecurity({ storeId, connectors }: { storeId: string; connectors: boolean }) {
  const { data, error, loading, reload } = useApi(() => posStore.settings(storeId), `pos-store-settings:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  return <Form key={JSON.stringify(data)} storeId={storeId} saved={data} showConnectors={connectors} onSaved={reload} />;
}

function Form({ storeId, saved, showConnectors, onSaved }: { storeId: string; saved: PosStoreSettings; showConnectors: boolean; onSaved: () => void }) {
  const toast = useToast();
  const exp = saved.priceDifference.currencyExponent;
  const [security, setSecurity] = useState<Security>(saved.security);
  const [alerts, setAlerts] = useState<PosAlerts>(saved.alerts);
  const [flags, setFlags] = useState<PosConnectorFlags>(saved.connectors);
  const [percent, setPercent] = useState(String(saved.priceDifference.percent));
  const [fixed, setFixed] = useState(toMajor(saved.priceDifference.fixedMinor, exp));
  const [timeZone, setTimeZone] = useState(saved.timeZone);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');

  function build(): { patch: PosStoreSettingsPatch; zone: string | null } | null {
    const pct = Number(percent);
    const fixedMinor = toMinor(fixed, exp);
    if (percent.trim() === '' || !Number.isFinite(pct) || pct < 0 || pct > 100) { setError('The price difference percent must be 0 to 100.'); return null; }
    if (fixedMinor === null) { setError('The price difference amount must be 0 or more.'); return null; }
    const sec = changedKeys<Security>(saved.security, security);
    const al = changedKeys<PosAlerts>(saved.alerts, alerts);
    const con = changedKeys<PosConnectorFlags>(saved.connectors, flags);
    const pd = pct !== saved.priceDifference.percent || fixedMinor !== saved.priceDifference.fixedMinor;
    const patch: PosStoreSettingsPatch = {
      ...(sec ? { security: sec } : {}), ...(al ? { alerts: al } : {}), ...(con ? { connectors: con } : {}),
      ...(pd ? { priceDifference: { percent: pct, fixedMinor } } : {}),
    };
    const zone = timeZone !== saved.timeZone ? timeZone : null;
    if (!Object.keys(patch).length && !zone) { setError('Nothing to save.'); return null; }
    return { patch, zone };
  }

  async function save() {
    const change = build();
    if (!change) return;
    if (Object.keys(change.patch).length) await posStore.updateSettings(storeId, change.patch);
    if (change.zone) await posStore.setTimeZone(storeId, change.zone);
    toast.success('Settings saved'); onSaved();
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-4">
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Security and selling</h3>
        <div className="flex flex-col gap-3">
          {SECURITY.map(([key, label, hint]) => <SwitchRow key={key} label={label} hint={hint} checked={security[key]} onChange={(v) => setSecurity((s) => ({ ...s, [key]: v }))} />)}
        </div>
      </Card>
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Price differences and time</h3>
        <div className="flex flex-col gap-3">
          <Input label="Alert when the sold price differs by (% of the sale)" inputMode="decimal" value={percent} onChange={(e) => setPercent(e.target.value)} />
          <Input label={`Or by at least (${saved.priceDifference.currency})`} inputMode="decimal" value={fixed} onChange={(e) => setFixed(e.target.value)} />
          <p className="m-0 -mt-1 text-[12px] text-slate">The larger of the two is the limit.</p>
          <Select label="Store time zone" value={timeZone} onChange={(e) => setTimeZone(e.target.value)}>
            {zones(saved.timeZone).map((z) => <option key={z} value={z}>{z}</option>)}
          </Select>
          <p className="m-0 -mt-1 text-[12px] text-slate">Also used by the store's reports: one store, one clock.</p>
        </div>
      </Card>
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Alerts for managers</h3>
        <div className="flex flex-col gap-3">
          {ALERTS.map(([key, label]) => <SwitchRow key={key} label={label} checked={alerts[key]} onChange={(v) => setAlerts((a) => ({ ...a, [key]: v }))} />)}
        </div>
      </Card>
      {showConnectors && <Connectors storeId={storeId} flags={flags} onChange={setFlags} />}
      <div className="col-span-full flex flex-col gap-2">
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
        <div><Button size="sm" onClick={() => { setError(''); if (build()) setConfirm(true); }}>Save settings</Button></div>
      </div>
      {confirm && <Confirm title="Save these settings?" text="The change applies to every till of this store and is recorded in the audit log." confirmLabel="Save" danger={false} onClose={() => setConfirm(false)}
        onConfirm={save} />}
    </div>
  );
}

function Connectors({ storeId, flags, onChange }: { storeId: string; flags: PosConnectorFlags; onChange: (f: PosConnectorFlags) => void }) {
  const { data, error, reload } = useApi(() => posStore.connectors(storeId), `pos-connectors:${storeId}`);
  const badge = (ok: boolean | undefined) => <Badge color={ok ? 'green' : 'gray'}>{ok ? 'Configured' : 'Not configured'}</Badge>;
  const set = (key: keyof PosConnectorFlags) => (v: boolean) => onChange({ ...flags, [key]: v });
  return (
    <Card padding="md">
      <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Connections</h3>
      {error && <ErrorLine message={error} onRetry={reload} />}
      {data && (
        <ul className="m-0 mb-3 flex list-none flex-col gap-2 p-0 text-[13px] text-carbon">
          <li className="flex items-center justify-between">Card gateway {badge(data.cardGateway.configured)}</li>
          <li className="flex items-center justify-between">Raast {badge(!!data.raast?.enabled)}</li>
          <li className="flex items-center justify-between">Fiscal invoices {badge(data.fiscal.configured)}</li>
        </ul>
      )}
      <div className="flex flex-col gap-3">
        <SwitchRow label="E-mail receipts" checked={flags.emailReceipts} onChange={set('emailReceipts')} />
        <SwitchRow label="SMS receipts" checked={flags.smsReceipts} onChange={set('smsReceipts')} />
        <SwitchRow label="Separate card machine" hint="Cashiers record a payment taken on your own terminal." checked={flags.cardExternalTerminal} onChange={set('cardExternalTerminal')} />
        <SwitchRow label="Card payments in the app" checked={flags.cardGateway} onChange={set('cardGateway')} />
        <SwitchRow label="Fiscal invoices" checked={flags.fiscal} onChange={set('fiscal')} />
        <SwitchRow label="Turn Raast off" checked={flags.raastDisabled} onChange={set('raastDisabled')} />
      </div>
    </Card>
  );
}
