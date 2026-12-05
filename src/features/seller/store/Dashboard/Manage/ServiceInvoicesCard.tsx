import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { SettingsCard } from '@/components/comman/settings';
import { Badge, Button } from '@/components/comman/ui';
import { formatDate } from '@/components/comman/analytics/format';
import { INVOICE_STATUS_LABELS, money, storeServiceInvoices, type StoreServiceInvoice } from '@/api/services/customInvoices';

const tone = (i: StoreServiceInvoice): { label: string; color: 'green' | 'red' | 'yellow' | 'gray' | 'blue' } => {
  if (i.awaitingConfirmation) return { label: 'Being confirmed', color: 'blue' };
  if (i.status === 'paid') return { label: 'Paid', color: 'green' };
  if (i.status === 'void') return { label: 'Cancelled', color: 'gray' };
  if (i.overdue) return { label: 'Overdue', color: 'red' };
  return { label: INVOICE_STATUS_LABELS[i.status] ?? 'Unpaid', color: 'yellow' };
};

/**
 * Settings → Plan & billing → Service invoices: what Solvexo billed this store for work beyond the plan
 * (setup, design, migration). Hidden until there is at least one; each unpaid one links to its pay page.
 */
export function ServiceInvoicesCard({ storeId }: { storeId: string }) {
  const [rows, setRows] = useState<StoreServiceInvoice[] | null>(null);
  useEffect(() => {
    if (!storeId) return;
    let live = true;
    storeServiceInvoices(storeId).then(r => { if (live) setRows(r); }).catch(() => { if (live) setRows([]); });
    return () => { live = false; };
  }, [storeId]);

  if (!rows?.length) return null;
  return (
    <SettingsCard title="Service invoices" icon={<FileText size={14} />} description="Invoices from Solvexo for work beyond your plan, such as setup, design or migration.">
      <ul className="m-0 p-0 list-none flex flex-col divide-y divide-bone">
        {rows.map(i => {
          const t = tone(i);
          const unpaid = (i.status === 'open' || i.status === 'uncollectible') && !i.awaitingConfirmation;
          return (
            <li key={i._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 text-[13px] font-semibold text-charcoal tabular-nums">{money(i.total, i.currency)} <Badge size="sm" color={t.color}>{t.label}</Badge></p>
                <p className="m-0 text-[11.5px] text-slate truncate">
                  {i.number}{i.summary ? ` · ${i.summary}` : ''}{i.status === 'paid' && i.paidAt ? ` · paid ${formatDate(i.paidAt)}` : i.dueDate && unpaid ? ` · due ${formatDate(i.dueDate)}` : ''}
                </p>
              </div>
              {i.payUrl && (
                <a href={i.payUrl} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant={unpaid ? 'primary' : 'outline'}>{unpaid ? 'Pay' : 'View'}</Button>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </SettingsCard>
  );
}
