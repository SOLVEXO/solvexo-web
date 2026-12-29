import { useState } from 'react';
import { apiLogoutAll } from '@/api/services/auth';
import { errorMessage } from '@/api/errorMessage';
import { useToast } from '@/contexts/ToastContext';
import { useLogout } from './useLogout';

/**
 * "Log out of all devices", headless: every screen draws its own button. The first press arms it (show the confirm
 * label), the second ends every session. If the server does not answer, nothing is cleared and the error is shown.
 */
export function useLogoutAll() {
  const logout = useLogout();
  const toast = useToast();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const press = async (redirectTo: string = '/') => {
    if (busy) return;
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    try {
      await apiLogoutAll();
      await logout(redirectTo);
    } catch (e) {
      toast.error(errorMessage(e));
      setArmed(false);
      setBusy(false);
    }
  };
  return { armed, busy, press };
}
