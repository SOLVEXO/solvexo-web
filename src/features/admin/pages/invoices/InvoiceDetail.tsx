import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Download, FileText, Pencil, Send, X } from 'lucide-react';
import { ActionMenu, Button, CopyIconButton, DateField, EmptyState, Input, Modal, Select, Table, Textarea, type TableColumn } from '@/components/comman/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { MANUAL_METHODS, PAID_METHOD_LABELS, adminInvoicesApi, money, type Invoice, type InvoiceLine } from '@/api/services/customInvoices';
import { dateLabel, today } from '../payroll/payroll.utils';
import { Footer, Heading, InvoiceStatusBadge } from './invoices.parts';
import { errMsg, SKELETON, useStableToast } from './invoices.utils';
import { InvoiceEditor } from './InvoiceEditor';

const EVENT_LABELS: Record<string, string> = {
  created: 'Created', edited: 'Edited', finalized: 'Finalized', sent: 'Emailed', viewed: 'Opened by the client', paid: 'Paid by card', marked_paid: 'Marked paid',
  voided: 'Voided', uncollectible: 'Marked uncollectible', reminder: 'Reminder emailed', bank_receipt: 'Bank receipt uploaded', bank_confirmed: 'Bank transfer confirmed',
  bank_rejected: 'Bank transfer rejected', needs_refund: 'Paid twice: refund the card payment in Stripe',
};
const REMINDER_LABELS: Record<string, string> = { before3: '3 days before due', due: 'on the due date', after7: 'a week overdue' };

type Dialog = 'send' | 'paid' | 'void' | 'reject' | 'details' | 'edit' | 'delete' | null;

/** Super Admin → Invoices → one invoice: what it says, where it stands, and everything finance can do with it. */
export function InvoiceDetail() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useStableToast();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  usePageTitle(inv?.number ? `Invoice ${inv.number}` : 'Invoice');

  const load = useCallback(() => {
    adminInvoicesApi.get(id).then(r => { setInv(r); setFailed(false); }).catch(e => { setFailed(true); toast.error(errMsg(e, 'Could not load the invoice.')); });
  }, [id, toast]);
  useEffect(load, [load]);

  const run = async (key: string, fn: () => Promise<Invoice | unknown>, done: string, fail: string) => {
    setBusy(key);
    try { const r = await fn(); if (r && typeof r === 'object' && '_id' in r && (r as Invoice)._id === id) setInv(r as Invoice); else load(); toast.success(done); setDialog(null); }
    catch (e) { toast.error(errMsg(e, fail)); } finally { setBusy(null); }
  };

  const back = <Link to="/admin/invoices" className="inline-flex items-center gap-1 text-[12px] text-slate hover:text-charcoal mb-2"><ArrowLeft size={13} /> Invoices</Link>;
  if (failed && !inv) return <div className="px-4 sm:px-7 py-5">{back}<EmptyState icon={<FileText size={28} className="text-slate/50" />} title="Could not load this invoice" description="Check your connection and try again." action={{ label: 'Try again', onClick: load }} /></div>;
  if (!inv) return <div className="px-4 sm:px-7 py-5">{back}{SKELETON}</div>;

  const payable = inv.status === 'open' || inv.status === 'uncollectible';
  const waiting = inv.bankPayment?.status === 'in_review';
  const columns: TableColumn<InvoiceLine>[] = [
    { key: 'desc', header: 'Description', render: l => <div><p className="text-charcoal font-medium">{l.description}</p>{l.details && <p className="text-[11.5px] text-slate whitespace-pre-line">{l.details}</p>}{l.discountPercent > 0 && <p className="text-[11.5px] text-slate">{l.discountPercent}% off</p>}</div> },
    { key: 'qty', header: 'Qty', align: 'right', render: l => `${l.quantity}${l.unitLabel ? ` ${l.unitLabel}` : ''}` },
    { key: 'unit', header: 'Unit price', align: 'right', render: l => <span className="tabular-nums">{money(l.unitAmount, inv.currency)}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: l => <span className="tabular-nums">{money(l.amount ?? 0, inv.currency)}</span> },
  ];
  const more = [
    { label: 'Duplicate', onClick: () => void run('dup', async () => { const d = await adminInvoicesApi.duplicate(inv._id); navigate(`../${d._id}`, { relative: 'path' }); return d; }, 'Copied to a new draft.', 'Could not duplicate.') },
    ...(inv.status === 'open' && !waiting ? [{ label: 'Mark uncollectible', onClick: () => void run('unc', () => adminInvoicesApi.uncollectible(inv._id), 'Marked uncollectible.', 'Could not change it.') }] : []),
    ...(payable && !waiting ? [{ label: 'Void invoice', danger: true, onClick: () => setDialog('void') }] : []),
    ...(inv.status === 'draft' ? [{ label: 'Delete draft', danger: true, onClick: () => setDialog('delete') }] : []),
  ];

  return (
    <>
      <div className="bg-white border-b border-bone px-4 sm:px-7 py-4 sticky top-0 z-10">
        {back}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[20px] font-semibold text-carbon truncate">{money(inv.total, inv.currency)}</h1>
              <InvoiceStatusBadge status={inv.status} overdue={inv.overdue} toConfirm={waiting} />
            </div>
            <p className="text-[13px] text-slate">{inv.number ?? 'Draft'} · {inv.client.company || inv.client.name}{inv.dueDate && payable ? ` · due ${dateLabel(inv.dueDate)}` : ''}{inv.paidAt ? ` · paid ${dateLabel(inv.paidAt)}` : ''}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {inv.status === 'draft' && <Button variant="outline" size="sm" onClick={() => setDialog('edit')}><Pencil size={13} /> Edit</Button>}
            {inv.status === 'draft' && <Button variant="outline" size="sm" loading={busy === 'fin'} disabled={!!busy} onClick={() => run('fin', () => adminInvoicesApi.finalize(inv._id), 'Invoice finalized. It has a number and a pay link now.', 'Could not finalize.')}>Finalize</Button>}
            {payable && <Button variant="outline" size="sm" onClick={() => setDialog('details')}><Pencil size={13} /> Edit details</Button>}
            {(inv.status === 'draft' || payable || inv.status === 'paid') && <Button size="sm" onClick={() => setDialog('send')}><Send size={13} /> {inv.status === 'paid' ? 'Email receipt' : inv.sentAt ? 'Send again' : 'Send invoice'}</Button>}
            {payable && !waiting && <Button variant="outline" size="sm" onClick={() => setDialog('paid')}><Check size={13} /> Mark paid</Button>}
            <Button variant="ghost" size="sm" loading={busy === 'pdf'} onClick={() => run('pdf', () => adminInvoicesApi.downloadPdf(inv._id, inv.number), 'PDF downloaded.', 'Could not download the PDF.')}><Download size={14} /> PDF</Button>
            <ActionMenu items={more} ariaLabel="More invoice actions" />
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-7 py-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
        <div className="flex flex-col gap-5 min-w-0">
          {waiting && inv.bankPayment && (
            <section className="rounded-xl border border-warning/40 bg-warning-bg/40 p-4 flex flex-col gap-3" aria-label="Bank transfer to confirm">
              <Heading>Bank transfer to confirm</Heading>
              <p className="text-[12.5px] text-charcoal">
                The client uploaded a receipt on {dateLabel(inv.bankPayment.submittedAt)}. Confirm it once the money shows in the bank statement.
                {!inv.bankPayment.readByAi && ' The receipt could not be read automatically: check it by hand.'}
              </p>
              {inv.bankPayment.reading && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[12.5px] m-0">
                  <dt className="text-slate">Amount</dt><dd className="m-0 text-charcoal">{inv.bankPayment.reading.amountPKR != null ? money(inv.bankPayment.reading.amountPKR, 'PKR') : 'Not read'} (due {money(inv.total, inv.currency)})</dd>
                  <dt className="text-slate">Transaction ID</dt><dd className="m-0 text-charcoal">{inv.bankPayment.reading.transactionId ?? 'Not read'}</dd>
                  <dt className="text-slate">Paid on</dt><dd className="m-0 text-charcoal">{inv.bankPayment.reading.paidAt ? dateLabel(inv.bankPayment.reading.paidAt) : 'Not read'}</dd>
                  <dt className="text-slate">To account</dt><dd className="m-0 text-charcoal">{inv.bankPayment.reading.toAccountHint ?? 'Not read'}</dd>
                </dl>
              )}
              {inv.bankPayment.problems.length > 0 && (
                <ul className="m-0 pl-4 list-disc text-[12.5px] text-charcoal">{inv.bankPayment.problems.map(p => <li key={p.code + p.message}>{p.message}</li>)}</ul>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" loading={busy === 'receipt'} onClick={() => run('receipt', async () => { const r = await adminInvoicesApi.receipt(inv._id); window.open(r.url, '_blank', 'noopener'); return null; }, 'Receipt opened in a new tab.', 'Could not open the receipt.')}>View receipt</Button>
                <Button size="sm" loading={busy === 'approve'} disabled={!!busy} onClick={() => run('approve', () => adminInvoicesApi.approveBank(inv._id), 'Payment confirmed. The invoice is paid.', 'Could not confirm it.')}><Check size={13} /> Confirm payment</Button>
                <Button size="sm" variant="danger" disabled={!!busy} onClick={() => setDialog('reject')}><X size={13} /> Reject</Button>
              </div>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <Heading>Items</Heading>
            <Table columns={columns} data={inv.lines} keyExtractor={(_, i) => i} emptyState={{ icon: <FileText size={28} className="text-slate/50" />, title: 'No items', description: 'Edit the draft to add what you are billing for.' }} />
            <div className="ml-auto w-full max-w-xs flex flex-col gap-1 text-[12.5px]">
              <div className="flex justify-between"><span className="text-slate">Subtotal</span><span className="tabular-nums">{money(inv.subtotal, inv.currency)}</span></div>
              {inv.discountAmount > 0 && <div className="flex justify-between"><span className="text-slate">Discount{inv.discount?.type === 'percent' ? ` (${inv.discount.value}%)` : ''}</span><span className="tabular-nums">-{money(inv.discountAmount, inv.currency)}</span></div>}
              {inv.taxAmount > 0 && <div className="flex justify-between"><span className="text-slate">{inv.taxLabel || 'Tax'} ({inv.taxRatePercent}%)</span><span className="tabular-nums">{money(inv.taxAmount, inv.currency)}</span></div>}
              <div className="flex justify-between font-semibold text-charcoal text-[13px] pt-1 border-t border-bone"><span>Total</span><span className="tabular-nums">{money(inv.total, inv.currency)}</span></div>
            </div>
          </section>

          {(inv.memo || inv.footer || inv.internalNote || inv.customFields.length > 0) && (
            <section className="flex flex-col gap-2 border-t border-bone pt-4 text-[12.5px]">
              <Heading>Notes</Heading>
              {inv.customFields.map(c => <p key={c.name} className="m-0"><span className="text-slate">{c.name}:</span> {c.value}</p>)}
              {inv.memo && <p className="m-0 whitespace-pre-line"><span className="text-slate">Memo:</span> {inv.memo}</p>}
              {inv.footer && <p className="m-0 whitespace-pre-line"><span className="text-slate">Footer:</span> {inv.footer}</p>}
              {inv.internalNote && <p className="m-0 whitespace-pre-line"><span className="text-slate">Internal note:</span> {inv.internalNote}</p>}
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-5">
          <section className="flex flex-col gap-1 text-[12.5px]">
            <Heading className="mb-1">Client</Heading>
            <p className="m-0 font-medium text-charcoal">{inv.client.company || inv.client.name}</p>
            {inv.client.company && <p className="m-0 text-slate">{inv.client.name}</p>}
            <p className="m-0 text-slate">{inv.client.email}{inv.client.cc.length ? ` (cc ${inv.client.cc.join(', ')})` : ''}</p>
            {inv.client.address.map(a => <p key={a} className="m-0 text-slate">{a}</p>)}
            {inv.client.kind === 'store' && <p className="m-0 text-slate">Solvexo store: they also see this invoice in their dashboard.</p>}
          </section>

          {inv.payUrl && (
            <section className="flex flex-col gap-1 text-[12.5px] border-t border-bone pt-4">
              <Heading className="mb-1">Pay link</Heading>
              <p className="m-0 text-slate break-all inline-flex items-start gap-1.5">{inv.payUrl} <CopyIconButton value={inv.payUrl} title="Copy pay link" /></p>
              <p className="m-0 text-slate">{[inv.paymentMethods.card && 'card', inv.paymentMethods.bankTransfer && 'bank transfer'].filter(Boolean).join(' or ') || 'No online payment: mark it paid when the money arrives'}.</p>
            </section>
          )}

          {inv.status === 'paid' && (
            <section className="flex flex-col gap-1 text-[12.5px] border-t border-bone pt-4">
              <Heading className="mb-1">Payment</Heading>
              <p className="m-0 text-charcoal">{PAID_METHOD_LABELS[inv.paymentMethodType ?? ''] ?? inv.paymentMethodType}{inv.paidAt ? ` · ${dateLabel(inv.paidAt)}` : ''}</p>
              {inv.paymentReference && <p className="m-0 text-slate break-all">Reference {inv.paymentReference}</p>}
            </section>
          )}

          <section className="flex flex-col gap-2 text-[12.5px] border-t border-bone pt-4">
            <Heading className="mb-1">History</Heading>
            <ol className="m-0 p-0 list-none flex flex-col gap-2">
              {[...(inv.events ?? [])].reverse().map((e, i) => (
                <li key={i} className={e.type === 'needs_refund' ? 'text-error' : ''}>
                  <p className="m-0 text-charcoal">{EVENT_LABELS[e.type] ?? e.type}{e.type === 'reminder' && e.note ? ` (${REMINDER_LABELS[e.note] ?? e.note})` : ''}</p>
                  <p className="m-0 text-[11.5px] text-slate">{dateLabel(e.at)}{e.by ? ` · ${e.by}` : ''}{e.note && e.type !== 'reminder' && e.type !== 'needs_refund' ? ` · ${e.note}` : ''}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {dialog === 'edit' && <InvoiceEditor mode="invoice" source={inv} onClose={() => setDialog(null)} onSaved={saved => { setInv(saved as Invoice); setDialog(null); }} />}
      {dialog === 'send' && <SendModal inv={inv} busy={busy === 'send'} onClose={() => setDialog(null)} onSend={message => run('send', () => adminInvoicesApi.send(inv._id, message), inv.status === 'paid' ? 'Receipt emailed.' : 'Invoice emailed.', 'Could not send the invoice.')} />}
      {dialog === 'paid' && <MarkPaidModal inv={inv} busy={busy === 'paid'} onClose={() => setDialog(null)} onSave={body => run('paid', () => adminInvoicesApi.markPaid(inv._id, body), 'Marked paid.', 'Could not mark it paid.')} />}
      {dialog === 'void' && <ReasonModal title={`Void ${inv.number}?`} label="Reason (for your team, optional)" action="Void invoice" required={false} busy={busy === 'void'} onClose={() => setDialog(null)}
        note="The client can no longer pay it. This cannot be undone; duplicate it to bill again."
        onConfirm={reason => run('void', () => adminInvoicesApi.void(inv._id, reason), 'Invoice voided.', 'Could not void it.')} />}
      {dialog === 'reject' && <ReasonModal title="Reject this bank transfer?" label="Reason (emailed to the client)" action="Reject" required busy={busy === 'reject'} onClose={() => setDialog(null)}
        note="The invoice stays unpaid and the client can upload the right receipt or pay another way."
        onConfirm={reason => run('reject', () => adminInvoicesApi.rejectBank(inv._id, reason), 'Rejected. The client was told why.', 'Could not reject it.')} />}
      {dialog === 'delete' && (
        <Modal title="Delete this draft?" width={460} onClose={() => setDialog(null)} mobileSheet
          footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button variant="danger" loading={busy === 'del'} onClick={() => run('del', async () => { await adminInvoicesApi.remove(inv._id); navigate('/admin/invoices'); }, 'Draft deleted.', 'Could not delete it.')}>Delete draft</Button></div>}>
          <p className="text-[12.5px] text-slate">The draft for {inv.client.company || inv.client.name} ({money(inv.total, inv.currency)}) is removed. This cannot be undone.</p>
        </Modal>
      )}
      {dialog === 'details' && <DetailsModal inv={inv} busy={busy === 'details'} onClose={() => setDialog(null)} onSave={body => run('details', () => adminInvoicesApi.update(inv._id, body), 'Invoice updated.', 'Could not save.')} />}
    </>
  );
}

function SendModal({ inv, busy, onClose, onSend }: { inv: Invoice; busy: boolean; onClose: () => void; onSend: (message: string) => void }) {
  const [message, setMessage] = useState('');
  return (
    <Modal title={inv.status === 'paid' ? 'Email the receipt' : 'Send the invoice'} width={480} onClose={onClose} mobileSheet footer={<Footer onClose={onClose} busy={busy} label="Send" onSave={() => onSend(message.trim())} />}>
      <div className="flex flex-col gap-3">
        <p className="text-[12.5px] text-charcoal">To {inv.client.email}{inv.client.cc.length ? `, cc ${inv.client.cc.join(', ')}` : ''}, with the PDF attached{inv.status === 'paid' ? '' : ' and a link to pay online'}.</p>
        {inv.status === 'draft' && <p className="text-[12px] text-slate">Sending finalizes the draft: it gets its number and can no longer be changed.</p>}
        <Textarea label="Message (optional)" rows={3} value={message} onChange={e => setMessage(e.target.value)} placeholder="e.g. As discussed, here is the invoice for the theme work." />
      </div>
    </Modal>
  );
}

function MarkPaidModal({ inv, busy, onClose, onSave }: { inv: Invoice; busy: boolean; onClose: () => void; onSave: (b: { method: string; reference?: string; paidAt?: string; note?: string }) => void }) {
  const [f, setF] = useState({ method: 'bank_transfer', reference: '', paidAt: today(), note: '' });
  return (
    <Modal title={`Mark ${inv.number} paid`} width={480} onClose={onClose} mobileSheet
      footer={<Footer onClose={onClose} busy={busy} label={`Mark ${money(inv.total, inv.currency)} paid`} onSave={() => onSave({ method: f.method, reference: f.reference.trim() || undefined, paidAt: new Date(`${f.paidAt}T12:00:00+05:00`).toISOString(), note: f.note.trim() || undefined })} />}>
      <div className="flex flex-col gap-3">
        <p className="text-[12.5px] text-slate">For money received outside the pay page: cash, a cheque, or a transfer you found in the bank.</p>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Paid by" value={f.method} onChange={e => setF({ ...f, method: e.target.value })}>
            {MANUAL_METHODS.map(m => <option key={m} value={m}>{PAID_METHOD_LABELS[m]}</option>)}
          </Select>
          <DateField label="Paid on" value={f.paidAt} max={today()} onValueChange={v => setF({ ...f, paidAt: v })} />
        </div>
        <Input label="Reference (optional)" placeholder="Transaction ID or cheque number" value={f.reference} onChange={e => setF({ ...f, reference: e.target.value })} />
        <Textarea label="Note (optional)" rows={2} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
      </div>
    </Modal>
  );
}

function ReasonModal({ title, label, action, note, required, busy, onClose, onConfirm }: { title: string; label: string; action: string; note: string; required: boolean; busy: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Modal title={title} width={460} onClose={onClose} mobileSheet
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" loading={busy} disabled={required && reason.trim().length < 3} onClick={() => onConfirm(reason.trim())}>{action}</Button></div>}>
      <div className="flex flex-col gap-3">
        <p className="text-[12.5px] text-slate">{note}</p>
        <Textarea label={label} rows={3} value={reason} onChange={e => setReason(e.target.value)} />
      </div>
    </Modal>
  );
}

/** A sent invoice keeps its client and amounts (like Stripe): only the due date and the texts can change. */
function DetailsModal({ inv, busy, onClose, onSave }: { inv: Invoice; busy: boolean; onClose: () => void; onSave: (b: { dueDate?: string; memo: string; footer: string; internalNote: string }) => void }) {
  const [f, setF] = useState({ dueDate: inv.dueDate ? inv.dueDate.slice(0, 10) : '', memo: inv.memo, footer: inv.footer, internalNote: inv.internalNote });
  return (
    <Modal title="Edit invoice details" width={520} onClose={onClose} mobileSheet
      footer={<Footer onClose={onClose} busy={busy} label="Save" onSave={() => onSave({ dueDate: f.dueDate ? new Date(`${f.dueDate}T23:59:00+05:00`).toISOString() : undefined, memo: f.memo, footer: f.footer, internalNote: f.internalNote })} />}>
      <div className="flex flex-col gap-3">
        <p className="text-[12px] text-slate">To change the client or the amounts, void this invoice and duplicate it.</p>
        <div className="w-48"><DateField label="Due date" value={f.dueDate} onValueChange={v => setF({ ...f, dueDate: v })} /></div>
        <Textarea label="Memo" rows={2} value={f.memo} onChange={e => setF({ ...f, memo: e.target.value })} />
        <Textarea label="Footer" rows={2} value={f.footer} onChange={e => setF({ ...f, footer: e.target.value })} />
        <Textarea label="Internal note" rows={2} value={f.internalNote} onChange={e => setF({ ...f, internalNote: e.target.value })} />
      </div>
    </Modal>
  );
}
