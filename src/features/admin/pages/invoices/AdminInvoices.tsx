import { useSearchParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import { TabBar } from '@/components/comman/ui';
import { usePageTitle } from '@/hooks/usePageTitle';
import { InvoicesTab } from './InvoicesTab';
import { RecurringTab } from './RecurringTab';
import { ClientsTab } from './ClientsTab';
import { ServicesTab } from './ServicesTab';
import { InvoiceSettingsTab } from './InvoiceSettingsTab';

type TabId = 'invoices' | 'recurring' | 'clients' | 'services' | 'settings';
const TABS: { id: TabId; label: string }[] = [
  { id: 'invoices', label: 'Invoices' }, { id: 'recurring', label: 'Recurring' }, { id: 'clients', label: 'Clients' },
  { id: 'services', label: 'Saved services' }, { id: 'settings', label: 'Settings' },
];

/** Super Admin → Invoices: invoices for services beyond the plan, to Solvexo stores and outside clients. */
export function AdminInvoices() {
  usePageTitle('Invoices');
  const [params, setParams] = useSearchParams();
  const wanted = (params.get('tab') as TabId) || 'invoices';
  const tab = TABS.some(t => t.id === wanted) ? wanted : 'invoices';
  const clientId = params.get('client');
  return (
    <>
      <AdminPageHeader title="Invoices" subtitle="Bill stores and outside clients for extra services: one-off or recurring, in USD or PKR, paid by card or bank transfer." icon={<FileText size={18} />} />
      <div className="px-4 sm:px-7 pt-2">
        <TabBar tabs={TABS} active={tab} onChange={id => setParams(id === 'invoices' ? {} : { tab: id }, { replace: true })} />
      </div>
      <div className="px-4 sm:px-7 py-5">
        {tab === 'invoices' && <InvoicesTab clientId={clientId} onClearClient={() => setParams({}, { replace: true })} />}
        {tab === 'recurring' && <RecurringTab />}
        {tab === 'clients' && <ClientsTab onOpenInvoices={id => setParams({ client: id }, { replace: true })} />}
        {tab === 'services' && <ServicesTab />}
        {tab === 'settings' && <InvoiceSettingsTab />}
      </div>
    </>
  );
}
