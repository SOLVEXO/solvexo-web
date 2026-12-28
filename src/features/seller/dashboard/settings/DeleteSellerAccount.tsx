import { useCallback, useEffect, useState } from 'react';
import {
  apiAccountDeletionStatus, apiCancelAccountDeletion, apiConfirmDeletionCode, apiEmailDeletionCode,
  apiRequestAccountDeletion, type AccountDeletionStatus,
} from '@/api/services/accountDeletion';
import { Button, Modal } from '@/components/comman/ui';

const inputClass = 'w-full mt-3 px-3 py-2 border border-bone rounded-lg text-[14px]';
const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Account settings → Delete account. `onDeleted` runs after the deletion is scheduled (the session is over). */
export function DeleteSellerAccount({ email, onDeleted }: { email: string; onDeleted: () => void }) {
  const [status, setStatus] = useState<AccountDeletionStatus | null>(null);
  const [loadError, setLoadError] = useState('');
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    apiAccountDeletionStatus()
      .then(res => { setStatus(res.data); setLoadError(''); })
      .catch(err => setLoadError(messageOf(err, 'Could not load your account status.')));
  }, []);

  useEffect(() => { load(); }, [load]);

  const run = async (action: () => Promise<unknown>, after: () => void, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      after();
    } catch (err) {
      setError(messageOf(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const close = () => { setOpen(false); setPassword(''); setCode(''); setCodeSent(false); setError(''); };

  if (loadError) {
    return (
      <div className="mt-4">
        <p role="alert" className="text-[13px] text-error mb-2">{loadError}</p>
        <Button variant="ghost" onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!status) return <p className="text-[13px] text-slate mt-4">Loading…</p>;

  if (status.pending) {
    const on = status.scheduledFor ? new Date(status.scheduledFor).toLocaleDateString(undefined, { dateStyle: 'long' }) : 'soon';
    return (
      <div className="mt-4">
        <p className="text-[13px] text-error mb-3">Your account will be deleted on {on}. Your stores are closed until then.</p>
        <Button onClick={() => run(apiCancelAccountDeletion, load, 'Could not keep the account.')} loading={busy}>Keep my account</Button>
        {error && <p role="alert" className="text-[12px] text-error mt-2">{error}</p>}
      </div>
    );
  }

  const confirm = () => {
    if (status.hasPassword) return run(() => apiRequestAccountDeletion(password), onDeleted, 'Failed to delete account.');
    if (!codeSent) return run(() => apiEmailDeletionCode(email), () => setCodeSent(true), 'Could not send the code.');
    return run(() => apiConfirmDeletionCode(email, code.trim()), onDeleted, 'That code did not work.');
  };

  const needsInput = status.hasPassword ? !password : codeSent && !code.trim();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="mt-4 px-[18px] py-2 bg-[#fdecea] border border-[#f5c6c2] rounded-lg text-[13px] font-semibold text-[#c0392b] cursor-pointer"
      >
        Delete My Account
      </button>
      {open && (
        <Modal title="Delete your account?" onClose={close} footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
            <Button variant="danger" onClick={confirm} loading={busy} disabled={needsInput}>
              {!status.hasPassword && !codeSent ? 'Email me a code' : 'Delete Account'}
            </Button>
          </>
        }>
          <p className="text-[13px] text-slate">
            Your stores close and your plan stops renewing now. Everything is deleted after {status.graceDays} days.
            Until then you can sign in and keep your account.
          </p>
          {status.hasPassword && (
            <input type="password" autoComplete="current-password" aria-label="Your password" placeholder="Your password"
              value={password} onChange={e => setPassword(e.target.value)} className={inputClass} />
          )}
          {!status.hasPassword && codeSent && (
            <input inputMode="numeric" autoComplete="one-time-code" aria-label="Code from your email" placeholder={`Code sent to ${email}`}
              value={code} onChange={e => setCode(e.target.value)} className={inputClass} />
          )}
          {error && <p role="alert" className="text-[12px] text-error mt-2">{error}</p>}
        </Modal>
      )}
    </>
  );
}
