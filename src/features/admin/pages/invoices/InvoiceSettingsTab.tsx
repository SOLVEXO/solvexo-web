import { useEffect, useState } from 'react';
import { Button, ColorField, FileDropSelect, Input, Textarea, Toggle } from '@/components/comman/ui';
import { adminInvoicesApi, type InvoiceSettings } from '@/api/services/customInvoices';
import { Heading, LoadError } from './invoices.parts';
import { errMsg, SKELETON, useStableToast } from './invoices.utils';

type Form = Omit<InvoiceSettings, 'bankInUse' | 'cardConfigured' | 'logoUrl' | 'qrImageUrl' | 'daysUntilDue'> & { daysUntilDue: string };
const toForm = (s: InvoiceSettings): Form => ({
  prefix: s.prefix, accent: s.accent, supportEmail: s.supportEmail, supportPhone: s.supportPhone, website: s.website, daysUntilDue: String(s.daysUntilDue),
  defaultMemo: s.defaultMemo, defaultFooter: s.defaultFooter, accountTitle: s.accountTitle, bankName: s.bankName, iban: s.iban, accountNumber: s.accountNumber, reminders: s.reminders,
});

/** How invoices look (brand, number prefix, contact), the defaults for new ones, and the bank account for PKR transfers. */
export function InvoiceSettingsTab() {
  const toast = useStableToast();
  const [s, setS] = useState<InvoiceSettings | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [failed, setFailed] = useState(false);
  const [tick, setTick] = useState(0);
  const [logo, setLogo] = useState<File | null>(null);
  const [qr, setQr] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    adminInvoicesApi.settings().then(r => { if (live) { setS(r); setF(toForm(r)); setFailed(false); } }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [tick]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(x => (x ? { ...x, [k]: v } : x));
  const save = async () => {
    if (!f) return;
    setBusy(true);
    try {
      // Chosen images go up with Save, so they are never silently dropped.
      if (logo) { await adminInvoicesApi.uploadImage('logo', logo); setLogo(null); }
      if (qr) { await adminInvoicesApi.uploadImage('qr', qr); setQr(null); }
      const r = await adminInvoicesApi.saveSettings({ ...f, daysUntilDue: Number(f.daysUntilDue) || 0 });
      setS(r); setF(toForm(r));
      toast.success('Invoice settings saved.');
    } catch (e) { toast.error(errMsg(e, 'Could not save the settings.')); } finally { setBusy(false); }
  };

  if (failed) return <LoadError onRetry={() => setTick(t => t + 1)} />;
  if (!s || !f) return SKELETON;
  const inUse = s.bankInUse?.from === 'company' ? s.bankInUse : null;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {!s.cardConfigured && <p className="rounded-lg border border-warning/40 bg-warning-bg/50 px-3 py-2 text-[12.5px] text-charcoal">Card payments are off: Stripe is not set up on the server. Clients can still pay by bank transfer or you can mark invoices paid.</p>}

      <section className="flex flex-col gap-3">
        <Heading>Brand</Heading>
        <div className="flex flex-wrap items-start gap-4">
          {s.logoUrl ? <img src={s.logoUrl} alt="Invoice logo" className="h-14 max-w-[160px] object-contain rounded-lg border border-bone bg-white p-1.5" /> : <p className="text-[12px] text-slate w-40">The Solvexo logo is used.</p>}
          <div className="flex-1 min-w-[220px]"><FileDropSelect value={logo} onChange={setLogo} accept="image/png,image/jpeg" label={s.logoUrl ? 'Choose a new logo (PNG or JPG)' : 'Choose a logo (PNG or JPG)'} /></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ColorField label="Brand colour" value={f.accent} onValueChange={v => set('accent', v)} />
          <div><Input label="Invoice number prefix" maxLength={8} value={f.prefix} onChange={e => set('prefix', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /><p className="mt-1 text-[11.5px] text-slate">Numbers look like {f.prefix || 'CINV'}-202612-000001</p></div>
          <Input label="Billing email (replies and payment alerts)" type="email" value={f.supportEmail} onChange={e => set('supportEmail', e.target.value)} />
          <Input label="Phone (optional)" value={f.supportPhone} onChange={e => set('supportPhone', e.target.value)} />
          <Input label="Website" value={f.website} onChange={e => set('website', e.target.value)} placeholder="www.solvexo.store" />
        </div>
        <p className="text-[12px] text-slate">Solvexo’s legal name, address and NTN come from Finance → Platform tax.</p>
      </section>

      <section className="flex flex-col gap-3 border-t border-bone pt-4">
        <Heading>Defaults for new invoices</Heading>
        <div className="w-48"><Input label="Days until due" inputMode="numeric" value={f.daysUntilDue} onChange={e => set('daysUntilDue', e.target.value.replace(/\D/g, ''))} /></div>
        <Textarea label="Memo" rows={2} value={f.defaultMemo} onChange={e => set('defaultMemo', e.target.value)} />
        <Textarea label="Footer" rows={2} value={f.defaultFooter} onChange={e => set('defaultFooter', e.target.value)} placeholder="e.g. Thank you for your business." />
        <div className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-[12.5px] text-charcoal">Payment reminders</span>
            <span className="block text-[12px] text-slate">Emails 3 days before the due date, on it, and a week after, until the invoice is paid.</span>
          </span>
          <Toggle checked={f.reminders} onChange={v => set('reminders', v)} ariaLabel="Payment reminders" />
        </div>
      </section>

      <section className="flex flex-col gap-3 border-t border-bone pt-4">
        <Heading>Bank account for PKR invoices</Heading>
        {inUse && (
          <p className="text-[12px] text-slate rounded-lg bg-cream border border-bone px-3 py-2">
            These fields are blank, so the company account from Finance → Revenue → Payment details is used: {inUse.accountTitle}{inUse.bankName ? `, ${inUse.bankName}` : ''}{inUse.iban ? `, ${inUse.iban}` : inUse.accountNumber ? `, ${inUse.accountNumber}` : ''}.
          </p>
        )}
        {!s.bankInUse && <p className="text-[12px] text-slate">No bank account yet: add one to let clients pay PKR invoices by bank transfer.</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Account title" value={f.accountTitle} onChange={e => set('accountTitle', e.target.value)} placeholder={inUse?.accountTitle ?? 'Name on the account'} />
          <Input label="Bank" value={f.bankName} onChange={e => set('bankName', e.target.value)} placeholder={inUse?.bankName || 'e.g. Faysal Bank'} />
          <Input label="IBAN" value={f.iban} onChange={e => set('iban', e.target.value)} placeholder={inUse?.iban || 'PK00XXXX0000000000000000'} />
          <Input label="Account number" value={f.accountNumber} onChange={e => set('accountNumber', e.target.value)} placeholder={inUse?.accountNumber || ''} />
        </div>
        <div className="flex flex-wrap items-start gap-4">
          {s.bankInUse?.qrImageUrl
            ? <img src={s.bankInUse.qrImageUrl} alt="Current payment QR code" className="w-28 h-28 object-contain rounded-lg border border-bone bg-white p-1" />
            : <p className="text-[12px] text-slate w-28">No QR yet. Clients see the account details only.</p>}
          <div className="flex-1 min-w-[220px]"><FileDropSelect value={qr} onChange={setQr} accept="image/png,image/jpeg" label={s.qrImageUrl ? 'Choose a new QR image' : 'Choose the QR image (PNG or JPG)'} /></div>
        </div>
        {!s.qrImageUrl && s.bankInUse?.qrImageUrl && <p className="text-[12px] text-slate -mt-1">The QR from plan bank transfers is used until you add one here.</p>}
      </section>

      <div><Button loading={busy} onClick={save}>Save settings</Button></div>
    </div>
  );
}
