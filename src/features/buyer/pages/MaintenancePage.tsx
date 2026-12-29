import { usePageTitle } from '@/hooks/usePageTitle';
import { StatusScreen } from '@/components/comman/status/StatusScreen';

/** Shown when the backend returns a maintenance-mode 503 (see client.ts).
 * Admin routes stay reachable so an admin can log in and turn it back off. */
export function MaintenancePage() {
  usePageTitle('Under Maintenance');
  return (
    <StatusScreen
      kind="maintenance"
      primary={{ label: 'Check again', onClick: () => window.location.reload() }}
      links={[]}
    />
  );
}
