import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { SettingsCard } from '@/components/comman/settings';
import { Badge, Button } from '@/components/comman/ui';
import { formatDate } from '@/components/comman/analytics/format';
import { INVOICE_STATUS_LABELS, money, storeServiceInvoices, type StoreServiceInvoice } from '@/api/services/customInvoices';

const tone = (i: StoreServiceInvoice): { label: string; color: 'green' | 'red' | 'yellow' | 'gray' | 'blue' } => {
  if (i.awaitingConfirmation) return { label: 'To confirm', color: 'yellow' };
  if (i.status === 'paid') return { label: 'Paid', color: 'green' };
  if (i.status === 'void') return { label: 'Void', color: 'gray' };
  if (i.overdue) return { label: 'Overdue', color: 'red' };
  return { label: INVOICE_STATUS_LABELS[i.status] ?? 'Unpaid', color: 'blue' };
};

/**
 * Settings → Plan & billing → Service invoices: what Solvexo billed this store for work beyond the plan
 * (setup, design, migration). Hidden until there is at least one; each unpaid one links to its pay page.
 */
export function ServiceInvoicesCard({ storeId }: { storeId: string }) {
  const [rows, setRows] = useState<StoreServiceInvoice[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    if (!storeId) return;
    let live = true;
    storeServiceInvoices(storeId)
      .then(r => { if (live) { setRows(r); setLoadError(''); } })
      .catch(e => { if (live) setLoadError(e instanceof Error && e.message ? e.message : 'Could not load your service invoices.'); });
    return () => { live = false; };
  }, [storeId, nonce]);

  if (loadError && !rows) {
    return (
      <SettingsCard title="Service invoices" icon={<FileText size={14} />}>
        <div role="alert" className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-error">{loadError}</p>
          <Button size="sm" variant="outline" onClick={() => setNonce(n => n + 1)}>Retry</Button>
        </div>
      </SettingsCard>
    );
  }
  if (!rows?.length) return null;
  return (
    <SettingsCard title="Service invoices" icon={<FileText size={14} />} description="Invoices from Solvexo for work beyond your plan, such as setup, design or migration.">
      <div className="flex flex-col rounded-lg border border-bone">
        {rows.map(i => {
          const t = tone(i);
          const unpaid = (i.status === 'open' || i.status === 'uncollectible') && !i.awaitingConfirmation;
          return (
            <div key={i._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-fog last:border-b-0">
              <div className="min-w-0">
                <p className="text-[12.5px] text-charcoal">{i.number} · <span className="tabular-nums">{money(i.total, i.currency)}</span>{i.summary ? ` · ${i.summary}` : ''}</p>
                <p className="text-[11px] text-slate">
                  {i.status === 'paid' && i.paidAt ? `Paid ${formatDate(i.paidAt)}` : i.dueDate && unpaid ? `Due ${formatDate(i.dueDate)}` : i.issueDate ? `Issued ${formatDate(i.issueDate)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge size="sm" color={t.color}>{t.label}</Badge>
                {i.payUrl && <a href={i.payUrl} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-brand-orange hover:underline">{unpaid ? 'Pay invoice' : 'View invoice'}</a>}
              </div>
            </div>
          );
        })}
      </div>
    </SettingsCard>
  );
}
