import { useLocation, useNavigate } from 'react-router-dom';
import { StatusScreen } from './StatusScreen';

/** A dashboard session that ran out lands on a sign-in page with `expired=1` (see api/client.ts): say why, then show the form. */
export function SessionEndedGate() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  const onSignIn = /^\/(?:[a-z]{2}\/)?(login|admin\/login|staff-login\/[^/]+)\/?$/.test(pathname);
  if (!onSignIn || params.get('expired') !== '1') return null;

  const dismiss = () => {
    params.delete('expired');
    const rest = params.toString();
    navigate({ pathname, search: rest ? `?${rest}` : '' }, { replace: true });
  };

  return <StatusScreen kind="session" primary={{ label: 'Sign in', onClick: dismiss }} links={[]} />;
}
