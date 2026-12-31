import { useState } from 'react';
import { Badge, Button, Table } from '@/components/comman/ui';
import type { TableColumn } from '@/components/comman/ui/Table';
import { useToast } from '@/contexts/ToastContext';
import { posStore, type PosFiscalIssue, type PosPriceDifferenceRow } from '@/api/services/posStore';
import { Confirm, ErrorLine } from './posCommon';
import { useApi, usePage } from './posHooks';
import { dayStartIso, errText, money, moneyMinor, when } from './posFormat';
import { useOwnerPosFeatures } from './posCaps';

/** Owner only: accounting export, price differences and documents the tax authority did not accept, for the chosen days. */
export function PosOwnerReports({ storeId, from, to }: { storeId: string; from: string; to: string }) {
  const { owner, has } = useOwnerPosFeatures();
  if (!owner) return null;
  return (
    <>
      {has('integrations') && <AccountingExport storeId={storeId} from={from} to={to} />}
      {has('priceDifferences') && <PriceDifferences storeId={storeId} from={from} to={to} />}
      {has('fiscalIssues') && <FiscalIssues storeId={storeId} />}
    </>
  );
}

function AccountingExport({ storeId, from, to }: { storeId: string; from: string; to: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await posStore.accountingExport(storeId, from, to));
      const a = document.createElement('a'); a.href = url; a.download = `accounting-${from}-to-${to}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { toast.error(errText(e)); } finally { setBusy(false); }
  }
  return (
    <section className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="m-0 text-[14px] font-semibold text-carbon">Accounting export</h3><p className="m-0 text-[12px] text-slate">Invoices, credit notes, expenses and supplier payments of the chosen days, as CSV.</p></div>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void download()}>{busy ? 'Preparing...' : 'Download accounting file'}</Button>
    </section>
  );
}

function PriceDifferences({ storeId, from, to }: { storeId: string; from: string; to: string }) {
  const [alertOnly, setAlertOnly] = useState(false);
  const { page, setPage } = usePage(`${from}|${to}|${alertOnly}`);
  const { data, error, loading, reload } = useApi(
    () => posStore.priceDifferences(storeId, { from: dayStartIso(from), to: dayStartIso(to, true), page, limit: 20, ...(alertOnly ? { alertOnly: true } : {}) }),
    `price-diff:${storeId}:${from}:${to}:${alertOnly}:${page}`,
  );
  const m = (r: PosPriceDifferenceRow, v: number | undefined) => (v == null ? '-' : moneyMinor(v, r.currency, r.currencyExponent ?? 2));
  const columns: TableColumn<PosPriceDifferenceRow>[] = [
    { key: 'n', header: 'Sale', render: (r) => <span className="font-semibold">{r.saleNumber}</span> },
    { key: 'd', header: 'Date', render: (r) => when(r.createdAt) },
    { key: 'c', header: 'Cashier', render: (r) => r.employeeName ?? '-' },
    { key: 't', header: 'Total', align: 'right', render: (r) => money(r.total, r.currency, r.currencyExponent ?? 2) },
    { key: 'p', header: 'Price difference', align: 'right', render: (r) => m(r, r.priceDifference?.differenceMinor) },
    { key: 'b', header: 'Offer below cost', align: 'right', render: (r) => m(r, r.promotionBelowCost?.totalBelowByMinor) },
    { key: 'a', header: 'Alert', render: (r) => (r.priceDifference?.alert || r.promotionBelowCost ? <Badge color="yellow">Over your limit</Badge> : '-') },
  ];
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="m-0 text-[14px] font-semibold text-carbon">Price differences</h3>
        <label className="flex items-center gap-2 text-[13px] text-carbon"><input type="checkbox" className="accent-brand-orange" checked={alertOnly} onChange={(e) => setAlertOnly(e.target.checked)} /> Alerts only</label>
      </div>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosPriceDifferenceRow> columns={columns} data={data?.sales ?? []} keyExtractor={(r) => r._id} loading={loading}
          pagination={{ page, total: data?.pagination.total ?? 0, perPage: 20, onChange: setPage, label: 'sales' }}
          emptyState={{ title: 'No price differences', description: 'Every sale of these days matched your prices.' }} />
      )}
    </section>
  );
}

function FiscalIssues({ storeId }: { storeId: string }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi(() => posStore.fiscalIssues(storeId), `fiscal:${storeId}`);
  const [retry, setRetry] = useState<PosFiscalIssue | null>(null);
  const columns: TableColumn<PosFiscalIssue>[] = [
    { key: 'n', header: 'Document', render: (i) => <span className="font-semibold">{i.documentType === 'invoice' ? 'Invoice' : 'Credit note'} {i.documentNumber ?? ''}</span> },
    { key: 'm', header: 'Problem', render: (i) => i.message ?? i.status },
    { key: 'a', header: 'Tries', align: 'right', render: (i) => i.attempts },
    { key: 'w', header: 'Last try', render: (i) => when(i.lastAttemptAt) },
    { key: 'x', header: 'Actions', render: (i) => (i.retryable ? <Button size="xs" variant="outline" onClick={() => setRetry(i)}>Send again</Button> : null) },
  ];
  return (
    <section>
      <h3 className="m-0 mb-2 text-[14px] font-semibold text-carbon">Fiscal invoice problems (last 30 days)</h3>
      {error ? <ErrorLine message={error} onRetry={reload} /> : (
        <Table<PosFiscalIssue> columns={columns} data={data?.items ?? []} keyExtractor={(i) => `${i.documentType}:${i.documentId}`} loading={loading}
          emptyState={{ title: 'No problems', description: 'Every fiscal document went through, or fiscal invoices are off.' }} />
      )}
      {retry && <Confirm title="Send this document again?" text="Check the problem first. One new attempt is made and recorded in the audit log." confirmLabel="Send again" danger={false} onClose={() => setRetry(null)}
        onConfirm={async () => { await posStore.retryFiscal(storeId, retry.documentType, retry.documentId); toast.success('Sent again'); reload(); }} />}
    </section>
  );
}
