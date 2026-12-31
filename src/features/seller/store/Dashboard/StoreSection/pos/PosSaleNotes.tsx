import { Card } from '@/components/comman/ui';
import type { PosSale } from '@/api/services/posWeb';
import { flagText } from './posFlags';
import { moneyMinor } from './posFormat';

/** The sale's numbers, why it needs a look, and the exchange it is part of. */
export function SaleNotes({ sale }: { sale: PosSale }) {
  const m = (v: number) => moneyMinor(v, sale.currency, sale.currencyExponent);
  const x = sale.exchange;
  return (
    <>
      {(sale.invoice?.number || sale.provisionalNumber) && (
        <p className="m-0 text-slate">
          {sale.invoice?.number && <>Invoice {sale.invoice.number}. </>}
          {sale.provisionalNumber && <>Printed on the till as {sale.provisionalNumber}.</>}
        </p>
      )}
      {!!sale.flags?.length && (
        <Card padding="sm">
          <p className="m-0 mb-1 font-semibold">Why this sale was flagged</p>
          <ul className="m-0 flex list-disc flex-col gap-1 pl-4">{sale.flags.map((f, i) => <li key={`${f.type}-${i}`}>{flagText(f)}</li>)}</ul>
        </Card>
      )}
      {x && (
        <Card padding="sm">
          <p className="m-0 mb-1 font-semibold">Exchange</p>
          <p className="m-0">Returned {m(x.returnedMinor)} from sale {x.returnedSaleNumber ?? '-'}{x.creditNoteNumber ? ` (credit note ${x.creditNoteNumber})` : ''}, new items {m(x.newMinor)}.</p>
          <p className="m-0">{x.direction === 'customer_pays' ? `The customer paid ${m(Math.abs(x.netMinor))} more.` : x.direction === 'store_refunds' ? `The store gave back ${m(Math.abs(x.netMinor))}.` : 'Nothing to pay either way.'}</p>
        </Card>
      )}
    </>
  );
}
