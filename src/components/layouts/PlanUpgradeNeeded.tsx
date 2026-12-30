import { useNavigate } from 'react-router-dom';
import { StatusScreen } from '@/components/comman/status/StatusScreen';

/**
 * Shown in place of a page whose feature the store's plan does not include (opened by URL, bookmark or
 * a stale link — the sidebar already hides these). Only the owner can change the plan, so staff just
 * read the message. The backend still refuses the actual calls.
 */
export function PlanUpgradeNeeded({ storeId, requiredPlan, canUpgrade }: { storeId: string; requiredPlan: string | null; canUpgrade: boolean }) {
  const navigate = useNavigate();
  const where = requiredPlan ? `It is available on the ${requiredPlan} plan and above.` : 'It is available on a higher plan.';
  return (
    <StatusScreen
      variant="inline"
      kind="plan"
      title="This feature isn’t in your plan"
      message={canUpgrade ? `${where} You will see the price before anything changes.` : `${where} Ask the store owner to upgrade the plan.`}
      primary={canUpgrade ? { label: 'See plans', onClick: () => navigate(`/store/${storeId}/plan-billing`) } : undefined}
      secondary={{ label: 'Go to dashboard', onClick: () => navigate(`/store/${storeId}/dashboard`) }}
      links={[]}
    />
  );
}
