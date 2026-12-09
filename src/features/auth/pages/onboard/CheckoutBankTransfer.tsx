import { useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, Landmark, Loader2 } from 'lucide-react';
import { Button } from '@/components/comman/ui/Button';
import { formatAmount } from '@/utils/currency';
import { planBankTransferApi } from '@/api/services/planBankTransfer';
import type { PlatformPlan } from '@/api/services/platformPlans';
import { PlanBankTransferSteps } from '@/features/seller/store/Dashboard/Manage/PlanBankTransferSteps';
import type { PlanBankTransferState } from '@/features/seller/store/Dashboard/Manage/usePlanBankTransfer';
import type { ONBOARDING_CHECKOUT_TEXT } from './OnboardingCheckout.text';

type CheckoutText = typeof ONBOARDING_CHECKOUT_TEXT.en;
const pkr = (n: number) => formatAmount(n, 'PKR');

function Notice({ tone, children }: { tone: 'error' | 'info'; children: React.ReactNode }) {
  return tone === 'error' ? (
    <div role="alert" className="flex items-start gap-2 rounded-lg bg-error-bg px-[14px] py-[10px] text-[12.5px] text-error">
      <AlertTriangle size={14} className="shrink-0 mt-[2px]" /> <span>{children}</span>
    </div>
  ) : (
    <div className="flex items-start gap-2 rounded-lg bg-cream px-[14px] py-[12px] text-[12.5px] text-charcoal">
      <Landmark size={14} className="shrink-0 mt-[2px] text-brand-orange" /> <span>{children}</span>
    </div>
  );
}

/**
 * The checkout's "Bank transfer" option (Pakistan stores): the same flow as Settings → Plan & billing → Pay by bank
 * transfer, for the plan picked on the checkout. Solvexo's account details and the PKR price come from Super Admin
 * (Billing → Bank transfer). A receipt that checks out opens the plan straight away (`onPaid`).
 */
export function CheckoutBankTransfer({ bt, storeId, ensureStore, plan, planName, t, onPaid }: {
  bt: PlanBankTransferState;
  /** Null while onboarding has not created the store yet: `ensureStore` creates it when the seller starts. */
  storeId: string | null;
  ensureStore?: (planId: string) => Promise<string>;
  plan: PlatformPlan;
  planName: string;
  t: CheckoutText;
  onPaid: (storeId: string) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Onboarding before the store exists: create it, then ask for the payment details in one go.
  const begin = async () => {
    if (storeId) { await bt.start(plan._id); return; }
    if (!ensureStore) return;
    setCreating(true); setCreateError('');
    try {
      const id = await ensureStore(plan._id);
      await planBankTransferApi(id).request(plan._id);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : t.bankUnavailable);
    } finally {
      setCreating(false);
    }
  };

  if (!storeId) {
    return (
      <div className="flex flex-col gap-4">
        <Notice tone="info">{t.bankIntro}</Notice>
        {createError && <Notice tone="error">{createError}</Notice>}
        <Button variant="primary" size="lg" fullWidth loading={creating} onClick={begin}>{t.bankStart}</Button>
      </div>
    );
  }

  if (bt.loadError) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3 rounded-lg bg-error-bg px-[14px] py-[10px]">
        <p className="text-[12.5px] text-error m-0">{bt.loadError}</p>
        <Button size="sm" variant="outline" onClick={bt.reload}>{t.retry}</Button>
      </div>
    );
  }
  if (!bt.data) {
    return <div className="flex items-center justify-center py-16"><Loader2 size={22} className="text-brand-orange animate-spin" /></div>;
  }
  if (!bt.data.available) return <Notice tone="info">{t.bankUnavailable}</Notice>;

  const { open, account } = bt.data;
  const offered = bt.data.plans.find(p => p.platformPlanId === plan._id);
  const price = offered?.monthlyPKR;
  const intro = offered?.intro ?? null;

  if (open?.status === 'awaiting_receipt' && open.platformPlanId === plan._id) {
    return (
      <PlanBankTransferSteps
        key={open._id}
        payment={open}
        account={account}
        canManage
        busy={bt.busy}
        actionError={bt.actionError}
        onSubmit={async (file, typed) => {
          const res = await bt.submit(open, file, typed);
          if (res?.accepted && res.status === 'provisional') onPaid(storeId);
          return res;
        }}
        onCancel={() => { void bt.cancel(open._id); }}
      />
    );
  }

  if (open?.status === 'provisional') {
    return (
      <div className="flex flex-col gap-4">
        <div role="status" className="flex items-start gap-2 rounded-lg bg-success-bg px-[14px] py-[12px]">
          <CheckCircle2 size={16} className="text-success shrink-0 mt-[1px]" />
          <p className="text-[12.5px] text-success m-0">{t.bankProvisional(open.planName)}</p>
        </div>
        <Button variant="primary" size="lg" fullWidth onClick={() => onPaid(storeId)}>
          {t.continue} <ArrowRight size={14} className="inline align-middle ms-1 rtl:-scale-x-100" />
        </Button>
      </div>
    );
  }

  if (open?.status === 'in_review') {
    return (
      <div role="status" className="flex items-start gap-2 rounded-lg bg-warning-bg/60 px-[14px] py-[12px]">
        <Clock size={16} className="text-warning shrink-0 mt-[1px]" />
        <p className="text-[12.5px] text-charcoal m-0">{t.bankInReview(open.planName, open.reference, pkr(open.amountPKR))}</p>
      </div>
    );
  }

  if (!price) return <Notice tone="info">{t.bankPlanUnavailable(planName)}</Notice>;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-bone px-[14px] py-[12px]">
        <p className="text-[20px] font-bold text-carbon m-0">{pkr(intro?.amountPKR ?? price)}</p>
        <p className="text-[12.5px] text-slate m-0">
          {intro ? t.bankAmountIntro(pkr(intro.amountPKR), planName, intro.of - intro.month + 1, pkr(price)) : t.bankAmount(pkr(price), planName)}
        </p>
      </div>
      <Notice tone="info">{t.bankIntro}</Notice>
      {open?.status === 'awaiting_receipt' && <p className="text-[12px] text-slate m-0">{t.bankOtherPlan(open.planName)}</p>}
      {bt.actionError && <Notice tone="error">{bt.actionError}</Notice>}
      <Button variant="primary" size="lg" fullWidth loading={bt.busy === `plan-${plan._id}`} disabled={bt.busy !== null} onClick={begin}>{t.bankStart}</Button>
    </div>
  );
}
