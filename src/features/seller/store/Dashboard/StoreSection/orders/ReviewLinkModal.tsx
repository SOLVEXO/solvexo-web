import { useEffect, useState } from 'react';
import { Button, CopyIconButton, Modal, SkeletonBox } from '@/components/comman/ui';
import { apiGetReviewOrderLink, reviewWhatsappUrl } from '@/api/services/reviewLink';
import { apiSendReviewRequest } from '@/api/services/autoReviews';

/** A review link made for ONE order: the review that comes back says "Verified purchase". The seller copies it or sends it on WhatsApp. */
export function ReviewLinkModal({ storeId, orderId, storeName, onClose }: { storeId: string; orderId: string; storeName: string; onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState('');
  const [sendError, setSendError] = useState('');

  async function sendNow() {
    setSending(true);
    setSendError('');
    try {
      const res = await apiSendReviewRequest(storeId, orderId);
      setSent(`Sent by ${res.data.channels.join(', ')}.`);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not send it.');
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    apiGetReviewOrderLink(storeId, orderId)
      .then(res => { if (!cancelled) setUrl(res.data.url); })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not make the link.'); });
    return () => { cancelled = true; };
  }, [storeId, orderId, tries]);

  return (
    <Modal title="Ask for a review" onClose={onClose} footer={<Button variant="ghost" onClick={onClose}>Close</Button>}>
      <p className="m-0 mb-3 text-[12.5px] leading-[1.5] text-slate">
        This link is only for this order. The customer does not need an account, and the review is marked “Verified purchase” once the item is delivered.
        You still approve it before it appears.
      </p>
      {!url && !error && <SkeletonBox height={44} rounded="10px" />}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-error-border bg-error-bg px-3 py-2 text-[13px] text-error">
          <span>{error}</span>
          <button type="button" onClick={() => { setError(''); setTries(n => n + 1); }} className="shrink-0 cursor-pointer border-none bg-transparent text-[12px] font-semibold text-error underline">Try again</button>
        </div>
      )}
      {url && (
        <>
          <div className="flex items-center gap-2 rounded-lg border border-bone bg-cream px-3 py-2">
            <span className="min-w-0 flex-1 break-all font-mono text-[11.5px] text-carbon">{url}</span>
            <CopyIconButton value={url} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={sendNow} disabled={sending || !!sent}>{sending ? 'Sending…' : 'Send to customer now'}</Button>
            <a href={reviewWhatsappUrl(url, storeName, 'Thank you for your order! How was it? Please tell us here:')} target="_blank" rel="noopener noreferrer" className="no-underline">
              <Button size="sm" variant="secondary">Send on WhatsApp</Button>
            </a>
          </div>
          {sent && <p role="status" className="m-0 mt-2 text-[12px] text-success">{sent}</p>}
          {sendError && <p role="alert" className="m-0 mt-2 text-[12px] text-error">{sendError}</p>}
        </>
      )}
    </Modal>
  );
}
