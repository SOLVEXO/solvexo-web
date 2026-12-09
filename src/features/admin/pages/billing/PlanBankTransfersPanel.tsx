import { useCallback, useEffect, useState } from 'react';
import { Check, Eye, Landmark, X } from 'lucide-react';
import { Badge, Button, FilterDropdown, Modal, SkeletonBox, Table, type TableColumn } from '@/components/comman/ui';
import { formatDate } from '@/components/comman/analytics/format';
import { formatPKR } from '@/api/services/salesOps';
import { adminPlanBankTransferApi, type AdminBankFilter, type AdminBankList, type AdminBankPayment } from '@/api/services/planBankTransfer';
import { BankTransferSettingsButton } from './BankTransferSettingsButton';

const FILTERS: { value: AdminBankFilter; label: string }[] = [
  { value: 'to_review', label: 'To check' },
  { value: 'awaiting_receipt', label: 'Waiting for receipt' },
  { value: 'approved', label: 'Confirmed' },
  { value: 'rejected', label: 'Rejected' },
  { value: '', label: 'All' },
];

const STATUS: Record<string, { label: string; color: 'green' | 'yellow' | 'red' | 'gray' | 'orange' }> = {
  awaiting_receipt: { label: 'Waiting for receipt', color: 'gray' },
  provisional: { label: 'Open on receipt', color: 'orange' },
  in_review: { label: 'Check by hand', color: 'yellow' },
  approved: { label: 'Confirmed', color: 'green' },
  rejected: { label: 'Rejected', color: 'red' },
  cancelled: { label: 'Cancelled', color: 'gray' },
};

const pkr = (n: number) => formatPKR(n);

function timeLeft(until: string): string {
  const ms = new Date(until).getTime() - Date.now();
  if (ms <= 0) return 'access window ended';
  const h = Math.round(ms / 3_600_000);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (h < 24) return `${plural(h, 'hour')} left`;
  return `${plural(Math.floor(h / 24), 'day')}${h % 24 ? ` ${plural(h % 24, 'hour')}` : ''} left`;
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: 'warn' | 'bad' }) {
  return (
    <div className="rounded-[10px] border border-bone bg-white px-4 py-3">
      <p className="text-[11.5px] text-slate">{label}</p>
      <p className={`mt-0.5 text-[18px] font-semibold ${tone === 'bad' ? 'text-error' : tone === 'warn' ? 'text-warning' : 'text-charcoal'}`}>{value}</p>
    </div>
  );
}

/**
 * Plan payments made by bank transfer (Pakistan stores). A receipt that passed the automatic checks has already opened the
 * plan for a few days; one the reader could not read waits here with no access. Finance confirms each against the bank
 * statement: Approve books a paid invoice and a month of plan, Reject puts the plan back and tells the seller why.
 */
export function PlanBankTransfersPanel() {
  const [status, setStatus] = useState<AdminBankFilter>('to_review');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminBankList | null>(null);
  const [error, setError] = useState('');
  const [nonce, setNonce] = useState(0);
  // Loading = the last finished request was for another filter/page/reload than the one on screen.
  const requestKey = `${status}|${page}|${nonce}`;
  const [loadedKey, setLoadedKey] = useState('');
  const loading = loadedKey !== requestKey;
  const reload = useCallback(() => setNonce(n => n + 1), []);

  const [approving, setApproving] = useState<AdminBankPayment | null>(null);
  const [rejecting, setRejecting] = useState<AdminBankPayment | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [receipt, setReceipt] = useState<{ row: AdminBankPayment; url: string | null; mimeType: string | null; error: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminPlanBankTransferApi.list(status, page)
      .then(res => { if (!cancelled) { setData(res); setError(''); } })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load bank transfers.'); })
      .finally(() => { if (!cancelled) setLoadedKey(requestKey); });
    return () => { cancelled = true; };
  }, [status, page, requestKey]);

  async function viewReceipt(row: AdminBankPayment) {
    setReceipt({ row, url: null, mimeType: null, error: '' });
    try {
      const r = await adminPlanBankTransferApi.receipt(row._id);
      setReceipt({ row, url: r.url, mimeType: r.mimeType, error: '' });
    } catch (err) {
      setReceipt({ row, url: null, mimeType: null, error: err instanceof Error ? err.message : 'Could not open the receipt.' });
    }
  }

  async function decide(fn: () => Promise<unknown>, done: () => void) {
    setBusy(true); setActionError('');
    try { await fn(); done(); reload(); }
    catch (err) { setActionError(err instanceof Error ? err.message : 'Could not save the decision.'); }
    finally { setBusy(false); }
  }

  const canDecide = (r: AdminBankPayment) => r.status === 'provisional' || r.status === 'in_review';

  const columns: TableColumn<AdminBankPayment>[] = [
    {
      key: 'storeName', header: 'Store',
      render: (r) => (
        <span className="inline-flex flex-col">
          <span className="text-[12.5px] font-semibold text-charcoal">{r.storeName ?? r.storeId}</span>
          <span className="text-[11px] text-slate">{r.submittedAt ? `Sent ${formatDate(r.submittedAt)}` : `Asked ${formatDate(r.createdAt)}`}</span>
        </span>
      ),
    },
    {
      key: 'amountPKR', header: 'Plan and amount',
      render: (r) => (
        <span className="inline-flex flex-col">
          <span className="text-[12.5px] text-charcoal">{r.planName} · <strong>{pkr(r.amountPKR)}</strong>{r.intro ? ` · intro month ${r.intro.month} of ${r.intro.of}` : ''}</span>
          <span className="text-[11px] text-slate">{r.reference}</span>
        </span>
      ),
    },
    {
      key: 'reading', header: 'Receipt shows',
      render: (r) => {
        if (!r.reading) return <span className="text-[12px] text-slate">—</span>;
        const txn = r.reading.transactionId ?? r.typed?.transactionId;
        return (
          <span className="inline-flex flex-col gap-0.5 max-w-[280px]">
            <span className="text-[12px] text-charcoal">
              {r.reading.amountPKR != null ? pkr(r.reading.amountPKR) : 'Amount not read'}
              {r.reading.paidAt ? ` · ${formatDate(r.reading.paidAt)}` : ''}
            </span>
            <span className="text-[11px] text-slate break-all">
              {txn ? `Txn ${txn}` : 'No transaction ID'}{r.readByAi ? '' : ' (typed by the seller)'}
            </span>
            {r.problems.map(p => (
              <span key={p.code + p.message} className={`text-[11px] ${p.blocking ? 'text-error' : 'text-warning'}`}>{p.message}</span>
            ))}
          </span>
        );
      },
    },
    {
      key: 'status', header: 'Status',
      render: (r) => {
        const s = STATUS[r.status] ?? { label: r.status, color: 'gray' as const };
        return (
          <span className="inline-flex flex-col items-start gap-1">
            <Badge size="sm" color={s.color}>{s.label}</Badge>
            {r.status === 'provisional' && r.provisionalUntil && <span className="text-[11px] text-slate">{timeLeft(r.provisionalUntil)}</span>}
            {r.status === 'approved' && r.paidUpTo && <span className="text-[11px] text-slate">Paid up to {formatDate(r.paidUpTo)}</span>}
            {r.status === 'rejected' && r.rejectReason && <span className="text-[11px] text-slate max-w-[200px]">{r.rejectReason}</span>}
            {r.decidedBy?.name && <span className="text-[11px] text-slate">by {r.decidedBy.name}</span>}
          </span>
        );
      },
    },
    {
      key: 'actions', header: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {r.hasReceipt && <Button size="xs" variant="outline" icon={<Eye size={12} />} onClick={() => viewReceipt(r)} aria-label={`View receipt ${r.reference}`}>Receipt</Button>}
          {canDecide(r) && (
            <>
              <Button size="xs" variant="outline" icon={<Check size={12} />} onClick={() => { setApproving(r); setActionError(''); }}>Approve</Button>
              <Button size="xs" variant="danger" icon={<X size={12} />} onClick={() => { setRejecting(r); setReason(''); setActionError(''); }}>Reject</Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const provisional = data?.toReview.provisional ?? 0;
  const inReview = data?.toReview.in_review ?? 0;

  return (
    <section aria-label="Bank transfers" className="mb-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Landmark size={16} className="text-slate" aria-hidden />
        <h2 className="text-[14px] font-semibold text-charcoal flex-1">Bank transfers <span className="font-normal text-slate">(plan payments by QR or IBAN, Pakistan)</span></h2>
        <BankTransferSettingsButton onSaved={reload} />
        <FilterDropdown options={FILTERS} value={status} onChange={(v) => { setStatus(v as AdminBankFilter); setPage(1); }} />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-2.5 lg:grid-cols-3">
        <Stat label="To check" value={data ? provisional + inReview : '—'} tone={data && provisional + inReview > 0 ? 'warn' : undefined} />
        <Stat label="Open on receipt" value={data ? provisional : '—'} />
        <Stat label="Check by hand (no access yet)" value={data ? inReview : '—'} tone={inReview > 0 ? 'bad' : undefined} />
      </div>
      {error ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-[10px] border border-bone bg-white px-4 py-3">
          <p className="text-[13px] text-error">{error}</p>
          <Button size="sm" variant="outline" onClick={reload}>Retry</Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[10px] border border-bone bg-white">
          <Table
            columns={columns}
            data={data?.rows ?? []}
            keyExtractor={(r) => r._id}
            loading={loading}
            emptyState={{ icon: <Landmark size={26} className="text-slate/50" />, title: status === 'to_review' ? 'Nothing to check' : 'No bank transfers here', description: 'Receipts sellers upload under Settings → Plan & billing → Pay by bank transfer show up here.' }}
            pagination={{ page, total: data?.total ?? 0, perPage: 50, onChange: setPage, label: 'transfers' }}
          />
        </div>
      )}

      {receipt && (
        <Modal mobileSheet title={`Receipt ${receipt.row.reference} — ${receipt.row.storeName ?? ''}`} width={640} onClose={() => setReceipt(null)}
          footer={<>
            {receipt.url && <a href={receipt.url} target="_blank" rel="noreferrer" className="mr-auto text-[12.5px] font-semibold text-brand-orange hover:underline">Open in a new tab</a>}
            <Button variant="ghost" onClick={() => setReceipt(null)}>Close</Button>
          </>}
        >
          {receipt.error ? <p role="alert" className="text-[12.5px] text-error">{receipt.error}</p>
            : !receipt.url ? <SkeletonBox height="320px" rounded="8px" className="w-full" />
            : receipt.mimeType === 'application/pdf'
              ? <iframe src={receipt.url} title={`Receipt ${receipt.row.reference}`} className="w-full h-[70vh] rounded-lg border border-bone" />
              : <img src={receipt.url} alt={`Receipt ${receipt.row.reference}`} className="w-full max-h-[70vh] object-contain rounded-lg border border-bone bg-cream" />}
          <p className="text-[11.5px] text-slate mt-2">This link works for 5 minutes. Expected {pkr(receipt.row.amountPKR)} with reference {receipt.row.reference}.</p>
        </Modal>
      )}

      {approving && (
        <Modal mobileSheet title={`Approve ${approving.reference}`} width={460} onClose={() => setApproving(null)}
          footer={<><Button variant="ghost" onClick={() => setApproving(null)}>Cancel</Button><Button loading={busy} onClick={() => decide(() => adminPlanBankTransferApi.approve(approving._id), () => setApproving(null))}>Approve payment</Button></>}
        >
          <p className="text-[13px] leading-[1.6] text-charcoal">
            {approving.storeName}: {pkr(approving.amountPKR)} for the {approving.planName} plan. Approve only once you see the money in the bank
            statement. The store gets a paid invoice and a month of plan, and the payment is booked to the bank account.
          </p>
          {actionError && <p role="alert" className="mt-2 text-[12px] text-error">{actionError}</p>}
        </Modal>
      )}

      {rejecting && (
        <Modal mobileSheet title={`Reject ${rejecting.reference}`} width={460} onClose={() => setRejecting(null)}
          footer={<><Button variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button><Button variant="danger" loading={busy} disabled={reason.trim().length < 3} onClick={() => decide(() => adminPlanBankTransferApi.reject(rejecting._id, reason.trim()), () => setRejecting(null))}>Reject payment</Button></>}
        >
          <div className="flex flex-col gap-3">
            <p className="text-[13px] leading-[1.6] text-charcoal">
              {rejecting.status === 'provisional'
                ? `${rejecting.storeName}'s plan goes back to how it was before this receipt.`
                : `${rejecting.storeName} stays as it is.`} The seller gets an email with your reason.
            </p>
            <div>
              <label htmlFor="bank-reject-reason" className="mb-1.5 block text-[11.5px] font-medium text-charcoal">Reason <span className="font-normal text-slate">(the seller sees it)</span></label>
              <textarea id="bank-reject-reason" rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: no transfer with this reference in the bank statement"
                className="w-full resize-y rounded-lg border border-bone bg-white px-3 py-2 text-[13px] text-charcoal outline-none" />
            </div>
            {actionError && <p role="alert" className="text-[12px] text-error">{actionError}</p>}
          </div>
        </Modal>
      )}
    </section>
  );
}
