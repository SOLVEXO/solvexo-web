import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import { EmptyState, TabBar } from '@/components/comman/ui';
import { can } from '@/hooks/auth/useCan';
import { TokenStorage } from '@/api/services/auth';
import { apiBookAccounts, apiBookSettings, type BookAccount, type BookSettings } from '@/api/services/books';
import { AccountsTab, AssetsTab, ExpensesTab, JournalTab, OverviewTab, ReportsTab, SetupPanel } from './BooksTabs';

type TabId = 'overview' | 'journal' | 'expenses' | 'assets' | 'reports' | 'accounts';
const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' }, { id: 'reports', label: 'Reports' }, { id: 'journal', label: 'Journal' },
  { id: 'expenses', label: 'Expenses' }, { id: 'assets', label: 'Fixed assets' }, { id: 'accounts', label: 'Chart of accounts' },
];

/** Super Admin → Company books: Solvexo's own double-entry books in PKR. */
export function AdminBooks() {
  const [params, setParams] = useSearchParams();
  const [settings, setSettings] = useState<BookSettings | null>(null);
  const [accounts, setAccounts] = useState<BookAccount[]>([]);
  const [failed, setFailed] = useState(false);
  const canManage = can('books.manage');
  const isOwner = !TokenStorage.getUser<{ teamAdmin?: boolean }>()?.teamAdmin;
  const load = useCallback(() => {
    Promise.all([apiBookSettings(), apiBookAccounts()])
      .then(([s, a]) => { setSettings(s.data); setAccounts(a.data); setFailed(false); })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  const wanted = (params.get('tab') as TabId) || 'overview';
  const tab = TABS.some(t => t.id === wanted) ? wanted : 'overview';
  const ready = !!settings?.ready;
  return (
    <>
      <AdminPageHeader title="Company books" subtitle="Solvexo’s own accounts in PKR: profit and loss, balance sheet, ledgers, expenses and assets." icon={<BookOpen size={18} />} />
      {ready && (
        <div className="px-4 sm:px-7 pt-2">
          <TabBar tabs={TABS} active={tab} onChange={id => setParams(id === 'overview' ? {} : { tab: id }, { replace: true })} />
        </div>
      )}
      <div className="px-4 sm:px-7 py-5">
        {!settings && !failed && <div className="h-48 rounded-xl bg-cream animate-pulse" />}
        {failed && <EmptyState icon={<BookOpen size={28} className="text-slate/50" />} title="Could not load the books" description="Check your connection and try again." action={{ label: 'Try again', onClick: load }} />}
        {settings && !ready && <SetupPanel accounts={accounts.length ? accounts : DEFAULT_SETUP_ACCOUNTS} canManage={canManage} onDone={load} />}
        {ready && tab === 'overview' && <OverviewTab settings={settings!} canManage={canManage} isOwner={isOwner} onChanged={load} />}
        {ready && tab === 'reports' && <ReportsTab accounts={accounts} />}
        {ready && tab === 'journal' && <JournalTab accounts={accounts} canManage={canManage} />}
        {ready && tab === 'expenses' && <ExpensesTab accounts={accounts} canManage={canManage} />}
        {ready && tab === 'assets' && <AssetsTab canManage={canManage} />}
        {ready && tab === 'accounts' && <AccountsTab accounts={accounts} canManage={canManage} onChanged={load} />}
      </div>
    </>
  );
}

/** Before setup the chart is not seeded yet: the opening-balance accounts people usually need. */
const DEFAULT_SETUP_ACCOUNTS: BookAccount[] = [
  ['bank', '1010', 'Bank account', 'asset'], ['cash', '1000', 'Cash in hand', 'asset'], ['wallet', '1020', 'JazzCash / Easypaisa', 'asset'],
  ['gateway_clearing', '1030', 'Card payments not yet in the bank (Stripe)', 'asset'], ['receivables', '1100', 'Subscribers owe us', 'asset'],
  ['employee_advances', '1200', 'Staff advances and loans', 'asset'], ['fixed_assets', '1500', 'Fixed assets (cost)', 'asset'],
  ['accumulated_depreciation', '1590', 'Accumulated depreciation', 'asset'], ['payables', '2000', 'Suppliers we owe', 'liability'],
  ['salaries_payable', '2100', 'Salaries payable', 'liability'], ['loans_payable', '2500', 'Loans', 'liability'], ['owner_capital', '3000', "Owner's capital", 'equity'],
].map(([key, code, name, type]) => ({ key, code, name, type: type as BookAccount['type'], group: '', system: true, archived: false }));
