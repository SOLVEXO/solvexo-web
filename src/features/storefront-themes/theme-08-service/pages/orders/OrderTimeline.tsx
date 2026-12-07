import { Check } from 'lucide-react';
import { svcTheme as t } from '../../theme.config';
import { ts } from '@/utils/tStatic';
import type { OrderDetail } from '@/api/services/orders';
import { buildOrderTimeline } from '../../../orderUi';

/** Ordered -> Paid -> Shipped -> Delivered (or pickup / cancelled variants) as numbered circles joined by a line; done steps are lime. */
export function OrderTimeline({ order }: { order: OrderDetail }) {
  const steps = buildOrderTimeline(order);
  const cancelled = order.orderStatus === 'cancelled';
  return (
    <ol aria-label={ts('orders.statusAria', 'Order status')} className="sv-tl m-0 grid list-none p-0" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, i) => {
        const bad = cancelled && i === steps.length - 1;
        return (
          <li key={step.label} aria-current={step.done && !steps[i + 1]?.done ? 'step' : undefined} className="sv-tl-step min-w-0" data-done={step.done ? 'true' : undefined} data-bad={bad ? 'true' : undefined}>
            <span aria-hidden className="sv-tl-dot">{step.done ? <Check size={15} /> : i + 1}</span>
            <p className="m-0 mt-2 text-[13px] font-bold leading-tight" style={{ color: bad ? t.colors.danger : step.done ? t.colors.ink : t.colors.inkMuted }}>
              {step.label}<span className="sr-only">{step.done ? ` (${ts('pg.word_done', 'done')})` : ` (${ts('pg.not_yet', 'not yet')})`}</span>
            </p>
            {step.date && <p className="m-0 mt-0.5 text-xs" style={{ color: t.colors.inkMuted }}>{step.date}</p>}
          </li>
        );
      })}
    </ol>
  );
}
