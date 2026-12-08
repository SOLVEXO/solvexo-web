import { CheckCircle2, Clock, QrCode, ShieldCheck } from 'lucide-react';
import { SettingsCard } from '@/components/comman/settings';
import { Badge, Button } from '@/components/comman/ui';
import { formatDate } from '@/components/comman/analytics/format';
import { formatAmount } from '@/utils/currency';
import { useToast } from '@/contexts/ToastContext';
import type { BankPayment, ReceiptTyped } from '@/api/services/planBankTransfer';
import { usePlanBankTransfer } from './usePlanBankTransfer';
import { PlanBankTransferSteps } from './PlanBankTransferSteps';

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
  const toast = useToast();
  const { data, loadError, reload, busy, actionError, start, cancel, submit } = usePlanBankTransfer(storeId || null);

  const startPayment = (planId: string) => { void start(planId); };
  const submitReceipt = async (p: BankPayment, file: File, typed: ReceiptTyped) => {
    const res = await submit(p, file, typed);
    if (res?.accepted) {
      if (res.status === 'provisional') { toast.success(`Receipt accepted. Your ${p.planName} plan is open.`); onPlanChanged(); }
      else toast.success('Receipt received. Our finance team will check it.');
    }
    return res;
  };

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
                    <p className="text-[12px] text-slate">
                      {plan.intro
                        ? `${pkr(plan.intro.amountPKR)} this month (intro offer, month ${plan.intro.month} of ${plan.intro.of}), then ${pkr(plan.monthlyPKR)} a month`
                        : `${pkr(plan.monthlyPKR)} a month`}
                    </p>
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
          <PlanBankTransferSteps
            key={open._id}
            payment={open}
            account={data.account}
            canManage={canManage}
            busy={busy}
            actionError={actionError}
            onSubmit={(file, typed) => submitReceipt(open, file, typed)}
            onCancel={() => { void cancel(open._id); }}
          />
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
