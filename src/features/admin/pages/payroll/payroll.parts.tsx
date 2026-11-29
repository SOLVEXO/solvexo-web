import { useState } from 'react';
import { Badge, Button, Modal, Textarea } from '@/components/comman/ui';
import type { BadgeColor } from '@/types';
import { formatPKR } from './payroll.utils';
import { LINE_CATEGORY_LABELS, STATUS_LABELS, type Earnings, type ItemStatus } from '@/api/services/payroll';


const STATUS_COLORS: Record<ItemStatus, BadgeColor> = { pending: 'yellow', approved: 'green', rejected: 'red', cancelled: 'gray' };
export function StatusBadge({ status }: { status: ItemStatus }) {
  return <Badge color={STATUS_COLORS[status]} size="sm">{STATUS_LABELS[status]}</Badge>;
}

/** Each line of someone's pay for the month, then the total. */
export function EarningsBreakdown({ e, showDeductions = true }: { e: Earnings; showDeductions?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {e.notes.length > 0 && (
        <ul className="rounded-lg border border-warning/40 bg-warning-bg/50 px-3 py-2 text-[12.5px] text-charcoal list-disc pl-6">
          {e.notes.map(n => <li key={n}>{n}</li>)}
        </ul>
      )}
      <dl className="divide-y divide-bone rounded-lg border border-bone">
        {e.earnings.length === 0 && <p className="px-3 py-3 text-[13px] text-slate">Nothing earned yet this month.</p>}
        {e.earnings.map(l => (
          <div key={l.code} className="flex items-start justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0">
              <dt className="text-[13px] font-medium text-charcoal">{l.label} <span className="ml-1 text-[11px] font-normal text-slate">{LINE_CATEGORY_LABELS[l.category]}</span></dt>
              <dd className="text-[12px] text-slate">{l.detail}</dd>
            </div>
            <span className="shrink-0 text-[13px] font-semibold text-charcoal tabular-nums">{formatPKR(l.amountPKR)}</span>
          </div>
        ))}
        {showDeductions && e.deductions.map(d => (
          <div key={d.code} className="flex items-start justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0">
              <dt className="text-[13px] font-medium text-charcoal">{d.label}</dt>
              <dd className="text-[12px] text-slate">{d.detail}</dd>
            </div>
            <span className="shrink-0 text-[13px] font-semibold text-error tabular-nums">− {formatPKR(d.amountPKR)}</span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-3 px-3 py-2.5 bg-cream/60">
          <dt className="text-[13px] font-bold text-charcoal">{showDeductions ? 'Total so far (before tax)' : 'Incentives so far'}</dt>
          <span className="text-[14px] font-bold text-charcoal tabular-nums">{formatPKR(e.netPKR)}</span>
        </div>
      </dl>
    </div>
  );
}

/** Approve straight away, or reject with an optional reason. */
export function RejectModal({ what, onClose, onConfirm }: { what: string; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      title={`Reject ${what}?`}
      onClose={onClose}
      mobileSheet
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(reason.trim()); } finally { setBusy(false); } }}>Reject</Button></div>}
    >
      <Textarea label="Reason (shown to them, optional)" rows={3} value={reason} onChange={e => setReason(e.target.value)} />
    </Modal>
  );
}
