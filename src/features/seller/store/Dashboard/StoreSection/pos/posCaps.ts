import { posStore } from '@/api/services/posStore';
import { isStaffSession } from '@/hooks/auth/useCan';
import { useApi } from './posHooks';

/**
 * The owner-only POS features this backend has. `has()` is false for staff (those routes are seller-only) and until the
 * capability list has arrived, so nothing is offered that the server would refuse.
 */
export function useOwnerPosFeatures() {
  const owner = !isStaffSession();
  const { data } = useApi(() => posStore.capabilities(), 'pos-capabilities', owner);
  return { owner, has: (feature: string) => owner && !!data?.includes(feature) };
}
