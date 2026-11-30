import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { AdminPageHeader } from '@/components/comman/ui/AdminPageHeader';
import { EmptyState, TabBar } from '@/components/comman/ui';
import { apiPayrollMe, apiPayrollStaff, type MyPay } from '@/api/services/payroll';
import { can } from '@/hooks/auth/useCan';
import { ClaimsList, LeaveList, MyPayTab } from './PayrollSelfTabs';
import { CountsTab, OverviewTab, PeopleTab, PlansTab, SettingsTab } from './PayrollTeamTabs';
import { AdvancesTab, RunsTab } from './PayrollRunTabs';

type TabId = 'mine' | 'overview' | 'runs' | 'claims' | 'leave' | 'counts' | 'people' | 'plans' | 'advances' | 'settings';

/**
 * Super Admin → People & Payroll, for Solvexo's own team.
 * Everyone sees My pay. Team managers also get their team's month, claims, leave and counts (incentives only);
 * finance (payroll permission) and the owner get everything, including pay profiles, plans and settings.
 */
export function AdminPayroll() {
  const [params, setParams] = useSearchParams();
  const [me, setMe] = useState<MyPay | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    apiPayrollMe().then(r => { setMe(r.data); setFailed(false); }).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  // Known before the page loads (the role's permissions), so the header and tabs do not change once it does.
  const isFinance = me ? me.isFinance : can('payroll.manage');
  const team = isFinance || !!me?.isManager;
  const tabs: { id: TabId; label: string }[] = [
    { id: 'mine', label: 'My pay' },
    ...(team ? [{ id: 'overview' as const, label: isFinance ? 'This month' : 'My team' }, { id: 'runs' as const, label: 'Payroll runs' }, { id: 'claims' as const, label: 'Claims' }, { id: 'leave' as const, label: 'Leave' }, { id: 'counts' as const, label: 'Counts & scores' }] : []),
    ...(isFinance ? [{ id: 'people' as const, label: 'People' }, { id: 'plans' as const, label: 'Incentive plans' }, { id: 'advances' as const, label: 'Advances & loans' }, { id: 'settings' as const, label: 'Settings' }] : []),
  ];
  const wanted = (params.get('tab') as TabId) || 'mine';
  const tab = tabs.some(t => t.id === wanted) ? wanted : 'mine';
  const go = (id: string) => setParams(id === 'mine' ? {} : { tab: id }, { replace: true });

  return (
    <>
      <AdminPageHeader title="People & Payroll" subtitle={isFinance ? 'Salaries, commission, incentives, claims and leave for the whole team.' : 'Your pay, commission, claims and leave.'} icon={<Wallet size={18} />} />
      <div className="px-4 sm:px-7 pt-2">
        <TabBar tabs={tabs} active={tab} onChange={go} />
      </div>
      <div className="px-4 sm:px-7 py-5">
        {!me && !failed && <div className="h-48 rounded-xl bg-cream animate-pulse"/>}
        {failed && <EmptyState icon={<Wallet size={28} className="text-slate/50" />} title="Could not load payroll" description="Check your connection and try again." action={{ label: 'Try again', onClick: load }} />}
        {me && tab === 'mine' && <MyPayTab me={me} onChanged={load} />}
        {me && tab === 'overview' && <OverviewTab isFinance={isFinance} onGo={go} />}
        {me && tab === 'runs' && <RunsTab isFinance={isFinance} isOwner={!!me.isOwner} onTaxSettings={() => go('settings')} />}
        {me && tab === 'claims' && <ClaimsList scope="team" meId={me.profile.adminId} />}
        {me && tab === 'leave' && <TeamLeave me={me} />}
        {me && tab === 'counts' && <CountsTab meId={me.profile.adminId} />}
        {me && tab === 'people' && <PeopleTab />}
        {me && tab === 'plans' && <PlansTab />}
        {me && tab === 'advances' && <AdvancesTab isFinance meId={me.profile.adminId} />}
        {me && tab === 'settings' && <SettingsTab onSaved={load} />}
      </div>
    </>
  );
}

/** Team leave, with "Record leave" for the people this person manages (finance: everyone on payroll). */
function TeamLeave({ me }: { me: MyPay }) {
  const [people, setPeople] = useState<{ adminId: string; name: string }[] | undefined>(undefined);
  useEffect(() => {
    apiPayrollStaff()
      .then(r => setPeople(r.data.filter(s => s.hasProfile && s.active && s.adminId !== me.profile.adminId).map(s => ({ adminId: s.adminId, name: s.name }))))
      .catch(() => setPeople(undefined));
  }, [me.profile.adminId]);
  return <LeaveList scope="team" meId={me.profile.adminId} types={me.leaveTypes} people={people} />;
}
