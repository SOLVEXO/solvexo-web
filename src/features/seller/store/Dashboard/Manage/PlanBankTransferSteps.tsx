import { useState } from 'react';
import { Button, CopyIconButton, FileDropSelect, Input } from '@/components/comman/ui';
import { formatAmount } from '@/utils/currency';
import type { BankAccount, BankPayment, ReceiptTyped } from '@/api/services/planBankTransfer';

const RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const pkr = (n: number) => formatAmount(n, 'PKR');

/**
 * The three steps of a plan bank transfer that is waiting for its receipt: the exact amount and reference, Solvexo's
 * account (QR or details), and the receipt upload. Mount it with `key={payment._id}` so a new payment starts empty.
 */
export function PlanBankTransferSteps({ payment, account, canManage, busy, actionError, onSubmit, onCancel }: {
  payment: BankPayment;
  account: BankAccount;
  canManage: boolean;
  busy: string | null;
  actionError: string;
  /** Resolves to the updated payment, or undefined when the upload failed. */
  onSubmit: (file: File, typed: ReceiptTyped) => Promise<BankPayment | undefined>;
  onCancel: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [transactionId, setTransactionId] = useState('');

  const submit = async () => {
    if (!file) return;
    const res = await onSubmit(file, { transactionId });
    if (!res) return;
    setFile(null);
    if (res.accepted) setTransactionId('');
  };

  return (
    <div className="flex flex-col gap-4">
      <ol className="m-0 p-0 list-none flex flex-col gap-4">
        <li>
          <p className="text-[12.5px] font-semibold text-charcoal mb-1.5">1. Send exactly this amount for the {payment.planName} plan</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-cream border border-bone px-4 py-3">
            <div>
              <p className="text-[11px] text-slate">Amount</p>
              <p className="text-[20px] font-bold text-carbon">{pkr(payment.amountPKR)}</p>
              {payment.intro && (
                <p className="text-[11px] text-slate">Intro offer, month {payment.intro.month} of {payment.intro.of}. Then {pkr(payment.intro.fullPKR)} a month.</p>
              )}
            </div>
            <div>
              <p className="text-[11px] text-slate">Reference (type it in the transfer note)</p>
              <p className="text-[16px] font-bold text-carbon inline-flex items-center gap-1.5">
                {payment.reference} <CopyIconButton value={payment.reference} title="Copy reference" size={13} />
              </p>
            </div>
          </div>
        </li>

        <li>
          <p className="text-[12.5px] font-semibold text-charcoal mb-1.5">2. Scan the QR in your banking app, or use the account details</p>
          <div className="flex flex-wrap items-start gap-5">
            {account.qrImageUrl && (
              <img src={account.qrImageUrl} alt={`QR code to pay ${account.accountTitle}`} className="w-40 h-40 object-contain rounded-lg border border-bone bg-white p-1.5" />
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12.5px] m-0">
              <dt className="text-slate">Account title</dt>
              <dd className="text-charcoal font-medium m-0">{account.accountTitle}</dd>
              {account.bankName && (<><dt className="text-slate">Bank</dt><dd className="text-charcoal font-medium m-0">{account.bankName}</dd></>)}
              {account.iban && (<><dt className="text-slate">IBAN</dt><dd className="text-charcoal font-medium m-0 break-all inline-flex items-center gap-1.5">{account.iban} <CopyIconButton value={account.iban} title="Copy IBAN" /></dd></>)}
              {account.accountNumber && (<><dt className="text-slate">Account number</dt><dd className="text-charcoal font-medium m-0 break-all inline-flex items-center gap-1.5">{account.accountNumber} <CopyIconButton value={account.accountNumber} title="Copy account number" /></dd></>)}
            </dl>
          </div>
        </li>

        <li>
          <p className="text-[12.5px] font-semibold text-charcoal mb-1.5">3. Upload the receipt</p>
          {payment.problems.length > 0 && (
            <div role="alert" className="mb-3 rounded-lg bg-error-bg border border-error-border px-3.5 py-3">
              <p className="text-[12.5px] font-semibold text-error mb-1">We could not accept that receipt:</p>
              <ul className="m-0 pl-4 text-[12.5px] text-error list-disc">
                {payment.problems.map(p => <li key={p}>{p}</li>)}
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
        <Button size="sm" disabled={!canManage || !file || busy !== null} loading={busy === 'receipt'} onClick={submit}>Submit receipt</Button>
        <Button size="sm" variant="ghost" disabled={!canManage || busy !== null} loading={busy === 'cancel'} onClick={onCancel}>Cancel this payment</Button>
      </div>
    </div>
  );
}
