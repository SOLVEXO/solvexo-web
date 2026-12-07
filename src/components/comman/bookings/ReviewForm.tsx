import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiManageReviewState, apiManageSendReview } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';

const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };

/** Shown on the "Manage my appointment" page once the appointment has taken place: a 1-5 rating and an optional comment. */
export function ReviewForm({ token }: { token: string }) {
  const [state, setState] = useState<{ canReview: boolean; review: { rating: number; comment: string } | null } | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = useCallback(() => { apiManageReviewState(token).then(setState).catch(() => undefined); }, [token]);
  useEffect(() => { load(); }, [load]);
  if (!state) return null;

  if (state.review) {
    return <p className="m-0 mt-3 text-sm" style={border}><b>{ts('bkx.rate_yours', 'Your review')}:</b> <span aria-hidden="true">{'★'.repeat(state.review.rating)}</span> {state.review.comment && <bdi>{state.review.comment}</bdi>}</p>;
  }
  if (!state.canReview) return null;

  async function send() {
    if (!rating) { setError(ts('bkx.rate_pick', 'Pick a rating from 1 to 5.')); return; }
    setBusy(true); setError('');
    try { await apiManageSendReview(token, { rating, comment: comment.trim() || undefined }); load(); }
    catch (e) { setError(errorMessage(e, ts('bkx.rate_err', 'Could not send your review.'))); }
    finally { setBusy(false); }
  }

  return (
    <div className="mt-3 flex flex-col gap-2 border-t pt-3 text-sm" style={border}>
      <p className="m-0 font-medium">{ts('bkx.rate_title', 'How was your appointment?')}</p>
      <div role="radiogroup" aria-label={ts('bkx.rate_title', 'How was your appointment?')} className="flex gap-1 text-2xl">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={String(n)} onClick={() => setRating(n)} className="bg-transparent p-0 leading-none" style={{ opacity: n <= rating ? 1 : 0.3, cursor: 'pointer', border: 0, color: 'inherit' }}>★</button>
        ))}
      </div>
      <textarea aria-label={ts('bkx.rate_comment', 'Tell others what you liked (optional)')} placeholder={ts('bkx.rate_comment', 'Tell others what you liked (optional)')} rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} className="rounded-lg border bg-transparent p-2" style={border} />
      {error && <p role="alert" className="m-0">{error}</p>}
      <div><button type="button" className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50" style={{ ...border, borderColor: 'currentColor' }} disabled={busy} onClick={() => void send()}>{ts('bkx.rate_send', 'Send review')}</button></div>
    </div>
  );
}
