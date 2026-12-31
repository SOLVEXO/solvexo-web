import { useState } from 'react';
import { useUrlTab } from '@/hooks/useUrlTab';
import { Button, Card, Input, TabBar, Textarea, Toggle } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { posWeb, type PosSettingsData } from '@/api/services/posWeb';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText } from './posFormat';
import { PosPermissions } from './PosPermissions';
import { PosReceiptDesign } from './PosReceiptDesign';
import { PosSecurity } from './PosSecurity';
import { PosScale } from './PosScale';
import { PosLabels } from './PosLabels';
import { PosApiKeys } from './PosApiKeys';
import { PosKyb } from './PosKyb';
import { useOwnerPosFeatures } from './posCaps';

type Section = 'general' | 'design' | 'security' | 'scale' | 'labels' | 'api' | 'kyb' | 'rules';

/** The POS settings a seller sets once: the business name and address printed on receipts, tax, receipt text and the returns rules. */
export function PosSettings({ storeId }: { storeId: string }) {
  const [chosen, setSection] = useUrlTab<Section>('general', { param: 'view', allowed: ['general', 'design', 'security', 'scale', 'labels', 'api', 'kyb', 'rules'] });
  const { owner, has } = useOwnerPosFeatures();
  const tabs: { id: Section; label: string }[] = [
    { id: 'general', label: 'Receipt & selling' },
    ...(owner ? [{ id: 'design' as const, label: 'Receipt design' }, { id: 'security' as const, label: 'Security & alerts' }] : []),
    ...(has('scale') ? [{ id: 'scale' as const, label: 'Weighing scale' }] : []),
    ...(has('labelTemplates') ? [{ id: 'labels' as const, label: 'Labels' }] : []),
    ...(has('apiKeys') ? [{ id: 'api' as const, label: 'API keys & push' }] : []),
    { id: 'kyb', label: 'Payment verification' },
    { id: 'rules', label: 'Who may do what' },
  ];
  const section = tabs.some((t) => t.id === chosen) ? chosen : 'general';
  return (
    <div className="flex flex-col gap-4">
      <TabBar dense tabs={tabs} active={section} onChange={(id) => setSection(id as Section)} />
      {section === 'general' && <General storeId={storeId} />}
      {section === 'design' && <PosReceiptDesign storeId={storeId} logo={has('receiptLogo')} />}
      {section === 'security' && <PosSecurity storeId={storeId} connectors={has('connectors')} />}
      {section === 'scale' && <PosScale storeId={storeId} />}
      {section === 'labels' && <PosLabels storeId={storeId} />}
      {section === 'api' && <PosApiKeys storeId={storeId} />}
      {section === 'kyb' && <PosKyb storeId={storeId} />}
      {section === 'rules' && <PosPermissions storeId={storeId} />}
    </div>
  );
}

function General({ storeId }: { storeId: string }) {
  const { data, error, loading, reload } = useApi(() => posWeb.settings(storeId), `settings:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (loading || !data) return <Card padding="md"><p className="m-0 text-[13px] text-slate">Loading...</p></Card>;
  // The form starts from the loaded settings; saving reloads them (a new key resets the form).
  return <Form key={JSON.stringify(data)} storeId={storeId} initial={data} onSaved={reload} />;
}

function Form({ storeId, initial, onSaved }: { storeId: string; initial: PosSettingsData; onSaved: () => void }) {
  const toast = useToast();
  const [businessName, setBusinessName] = useState(initial.businessName ?? '');
  const [businessAddress, setBusinessAddress] = useState(initial.businessAddress ?? '');
  const [businessTaxId, setBusinessTaxId] = useState(initial.businessTaxId ?? '');
  const [taxPct, setTaxPct] = useState(String(Number(((initial.taxRate ?? 0) * 100).toFixed(2))));
  const [receiptHeader, setReceiptHeader] = useState(initial.receiptHeader ?? '');
  const [receiptFooter, setReceiptFooter] = useState(initial.receiptFooter ?? '');
  const [autoLock, setAutoLock] = useState(String(initial.autoLockMinutes ?? 5));
  const [cashierReturns, setCashierReturns] = useState(initial.cashierReturnsEnabled !== false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const tax = Number(taxPct); const lock = Number(autoLock);
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) { setError('Tax must be between 0 and 100 percent.'); return; }
    if (!Number.isInteger(lock) || lock < 1 || lock > 240) { setError('Auto-lock must be a whole number of minutes between 1 and 240.'); return; }
    setSaving(true); setError('');
    try {
      await posWeb.updateSettings(storeId, { businessName, businessAddress, businessTaxId: businessTaxId || undefined, taxRate: tax / 100, receiptHeader, receiptFooter, autoLockMinutes: lock, cashierReturnsEnabled: cashierReturns });
      toast.success('POS settings saved'); onSaved();
    } catch (e) { setError(errText(e)); } finally { setSaving(false); }
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,420px),1fr))] gap-4">
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Receipt</h3>
        <div className="flex flex-col gap-3">
          <Input label="Business name" value={businessName} maxLength={120} onChange={(e) => setBusinessName(e.target.value)} />
          <Textarea label="Address" rows={2} value={businessAddress} maxLength={300} onChange={(e) => setBusinessAddress(e.target.value)} />
          <Input label="Tax number (NTN / VAT)" value={businessTaxId} maxLength={40} onChange={(e) => setBusinessTaxId(e.target.value)} />
          <Textarea label="Top of the receipt" rows={2} value={receiptHeader} maxLength={200} onChange={(e) => setReceiptHeader(e.target.value)} />
          <Textarea label="Bottom of the receipt" rows={2} value={receiptFooter} maxLength={200} onChange={(e) => setReceiptFooter(e.target.value)} />
        </div>
      </Card>
      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Selling rules</h3>
        <div className="flex flex-col gap-3">
          <Input label={`Sales tax (%) in ${initial.currency}`} inputMode="decimal" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} />
          <p className="m-0 -mt-1 text-[12px] text-slate">Applied by the server to every POS sale after discounts. Changing it affects new sales only.</p>
          <Input label="Lock the till after (minutes idle)" inputMode="numeric" value={autoLock} onChange={(e) => setAutoLock(e.target.value.replace(/\D/g, ''))} />
          <div className="flex items-start justify-between gap-3">
            <div><p className="m-0 text-[13px] font-medium text-carbon">Cashiers may take returns</p><p className="m-0 text-[12px] text-slate">Off means every return needs a manager.</p></div>
            <Toggle checked={cashierReturns} onChange={setCashierReturns} ariaLabel="Cashiers may take returns" />
          </div>
        </div>
      </Card>
      <div className="col-span-full flex flex-col gap-2">
        {error && <p role="alert" className="m-0 text-[13px] text-error">{error}</p>}
        <div><Button size="sm" onClick={() => void save()} disabled={saving}>{saving ? 'Saving...' : 'Save settings'}</Button></div>
      </div>
    </div>
  );
}
