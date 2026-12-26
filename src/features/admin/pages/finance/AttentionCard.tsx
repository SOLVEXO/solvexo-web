import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/comman/ui';
import { useAdminPaymentsAttention } from '@/hooks/admin/useAdminFinance';
import { AnalyticsErrorState } from '@/components/comman/analytics/AnalyticsErrorState';
import { formatDate } from '@/components/comman/analytics/format';
import { formatMoneyCompact } from '@/utils/currency';

const BILL_STATUS: Record<string, string> = {
  payment_failed: 'Card payment failed',
  failed: 'Invoice not created',
  awaiting_payment: 'Waiting for a bank transfer',
};

function Group({ title, hint, count, children }: { title: string; hint: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <div className="border-t border-bone first:border-t-0">
      <div className="px-5 pt-3 pb-1 flex items-center gap-2">
        <p className="text-[13px] font-semibold text-charcoal">{title}</p>
        <Badge color="red">{count}</Badge>
      </div>
      <p className="px-5 text-[11px] text-slate">{hint}</p>
      <ul className="px-5 pb-3 pt-2 flex flex-col gap-1.5">{children}</ul>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <li className="text-[12px] text-charcoal flex flex-wrap gap-x-2 gap-y-0.5">{children}</li>;
}

/** Everything that needs a person today: stuck gateway payments, unpaid fee bills, failed refunds, plans past due (USD). */
export function AttentionCard() {
  const q = useAdminPaymentsAttention();
  const d = q.data;

  if (q.error) return <AnalyticsErrorState message={q.error} onRetry={q.refetch} />;
  if (q.loading || !d) return <div className="bg-white border border-bone rounded-[10px] h-[84px] animate-pulse" aria-busy="true" />;

  if (d.total === 0) {
    return (
      <div className="bg-white border border-bone rounded-[10px] px-5 py-4 flex items-center gap-2">
        <CheckCircle2 size={18} className="text-success" />
        <p className="text-[13px] text-charcoal">Nothing needs attention: no stuck payments, unpaid fee bills, failed refunds or past-due plans.</p>
      </div>
    );
  }

  const more = (shown: number, count: number) => (count > shown ? <li className="text-[11px] text-slate">and {count - shown} more</li> : null);

  return (
    <div className="bg-white border border-bone rounded-[10px]">
      <div className="px-5 pt-4 pb-3 flex items-center gap-2">
        <AlertTriangle size={18} className="text-error" />
        <div>
          <p className="text-[14px] font-bold text-charcoal">Payments needing attention</p>
          <p className="text-[12px] text-slate">{d.total} item(s). Amounts in USD.</p>
        </div>
      </div>

      <Group title="Stuck gateway payments" count={d.stuckPayments.count} hint="Still pending after 1 hour. The hourly check already asked the gateway; the buyer may have paid without an order being made.">
        {d.stuckPayments.items.map((t) => (
          <Row key={t.id}>
            <b>{t.storeName}</b><span>{t.gateway}</span>
            <span>{t.amountUSD == null ? 'amount unknown (no FX rate)' : formatMoneyCompact(t.amountUSD, 'USD')}</span>
            <span className="text-slate">{t.hoursPending} h pending{t.sellerAlerted ? ', seller told' : ''}</span>
          </Row>
        ))}
        {more(d.stuckPayments.items.length, d.stuckPayments.count)}
      </Group>

      <Group title="Unpaid fee bills" count={d.feeBills.count} hint="Transaction fees sellers owe. After 30 days their own gateways are switched off at checkout. Close them in Revenue > Transaction fee bills.">
        {d.feeBills.items.map((b) => (
          <Row key={b.id}>
            <b>{b.storeName}</b><span>{b.periodKey}</span><span>{formatMoneyCompact(b.amountUSD, 'USD')}</span>
            <span className="text-slate">{BILL_STATUS[b.status] ?? b.status}, {b.daysOld} day(s) old{b.retryCount ? `, ${b.retryCount} retries` : ''}</span>
            {b.sellerReportedPaid && <span className="text-success">seller says paid</span>}
          </Row>
        ))}
        {more(d.feeBills.items.length, d.feeBills.count)}
      </Group>

      <Group title="Failed gateway refunds" count={d.failedRefunds.count} hint="The gateway rejected a refund in the last 30 days. The seller was told to refund by hand.">
        {d.failedRefunds.items.map((r) => (
          <Row key={r.id}><b>{r.storeName}</b><span className="text-slate">{formatDate(r.at)}</span><span>{r.message}</span></Row>
        ))}
        {more(d.failedRefunds.items.length, d.failedRefunds.count)}
      </Group>

      <Group title="Plans past due or locked" count={d.plans.count} hint="Seller plan payment failed. Locked stores cannot sell.">
        {d.plans.items.map((p) => (
          <Row key={p.id}>
            <b>{p.storeName}</b><Badge color={p.status === 'locked' ? 'red' : 'yellow'}>{p.status === 'locked' ? 'Locked' : 'Past due'}</Badge>
            <span>{formatMoneyCompact(p.amountUSD, 'USD')}</span>
            {p.since && <span className="text-slate">since {formatDate(p.since)}</span>}
            {p.lastError && <span className="text-slate">{p.lastError}</span>}
          </Row>
        ))}
        {more(d.plans.items.length, d.plans.count)}
      </Group>
    </div>
  );
}
