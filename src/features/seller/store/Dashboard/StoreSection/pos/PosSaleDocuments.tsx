import { posWeb } from '@/api/services/posWeb';
import { ErrorLine } from './posCommon';
import { useApi } from './posHooks';
import { moneyMinor, when } from './posFormat';

const prints = (n: number) => (n > 0 ? `reprinted ${n} time${n === 1 ? '' : 's'}` : 'no reprint');

/** The documents behind a sale: its invoice, the credit notes of returns, and how often each was printed again. */
export function SaleDocuments({ storeId, saleId, currency, exponent }: { storeId: string; saleId: string; currency: string; exponent: number }) {
  const { data, error, reload } = useApi(() => posWeb.saleDocuments(storeId, saleId), `sale-docs:${storeId}:${saleId}`);
  if (error) return <ErrorLine message={error} onRetry={reload} />;
  if (!data) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[12px] text-slate">
      <li>Receipt: {prints(data.receiptReprintCount)}</li>
      {data.invoice && <li>Invoice {data.invoice.number}: {prints(data.invoice.reprintCount)}</li>}
      {data.creditNotes.map((c) => <li key={c._id}>Credit note {c.number} ({moneyMinor(c.totalMinor, currency, exponent)}, {when(c.createdAt)}): {prints(c.reprintCount)}</li>)}
    </ul>
  );
}
