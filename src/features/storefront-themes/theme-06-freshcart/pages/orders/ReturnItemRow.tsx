import { useState } from 'react';
import { ts } from '@/utils/tStatic';
import { Check, Package, X } from 'lucide-react';
import { apiRequestReturn, type OrderLineItem } from '@/api/services/orders';
import { freshcartTheme as t } from '../../theme.config';
import { Field, Notice, PillButton, SelectInput, TextArea } from '../../ui/freshcartForm';
import { buyerReturnText, returnNextStepHint } from '../../../returnText';
import { ExchangeItemLink, ReturnProgress } from './OrderExtras';

/** One returnable line: status / progress when a return exists, otherwise a "Request return" form. */
export function ReturnItemRow({ orderId, item }: { orderId: string; item: OrderLineItem }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [quantity, setQuantity] = useState(item.quantity);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const stored = item.returnStatus ?? 'none';
  const status = stored === 'none' && submitted ? 'requested' : stored;
  const hasReturn = status !== 'none';
  const hint = returnNextStepHint(status);
  const label = item.returnLabel?.labelUrl && /^https?:\/\//i.test(item.returnLabel.labelUrl) ? item.returnLabel : null;

  const submit = async () => {
    if (!reason.trim()) { setFieldError(ts('returns.err.describe', 'Please describe the issue.')); return; }
    setFieldError(''); setSubmitError(''); setSubmitting(true);
    try {
      await apiRequestReturn(orderId, { reason: reason.trim(), itemIds: [item.itemId], quantities: { [item.itemId]: quantity } });
      setSubmitted(true); setOpen(false); setReason('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : ts('pg.we_could_not_submit_your_return_request', 'We could not submit your return request.'));
    } finally { setSubmitting(false); }
  };

  return (
    <li className="py-4" style={{ borderTop: `1px solid ${t.colors.border}` }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center overflow-hidden" style={{ background: t.colors.bgAlt, borderRadius: t.fieldRadiusPx }}>
            {item.image ? <img src={item.image} alt="" className="size-full object-cover" /> : <Package size={18} style={{ color: t.colors.inkMuted }} aria-hidden />}
          </span>
          <div className="min-w-0">
            <p className="m-0 truncate text-[15px] font-medium">{item.name}</p>
            <p className="m-0 text-[13px]" style={{ color: t.colors.inkMuted }}>{ts('pg.quantity_quantity', 'Quantity {{quantity}}', { quantity: item.quantity })}{hasReturn && (item.returnQuantity ?? (submitted ? quantity : item.quantity)) < item.quantity && ` · ${ts('returns.partOf', 'Returning {{qty}} of {{total}}', { qty: item.returnQuantity ?? quantity, total: item.quantity })}`}</p>
          </div>
        </div>
        {hasReturn ? (
          <span className="inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: status === 'rejected' ? t.colors.danger : t.colors.success }}>{status === 'rejected' ? <X size={15} aria-hidden /> : <Check size={15} aria-hidden />}{buyerReturnText(status)}</span>
        ) : (
          <PillButton variant="outline" aria-expanded={open} onClick={() => { setOpen(o => !o); setFieldError(''); setSubmitError(''); }}>{open ? ts('common.cancel', 'Cancel') : ts('pg.request_return', 'Request return')}</PillButton>
        )}
      </div>

      {item.exchangeOrderId && <div className="mt-2.5"><ExchangeItemLink orderId={item.exchangeOrderId} orderNumber={item.exchangeOrderNumber} /></div>}
      <ReturnProgress status={status} rejectReason={item.returnRejectReason} />
      {hint && <p className="m-0 mt-2 text-[13px]" style={{ color: t.colors.inkMuted }}>{hint}</p>}
      {label && status === 'approved' && (
        <div className="mt-3 rounded-[var(--lb-card-r)] p-3.5" style={{ background: t.colors.bgAlt }}>
          <a href={label.labelUrl ?? undefined} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline" style={{ color: t.colors.ink }}>{ts('pg.download_return_label', 'Download return label')}</a>
          {(label.carrier || label.trackingNumber) && <p className="m-0 mt-1 text-[13px]" style={{ color: t.colors.inkMuted }}>{[label.carrier, label.trackingNumber].filter(Boolean).join(' · ')}</p>}
        </div>
      )}

      {open && (
        <form className="mt-4 flex flex-col gap-3" onSubmit={e => { e.preventDefault(); void submit(); }} noValidate>
          {item.quantity > 1 && (
            <Field label={ts('returns.howMany', 'Quantity to return')}>
              {p => (
                <SelectInput {...p} value={quantity} onChange={e => setQuantity(Number(e.target.value))}>
                  {Array.from({ length: item.quantity }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                </SelectInput>
              )}
            </Field>
          )}
          <Field label={ts('pg.what_went_wrong', 'What went wrong?')} error={fieldError} required>
            {p => <TextArea {...p} value={reason} onChange={e => setReason(e.target.value)} rows={3} placeholder={ts('pg.describe_the_issue_for_example_damaged_o', 'Describe the issue, for example damaged or wrong item')} />}
          </Field>
          {submitError && <Notice tone="error">{submitError}</Notice>}
          <div><PillButton type="submit" loading={submitting}>{ts('pg.submit_request', 'Submit request')}</PillButton></div>
        </form>
      )}
    </li>
  );
}
