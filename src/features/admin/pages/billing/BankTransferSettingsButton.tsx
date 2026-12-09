import { useState } from 'react';
import { QrCode } from 'lucide-react';
import { Button, FileDropSelect, Input, Modal, SkeletonBox, Toggle } from '@/components/comman/ui';
import { adminPlanBankTransferApi, type BankTransferSettings } from '@/api/services/planBankTransfer';
import { formatPKR } from '@/api/services/salesOps';

type Form = { enabled: boolean; accountTitle: string; bankName: string; iban: string; accountNumber: string; provisionalDays: string; prices: Record<string, string> };

function toForm(s: BankTransferSettings): Form {
  return {
    enabled: !!s.enabled, accountTitle: s.accountTitle ?? '', bankName: s.bankName ?? '', iban: s.iban ?? '', accountNumber: s.accountNumber ?? '',
    provisionalDays: String(s.provisionalDays ?? 3),
    prices: Object.fromEntries(s.plans.map(p => [p.platformPlanId, s.pricesPKR?.[p.platformPlanId] != null ? String(s.pricesPKR[p.platformPlanId]) : ''])),
  };
}

/**
 * Super Admin → Billing → Bank transfers → Settings: whether Pakistan stores may pay their plan by bank transfer, the
 * account and QR they pay into, the fixed PKR price of each plan, and how many days a checked receipt opens the plan.
 */
export function BankTransferSettingsButton({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<BankTransferSettings | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrSaving, setQrSaving] = useState(false);
  const [error, setError] = useState('');

  async function openDialog() {
    setOpen(true); setError(''); setLoading(true); setQrFile(null);
    try {
      const s = await adminPlanBankTransferApi.settings();
      setSettings(s); setForm(toForm(s));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the bank transfer settings.');
    } finally {
      setLoading(false);
    }
  }

  async function uploadQr() {
    if (!qrFile) return;
    setQrSaving(true); setError('');
    try {
      const s = await adminPlanBankTransferApi.uploadQr(qrFile);
      setSettings(s); setQrFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload the QR.');
    } finally {
      setQrSaving(false);
    }
  }

  async function save() {
    if (!form) return;
    setSaving(true); setError('');
    try {
      // A QR chosen but not yet uploaded goes up with Save, so it is never silently dropped.
      if (qrFile) { await adminPlanBankTransferApi.uploadQr(qrFile); setQrFile(null); }
      const pricesPKR: Record<string, number> = {};
      for (const [id, v] of Object.entries(form.prices)) if (v.trim()) pricesPKR[id] = Number(v);
      await adminPlanBankTransferApi.saveSettings({
        enabled: form.enabled, accountTitle: form.accountTitle.trim(), bankName: form.bankName.trim(), iban: form.iban.trim(),
        accountNumber: form.accountNumber.trim(), provisionalDays: Number(form.provisionalDays), pricesPKR,
      });
      setOpen(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => (f ? { ...f, [k]: v } : f));
  const inUse = settings?.accountFrom === 'company' ? settings.accountInUse : null;

  return (
    <>
      <Button size="sm" variant="secondary" onClick={openDialog}><QrCode size={13} /> Bank details &amp; prices</Button>
      {open && (
        <Modal
          mobileSheet
          title="Bank transfer for plans"
          width={560}
          onClose={() => setOpen(false)}
          footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={save} loading={saving || qrSaving} disabled={loading || !form}>Save</Button></>}
        >
          {loading || !form || !settings ? (
            (error ? null : <div className="flex flex-col gap-3" aria-busy="true"><SkeletonBox height="36px" className="w-full" /><SkeletonBox height="120px" className="w-full" /><SkeletonBox height="80px" className="w-full" /></div>)
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-semibold text-charcoal">Offer bank transfer to Pakistan stores</p>
                  <p className="text-[12px] text-slate">Shown under Settings → Plan &amp; billing for stores in Pakistan.</p>
                </div>
                <Toggle checked={form.enabled} onChange={v => set('enabled', v)} ariaLabel="Offer bank transfer to Pakistan stores" />
              </div>

              <div className="flex flex-col gap-3">
                <p className="text-[13px] font-semibold text-charcoal">Account sellers pay into</p>
                {inUse && (
                  <p className="text-[12px] text-slate rounded-lg bg-cream border border-bone px-3 py-2">
                    These fields are blank, so the company account from Finance → Revenue → Payment details is used: {inUse.accountTitle}{inUse.bankName ? `, ${inUse.bankName}` : ''}{inUse.iban ? `, ${inUse.iban}` : inUse.accountNumber ? `, ${inUse.accountNumber}` : ''}.
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input label="Account title" value={form.accountTitle} onChange={e => set('accountTitle', e.target.value)} placeholder={inUse?.accountTitle ?? 'Name on the account'} />
                  <Input label="Bank" value={form.bankName} onChange={e => set('bankName', e.target.value)} placeholder={inUse?.bankName || 'e.g. Faysal Bank'} />
                  <Input label="IBAN" value={form.iban} onChange={e => set('iban', e.target.value)} placeholder={inUse?.iban || 'PK00XXXX0000000000000000'} />
                  <Input label="Account number" value={form.accountNumber} onChange={e => set('accountNumber', e.target.value)} placeholder={inUse?.accountNumber || ''} />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <p className="text-[13px] font-semibold text-charcoal">QR code</p>
                <div className="flex flex-wrap items-start gap-4">
                  {settings.qrImageUrl
                    ? <img src={settings.qrImageUrl} alt="Current payment QR code" className="w-28 h-28 object-contain rounded-lg border border-bone bg-white p-1" />
                    : <p className="text-[12px] text-slate w-28">No QR yet. Sellers see the account details only.</p>}
                  <div className="flex-1 min-w-[220px] flex flex-col gap-2">
                    <FileDropSelect value={qrFile} onChange={setQrFile} label={settings.qrImageUrl ? 'Choose a new QR image' : 'Choose the QR image (PNG or JPG)'} />
                    {qrFile && <div><Button size="sm" variant="outline" loading={qrSaving} onClick={uploadQr}>Upload QR</Button></div>}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <p className="text-[13px] font-semibold text-charcoal">Monthly price in PKR</p>
                <p className="text-[12px] text-slate -mt-1">Leave a plan blank to keep it off bank transfer.</p>
                {settings.plans.map(p => (
                  <div key={p.platformPlanId} className="flex items-center gap-3">
                    <label htmlFor={`btp-${p.platformPlanId}`} className="flex-1 text-[12.5px] text-charcoal">
                      {p.name} <span className="text-slate">(${p.monthlyPriceUSD}/mo by card{form.prices[p.platformPlanId] ? `; ${formatPKR(Number(form.prices[p.platformPlanId]) || 0)} here` : ''})</span>
                    </label>
                    {p.intro && p.monthlyPKR != null && form.prices[p.platformPlanId] === String(p.monthlyPKR) && (
                      <span className="text-[12px] text-slate">Intro: {formatPKR(p.intro.amountPKR)} for the first {p.intro.months === 1 ? 'month' : `${p.intro.months} months`}</span>
                    )}
                    <div className="w-[140px]">
                      <Input id={`btp-${p.platformPlanId}`} type="number" min={1} step={1} inputMode="numeric" leftAddon="Rs" value={form.prices[p.platformPlanId] ?? ''}
                        onChange={e => set('prices', { ...form.prices, [p.platformPlanId]: e.target.value })} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="w-[220px]">
                <Input label="Days a checked receipt opens the plan" type="number" min={1} max={14} value={form.provisionalDays} onChange={e => set('provisionalDays', e.target.value)} />
              </div>
            </div>
          )}
          {error && <p role="alert" className="text-[12px] text-error mt-3">{error}</p>}
        </Modal>
      )}
    </>
  );
}
