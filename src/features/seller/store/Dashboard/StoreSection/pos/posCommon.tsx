import { useState, type ReactNode } from 'react';
import { Button } from '@/components/comman/ui';
import { Modal } from '@/components/comman/ui/Modal';
import { errorMessage } from '@/api/errorMessage';

export function ErrorLine({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-lg border border-error-border bg-error-bg px-4 py-3 text-[13px] text-error">
      <span className="flex-1">{message}</span>
      <Button size="xs" variant="outline" onClick={onRetry}>Retry</Button>
    </div>
  );
}

/** A confirm dialog; `onConfirm` may be async: the dialog stays open and shows its error until it works. */
export function Confirm({ title, text, confirmLabel, onConfirm, onClose, danger = true, children }: {
  title: string; text: string; confirmLabel: string; onConfirm: () => Promise<unknown> | void; onClose: () => void; danger?: boolean; children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run() {
    setBusy(true); setError('');
    try { await onConfirm(); onClose(); } catch (e) { setError(errorMessage(e)); setBusy(false); }
  }
  return (
    <Modal title={title} onClose={onClose} width={440} mobileSheet={false}
      footer={<><Button variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} size="sm" onClick={() => void run()} disabled={busy}>{busy ? 'Working...' : confirmLabel}</Button></>}>
      <p className="m-0 text-[13px] text-slate">{text}</p>
      {children}
      {error && <p role="alert" className="m-0 mt-3 text-[13px] text-error">{error}</p>}
    </Modal>
  );
}

