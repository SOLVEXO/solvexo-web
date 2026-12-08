import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiIntakeFileUrl, parseIntakeAnswer } from '@/api/services/bookings';
import { useToast } from '@/contexts/ToastContext';

/** One answer of a booking form. A file answer shows each file as a link that opens through a short-lived signed address. */
export function AnswerValue({ storeId, bookingId, answer }: { storeId: string; bookingId: string; answer: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const files = parseIntakeAnswer(answer);
  if (!files) return <>{answer}</>;
  async function open(id: string) {
    setBusy(id);
    try { window.open(await apiIntakeFileUrl(storeId, bookingId, id), '_blank', 'noopener,noreferrer'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(''); }
  }
  return (
    <>
      {files.map((f) => <button key={f.id} type="button" disabled={busy === f.id} onClick={() => void open(f.id)} className="me-2 bg-transparent p-0 text-[12.5px] text-brand-orange underline disabled:opacity-50">{f.name}</button>)}
    </>
  );
}
