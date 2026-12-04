import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, QrCode, ShieldCheck } from 'lucide-react';
import { SettingsCard } from '@/components/comman/settings';
import { Badge, Button, CopyIconButton, FileDropSelect, Input } from '@/components/comman/ui';
import { formatDate } from '@/components/comman/analytics/format';
import { formatAmount } from '@/utils/currency';
import { useToast } from '@/contexts/ToastContext';
import { planBankTransferApi, type BankPayment, type BankTransferOverview } from '@/api/services/planBankTransfer';

const RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const pkr = (n: number) => formatAmount(n, 'PKR');

const HISTORY_BADGE: Record<string, { label: string; color: 'green' | 'red' | 'gray' }> = {
  approved: { label: 'Confirmed', color: 'green' },
  rejected: { label: 'Not confirmed', color: 'red' },
  cancelled: { label: 'Cancelled', color: 'gray' },
};

/**
 * Settings → Plan & billing → Pay by bank transfer (Pakistan stores; the server decides who sees it).
 * Pick a plan → transfer the exact amount with the reference (QR or account details) → upload the receipt. A receipt that
 * checks out opens the plan at once while Solvexo's finance team confirms it against the bank statement.
 */
export function PlanBankTransferCard({ storeId, canManage, mayBeOffered, onPlanChanged }: { storeId: string; canManage: boolean; /** Pakistan or no country set: only then is a load error worth showing. */ mayBeOffered: boolean; onPlanChanged: () => void }) {
  const api = useMemo(() => planBankTransferApi(storeId), [storeId]);
  const toast = useToast();
  const [data, setData] = useState<BankTransferOverview | null>(null);
  const [loadError, setLoadError] = useState('');
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce(n => n + 1), []);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [transactionId, setTransactionId] = useState('');

  useEffect(() => {
    if (!storeId) return;
    let cancelled = false;
    api.overview()
      .then(res => { if (!cancelled) { setData(res); setLoadError(''); } })
      .catch(err => { if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not load bank transfer details.'); });
    return () => { cancelled = true; };
  }, [api, storeId, nonce]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key); setActionError('');
    try { await fn(); } catch (err) { setActionError(err instanceof Error ? err.message : 'Something went wrong. Please try again.'); } finally { setBusy(null); }
  }

  const startPayment = (planId: string) => run(`plan-${planId}`, async () => { await api.request(planId); reload(); });
  const cancelPayment = (id: string) => run('cancel', async () => { await api.cancel(id); setFile(null); setTransactionId(''); reload(); });
  const submitReceipt = (p: BankPayment) => run('receipt', async () => {
    if (!file) return;
    const res = await api.submitReceipt(p._id, file, { transactionId });
    setFile(null);
    if (res.accepted) {
      setTransactionId('');
      if (res.status === 'provisional') { toast.success(`Receipt accepted. Your ${p.planName} plan is open.`); onPlanChanged(); }
      else toast.success('Receipt received. Our finance team will check it.');
    }
    reload();
  });

  if (loadError && mayBeOffered) {
    return (
      <SettingsCard title="Pay by bank transfer" icon={<QrCode size={14} />}>
        <div role="alert" className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-error">{loadError}</p>
          <Button size="sm" variant="outline" onClick={reload}>Retry</Button>
        </div>
      </SettingsCard>
    );
  }
  // Not offered to this store (or still loading): nothing to show.
  if (!data || !data.available) return null;

  const open = data.open;
  return (
    <SettingsCard
      title="Pay by bank transfer"
      icon={<QrCode size={14} />}
      description={`Scan the QR or send to Solvexo's account, then upload the receipt. If the receipt checks out, your plan opens straight away for ${data.provisionalDays} days while we confirm the transfer.`}
    >
      <div className="flex flex-col gap-4">
        {!open && (
          data.plans.length === 0 ? (
            <p className="text-[12.5px] text-slate">No plan can be paid by bank transfer yet. Contact us through Help.</p>
          ) : (
            <div className="flex flex-col rounded-lg border border-bone">
              {data.plans.map(plan => (
                <div key={plan.platformPlanId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-fog last:border-b-0">
                  <div>
                    <p className="text-[13px] font-semibold text-charcoal">{plan.name}</p>
                    <p className="text-[12px] text-slate">{pkr(plan.monthlyPKR)} a month</p>
                  </div>
                  <Button size="sm" variant="outline" disabled={!canManage || busy !== null} loading={busy === `plan-${plan.platformPlanId}`} onClick={() => startPayment(plan.platformPlanId)}>
                    Pay by bank transfer
                  </Button>
                </div>
              ))}
            </div>
          )
        )}

        {open?.status === 'awaiting_receipt' && (
          <div className="flex flex-col gap-4">
            <ol className="m-0 p-0 list-none flex flex-col gap-4">
              <li>
                <p className="text-[12.5px] font-semibold text-charcoal mb-1.5">1. Send exactly this amount for the {open.planName} plan</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-cream border border-bone px-4 py-3">
                  <div>
                    <p className="text-[11px] text-slate">Amount</p>
                    <p className="text-[20px] font-bold text-carbon">{pkr(open.amountPKR)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate">Reference (type it in the transfer note)</p>
                    <p className="text-[16px] font-bold text-carbon inline-flex items-center gap-1.5">
                      {open.reference} <CopyIconButton value={open.reference} title="Copy reference" size={13} />
                    </p>
                  </div>
                </div>
              </li>

              <li>
                <p className="text-[12.5px] font-semibold text-charcoal mb-1.5">2. Scan the QR in your banking app, or use the account details</p>
                <div className="flex flex-wrap items-start gap-5">
                  {data.account.qrImageUrl && (
                    <img src={data.account.qrImageUrl} alt={`QR code to pay ${data.account.accountTitle}`} className="w-40 h-40 object-contain rounded-lg border border-bone bg-white p-1.5" />
                  )}
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12.5px] m-0">
                    <dt className="text-slate">Account title</dt>
                    <dd className="text-charcoal font-medium m-0">{data.account.accountTitle}</dd>
                    {data.account.bankName && (<><dt className="text-slate">Bank</dt><dd className="text-charcoal font-medium m-0">{data.account.bankName}</dd></>)}
                    {data.account.iban && (<><dt className="text-slate">IBAN</dt><dd className="text-charcoal font-medium m-0 break-all inline-flex items-center gap-1.5">{data.account.iban} <CopyIconButton value={data.account.iban} title="Copy IBAN" /></dd></>)}
                    {data.account.accountNumber && (<><dt className="text-slate">Account number</dt><dd className="text-charcoal font-medium m-0 break-all inline-flex items-center gap-1.5">{data.account.accountNumber} <CopyIconButton value={data.account.accountNumber} title="Copy account number" /></dd></>)}
                  </dl>
                </div>
              </li>

              <li>
                <p className="text-[12.5px] font-semibold text-charcoal mb-1.5">3. Upload the receipt</p>
                {open.problems.length > 0 && (
                  <div role="alert" className="mb-3 rounded-lg bg-error-bg border border-error-border px-3.5 py-3">
                    <p className="text-[12.5px] font-semibold text-error mb-1">We could not accept that receipt:</p>
                    <ul className="m-0 pl-4 text-[12.5px] text-error list-disc">
                      {open.problems.map(p => <li key={p}>{p}</li>)}
                    </ul>
                    <p className="text-[12px] text-graphite mt-1.5">Upload the correct receipt. If the transfer itself went wrong, contact us through Help.</p>
                  </div>
                )}
                <div className="flex flex-col gap-3 max-w-[460px]">
                  <FileDropSelect value={file} onChange={setFile} accept={RECEIPT_ACCEPT} label="Click to choose the receipt (screenshot, photo or PDF)" />
                  <Input label="Transaction ID (optional)" value={transactionId} maxLength={80} onChange={e => setTransactionId(e.target.value)} placeholder="As shown on the receipt" />
                </div>
              </li>
            </ol>
            {actionError && <p role="alert" className="text-[12px] text-error">{actionError}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" disabled={!canManage || !file || busy !== null} loading={busy === 'receipt'} onClick={() => submitReceipt(open)}>Submit receipt</Button>
              <Button size="sm" variant="ghost" disabled={!canManage || busy !== null} loading={busy === 'cancel'} onClick={() => cancelPayment(open._id)}>Cancel this payment</Button>
            </div>
          </div>
        )}

        {open?.status === 'provisional' && (
          <div role="status" className="flex items-start gap-2.5 rounded-lg bg-success-bg border border-success/20 px-4 py-3">
            <CheckCircle2 size={16} className="text-success shrink-0 mt-[1px]" />
            <p className="text-[12.5px] text-charcoal m-0">
              Receipt accepted. Your <strong>{open.planName}</strong> plan is open{open.provisionalUntil ? ` until ${formatDate(open.provisionalUntil)}` : ''} while our finance team confirms
              the transfer ({open.reference}, {pkr(open.amountPKR)}). Once confirmed, it runs for the full month.
            </p>
          </div>
        )}

        {open?.status === 'in_review' && (
          <div role="status" className="flex items-start gap-2.5 rounded-lg bg-warning-bg/60 border border-warning/20 px-4 py-3">
            <Clock size={16} className="text-warning shrink-0 mt-[1px]" />
            <p className="text-[12.5px] text-charcoal m-0">
              We could not read the receipt automatically, so our finance team is checking it by hand ({open.reference}, {pkr(open.amountPKR)}).
              Your <strong>{open.planName}</strong> plan opens as soon as they confirm it, usually within one working day.
            </p>
          </div>
        )}

        {!open && actionError && <p role="alert" className="text-[12px] text-error">{actionError}</p>}

        {data.history.length > 0 && (
          <div>
            <p className="text-[12px] font-semibold text-charcoal mb-1.5 inline-flex items-center gap-1.5"><ShieldCheck size={13} className="text-slate" /> Past bank transfers</p>
            <div className="flex flex-col rounded-lg border border-bone">
              {data.history.map(h => {
                const b = HISTORY_BADGE[h.status] ?? { label: h.status, color: 'gray' as const };
                return (
                  <div key={h._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-fog last:border-b-0">
                    <div className="min-w-0">
                      <p className="text-[12.5px] text-charcoal">{h.planName} · {pkr(h.amountPKR)} · {h.reference}</p>
                      <p className="text-[11px] text-slate">
                        {formatDate(h.submittedAt ?? h.createdAt)}
                        {h.status === 'approved' && h.paidUpTo ? ` · paid up to ${formatDate(h.paidUpTo)}` : ''}
                        {h.status === 'rejected' && h.rejectReason ? ` · ${h.rejectReason}` : ''}
                      </p>
                    </div>
                    <Badge size="sm" color={b.color}>{b.label}</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </SettingsCard>
  );
}
