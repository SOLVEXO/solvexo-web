import { Modal } from '@/components/comman/ui/Modal';
import { posWeb } from '@/api/services/posWeb';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { money, moneyMinor } from './posFormat';

/** The drawer of one shift, line by line. Gift card cash has its own line: it is in the drawer but is not a sale of goods. */
export function ShiftReport({ storeId, sessionId, title, onClose }: { storeId: string; sessionId: string; title: string; onClose: () => void }) {
  const { data, error, loading, reload } = useApi(() => posWeb.shiftReport(storeId, sessionId), `shift-report:${storeId}:${sessionId}`);
  const cur = data?.currency; const exp = data?.currencyExponent ?? 2;
  const s = data?.summary; const c = s?.cashFlow;
  const line = (label: string, value: string, strong = false) => <li key={label} className={`flex justify-between gap-3 ${strong ? 'font-semibold' : ''}`}><span>{label}</span><span>{value}</span></li>;
  return (
    <Modal title={`Shift report: ${title}`} onClose={onClose} width={480}>
      {error ? <ErrorLine message={error} onRetry={reload} /> : loading || !s || !c ? <p className="m-0 text-[13px] text-slate">Loading...</p> : (
        <div className="flex flex-col gap-4 text-[13px] text-carbon">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {line('Opening cash', money(c.openingCash, cur, exp))}
            {line('Cash sales', money(c.cashSales, cur, exp))}
            {line('Gift card cash', money(c.giftCardCash, cur, exp))}
            {line('Cash in', money(c.cashIn, cur, exp))}
            {line('Cash out', money(c.cashOut, cur, exp))}
            {line('Expected in drawer', money(c.expectedCash, cur, exp), true)}
            {c.closingCash != null && line('Counted', money(c.closingCash, cur, exp))}
            {c.closingCash != null && line('Difference', money(c.cashDifference, cur, exp), true)}
          </ul>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {Object.entries(s.byPaymentMethod).filter(([, v]) => v.count > 0).map(([m, v]) => line(m === 'exchange_credit' ? 'Exchange credit (not cash)' : `Paid by ${m.replace(/_/g, ' ')} (${v.count})`, money(v.total, cur, exp)))}
            {!!s.cardExternalTerminal?.count && line(`of which on a separate card machine (${s.cardExternalTerminal.count})`, moneyMinor(s.cardExternalTerminal.totalMinor, cur, exp))}
            {line('Refunds', money(s.refundsTotal, cur, exp))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
