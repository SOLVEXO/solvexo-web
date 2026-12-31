import { useState } from 'react';
import { Badge, Button, Card, Input, Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { kybApi, type KybBusinessType, type KybDocumentType, type KybDraft, type OwnKyb } from '@/api/services/kyb';
import { Confirm, ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { errText, when } from './posFormat';
import { KYB_BUSINESS, KYB_DOCUMENT, KYB_STATUS } from './kybLabels';

/** Owner only: verification of the business, needed before the till may take digital payments. */
export function PosKyb({ storeId }: { storeId: string }) {
  const { data, error, reload } = useApi(() => kybApi.mine(storeId), `kyb:${storeId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (!data) return <p className="m-0 text-[13px] text-slate">Loading...</p>;
  return <KybForm key={storeId} storeId={storeId} initial={data} />;
}

function KybForm({ storeId, initial }: { storeId: string; initial: OwnKyb }) {
  const toast = useToast();
  const [kyb, setKyb] = useState(initial);
  const [form, setForm] = useState({
    businessType: initial.businessType ?? '', legalBusinessName: initial.legalBusinessName ?? '', businessAddress: initial.businessAddress ?? '', bankName: initial.bankName ?? '',
    name: initial.contact.name ?? '', email: initial.contact.email ?? '', phone: initial.contact.phone ?? '', cnic: '', ntn: '', iban: '', accountTitle: '',
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);
  const editable = kyb.status === 'draft' || kyb.status === 'rejected';
  const status = KYB_STATUS[kyb.status];

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  /** The private numbers are sent only when typed again; an empty box keeps what is saved. */
  function draft(): KybDraft {
    const secret = (['cnic', 'ntn', 'iban', 'accountTitle'] as const).filter((k) => form[k].trim()).map((k) => [k, form[k].trim()]);
    return {
      businessType: (form.businessType || null) as KybBusinessType | null,
      legalBusinessName: form.legalBusinessName.trim(), businessAddress: form.businessAddress.trim(), bankName: form.bankName.trim(),
      contact: { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() },
      ...(Object.fromEntries(secret) as Partial<KybDraft>),
    };
  }

  async function run(action: () => Promise<OwnKyb>, done: string) {
    setBusy(true); setProblem('');
    try {
      setKyb(await action());
      toast.success(done);
      return true;
    } catch (e) { setProblem(errText(e)); return false; } finally { setBusy(false); }
  }

  const save = async () => {
    if (await run(() => kybApi.save(storeId, draft()), 'Saved')) setForm((f) => ({ ...f, cnic: '', ntn: '', iban: '', accountTitle: '' }));
  };

  const documentTypes: KybDocumentType[] = [...kyb.requirements.requiredDocuments, ...kyb.requirements.optionalDocuments];
  const saved = (masked: string | null) => (masked ? `Saved: ${masked}` : undefined);

  return (
    <div className="flex max-w-[640px] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-carbon">
        <Badge color={status.color}>{status.label}</Badge>
        {kyb.submittedAt && <span className="text-slate">Sent {when(kyb.submittedAt)}</span>}
        {kyb.status === 'verified' && <span className="text-slate">{kyb.digitalPaymentsEnabled ? 'Digital payments are on.' : 'Solvexo is still setting up your payment account.'}</span>}
      </div>
      {kyb.status === 'rejected' && kyb.rejectionReason && <p role="alert" className="m-0 text-[13px] text-error">{kyb.rejectionReason}</p>}

      <Card padding="md">
        <h3 className="m-0 mb-3 text-[14px] font-semibold text-carbon">Business and bank details</h3>
        <fieldset disabled={!editable || busy} className="m-0 flex flex-col gap-3 border-0 p-0">
          <Select label="Business type" value={form.businessType} onChange={set('businessType')} disabled={!editable || busy}>
            <option value="">Choose</option>
            {Object.entries(KYB_BUSINESS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <Input label="Legal business name" value={form.legalBusinessName} maxLength={160} onChange={set('legalBusinessName')} />
          <Input label="Business address" value={form.businessAddress} maxLength={300} onChange={set('businessAddress')} />
          <Input label="Contact person" value={form.name} maxLength={120} onChange={set('name')} />
          <Input label="Contact email" type="email" value={form.email} maxLength={120} onChange={set('email')} />
          <Input label="Contact phone" value={form.phone} maxLength={40} onChange={set('phone')} />
          <Input label="CNIC (13 digits)" value={form.cnic} maxLength={20} placeholder={saved(kyb.cnicMasked)} onChange={set('cnic')} />
          <Input label="NTN" value={form.ntn} maxLength={20} placeholder={saved(kyb.ntnMasked)} onChange={set('ntn')} />
          <Input label="Bank name" value={form.bankName} maxLength={100} onChange={set('bankName')} />
          <Input label="Account title" value={form.accountTitle} maxLength={120} placeholder={kyb.accountTitleSet ? 'Saved' : undefined} onChange={set('accountTitle')} />
          <Input label="IBAN" value={form.iban} maxLength={34} placeholder={saved(kyb.ibanMasked)} onChange={set('iban')} />
        </fieldset>
      </Card>

      <Card padding="md">
        <h3 className="m-0 mb-1 text-[14px] font-semibold text-carbon">Documents</h3>
        <p className="m-0 mb-3 text-[12px] text-slate">PDF, JPEG or PNG, up to 10 MB each.</p>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {documentTypes.map((type) => (
            <li key={type} className="flex flex-col gap-1 text-[13px] text-carbon">
              <span className="font-semibold">{KYB_DOCUMENT[type]}{kyb.requirements.requiredDocuments.includes(type) ? '' : ' (optional)'}</span>
              {kyb.documents.filter((d) => d.type === type).map((d) => (
                <span key={d.id} className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 break-all">{d.fileName}</span>
                  {editable && <Button size="xs" variant="ghost" disabled={busy} onClick={() => void run(() => kybApi.removeDocument(storeId, d.id), 'Removed')}>Remove</Button>}
                </span>
              ))}
              {editable && (
                <input type="file" aria-label={`Upload ${KYB_DOCUMENT[type]}`} accept="application/pdf,image/jpeg,image/png" disabled={busy}
                  onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void run(() => kybApi.upload(storeId, type, file), 'Uploaded'); }} />
              )}
            </li>
          ))}
        </ul>
      </Card>

      {problem && <p role="alert" className="m-0 text-[13px] text-error">{problem}</p>}
      {editable && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => void save()}>Save</Button>
          <Button disabled={busy} onClick={() => setSending(true)}>Send for review</Button>
        </div>
      )}
      {sending && <Confirm title="Send for review?" text="You cannot change the details while Solvexo reviews them." confirmLabel="Send" danger={false} onClose={() => setSending(false)}
        onConfirm={async () => {
          const next = await kybApi.save(storeId, draft());
          setKyb(next);
          setKyb(await kybApi.submit(storeId));
          toast.success('Sent for review');
        }} />}
    </div>
  );
}
