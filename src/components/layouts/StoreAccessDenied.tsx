import { useNavigate } from 'react-router-dom';
import { TokenStorage } from '@/api/services/auth';
import { useLogout } from '@/hooks/auth/useLogout';
import { usePageTitle } from '@/hooks/usePageTitle';
import { StatusScreen } from '@/components/comman/status/StatusScreen';

/**
 * Standalone page at `/access-denied?store=<id>`. A signed-in account that
 * opens a store it does not own (or work for) is sent here by
 * `StoreWorkspaceProvider`, so the URL itself shows the wrong store was hit and
 * none of that store's workspace is rendered. The backend stays the real
 * enforcement; this is the matching UX.
 */
export function StoreAccessDenied() {
  usePageTitle('Access restricted');
  const navigate = useNavigate();
  const logout = useLogout();
  const me = TokenStorage.getUser<{ name?: string; email?: string }>();
  const who = me?.email || me?.name || null;
  const signedIn = who ? ` You are signed in as ${who}.` : '';

  return (
    <StatusScreen
      kind="noAccess"
      label="Access restricted"
      title="You don’t have access to this store"
      message={`This store belongs to a different account. Ask its owner to invite you, or sign in with the account that has access.${signedIn}`}
      primary={{ label: 'Go to my stores', onClick: () => navigate('/seller', { replace: true }) }}
      secondary={{ label: 'Use another account', onClick: () => void logout('/login') }}
      links={[]}
    />
  );
}

export default StoreAccessDenied;
