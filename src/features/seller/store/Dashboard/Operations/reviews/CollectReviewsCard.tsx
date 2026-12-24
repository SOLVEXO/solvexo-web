import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Link } from 'react-router-dom';
import { Download, ExternalLink, Printer } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { Button, Card, CopyIconButton, SkeletonBox, Toggle } from '@/components/comman/ui';
import { apiEnsureReviewPage, apiGetReviewLinkSettings, apiSaveReviewLinkSettings, reviewWhatsappUrl, type ReviewFormSettings, type ReviewPageInfo } from '@/api/services/reviewLink';
import { ReviewFormSettingsModal } from './ReviewFormSettingsModal';
import { printReviewQr } from './printReviewQr';

/** "Collect reviews": the one link a seller shares (WhatsApp, Instagram, a printed QR) so anyone can review the store without an account. */
export function CollectReviewsCard() {
  const { storeId, store } = useStoreWorkspace();
  const storeName = (store as { name?: string } | null)?.name ?? '';
  const storeSlug = (store as { slug?: string } | null)?.slug ?? 'store';

  const [data, setData] = useState<{ form: ReviewFormSettings; link: { url: string }; page: ReviewPageInfo } | null>(null);
  const [pageError, setPageError] = useState('');
  const [pageTries, setPageTries] = useState(0);
  const askedPage = useRef(0);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [qr, setQr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState('');

  const load = useCallback(() => { setError(''); setReloadKey(k => k + 1); }, []);

  useEffect(() => {
    let cancelled = false;
    apiGetReviewLinkSettings(storeId)
      .then(res => { if (!cancelled) setData(res.data); })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the review link.'); });
    return () => { cancelled = true; };
  }, [storeId, reloadKey]);

  // The common link opens an ordinary store page. The first time (or if it was deleted) it is made here, once.
  const needsPage = !!data && !data.page.exists;
  useEffect(() => {
    if (!needsPage || askedPage.current === pageTries + 1) return;
    askedPage.current = pageTries + 1;
    let cancelled = false;
    apiEnsureReviewPage(storeId)
      .then(res => { if (!cancelled) { setPageError(''); setData(d => (d ? { ...d, page: { exists: true, published: res.data.published, pageId: res.data.pageId } } : d)); } })
      .catch(err => { if (!cancelled) setPageError(err instanceof Error ? err.message : 'Could not make your review page.'); });
    return () => { cancelled = true; };
  }, [needsPage, storeId, pageTries]);

  const url = data?.link.url ?? '';
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const tagged = `${url}?utm_source=qr&utm_medium=offline`;
    QRCode.toDataURL(tagged, { margin: 1, width: 240, color: { dark: '#141413', light: '#ffffff' } })
      .then(img => { if (!cancelled) setQr(img); })
      .catch(() => { if (!cancelled) setQr(null); });
    return () => { cancelled = true; };
  }, [url]);

  async function toggleEnabled(next: boolean) {
    if (!data) return;
    setSwitching(true);
    setSwitchError('');
    try {
      await apiSaveReviewLinkSettings(storeId, { enabled: next });
      setData({ ...data, form: { ...data.form, enabled: next } });
    } catch (err) {
      setSwitchError(err instanceof Error ? err.message : 'Could not change this. Please try again.');
    } finally {
      setSwitching(false);
    }
  }

  return (
    <Card padding="md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="m-0 text-[14px] font-semibold text-carbon">Collect reviews with a link</h3>
          <p className="m-0 mt-1 max-w-[560px] text-[12.5px] leading-[1.5] text-slate">
            Send this link on WhatsApp or Instagram, or print the QR code. Customers review without an account.
            Every review waits for your approval before it counts.
          </p>
        </div>
        {data && (
          <label className="flex items-center gap-2 text-[12.5px] text-graphite">
            <Toggle checked={data.form.enabled} onChange={toggleEnabled} disabled={switching} size="sm" ariaLabel="Accept reviews through the link" />
            {data.form.enabled ? 'On' : 'Off'}
          </label>
        )}
      </div>

      {!data && !error && <div className="mt-4"><SkeletonBox height={96} rounded="10px" /></div>}

      {error && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-error-border bg-error-bg px-3 py-2 text-[13px] text-error">
          <span>{error}</span>
          <button type="button" onClick={load} className="shrink-0 cursor-pointer border-none bg-transparent text-[12px] font-semibold text-error underline">Try again</button>
        </div>
      )}

      {data && !data.page.exists && (
        pageError ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-error-border bg-error-bg px-3 py-2 text-[13px] text-error">
            <span>{pageError}</span>
            <button type="button" onClick={() => { setPageError(''); setPageTries(n => n + 1); }} className="shrink-0 cursor-pointer border-none bg-transparent text-[12px] font-semibold text-error underline">Try again</button>
          </div>
        ) : <div className="mt-4"><SkeletonBox height={96} rounded="10px" /><p className="m-0 mt-2 text-[12px] text-slate">Making your review page…</p></div>
      )}

      {data && data.page.exists && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 rounded-lg border border-bone bg-cream px-3 py-2">
              <span className="min-w-0 flex-1 break-all font-mono text-[12px] text-carbon">{url}</span>
              <CopyIconButton value={url} />
            </div>
            {!data.form.enabled && (
              <p className="m-0 mt-2 text-[12px] text-warning">The link is off: customers who open it see a “closed” message.</p>
            )}
            {switchError && <p role="alert" className="m-0 mt-2 text-[12px] text-error">{switchError}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={reviewWhatsappUrl(url, storeName)} target="_blank" rel="noopener noreferrer" className="no-underline">
                <Button size="sm" variant="secondary">Send on WhatsApp</Button>
              </a>
              <a href={url} target="_blank" rel="noopener noreferrer" className="no-underline">
                <Button size="sm" variant="outline" icon={<ExternalLink size={13} />}>Open the form</Button>
              </a>
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Customize questions</Button>
            </div>
            {!data.page.published && (
              <p className="m-0 mt-2 text-[12px] text-warning">Your review page is not published, so the link does not open yet. Publish it under Online Store → Pages.</p>
            )}
            <p className="m-0 mt-3 text-[11.5px] text-slate">
              The form is an ordinary page of your store, so you can change how it looks.{' '}
              {data.page.pageId && <Link to={`/store/${storeId}/online-store/pages?page=${data.page.pageId}`} className="font-semibold text-brand-orange">Edit the review page</Link>}
            </p>
          </div>

          <div className="flex flex-col items-center gap-2">
            {qr ? (
              <img src={qr} alt={`QR code that opens the review form of ${storeName || 'your store'}`} width={132} height={132} className="rounded-lg border border-bone" />
            ) : (
              <div className="flex size-[132px] items-center justify-center rounded-lg border border-dashed border-bone p-2 text-center text-[11.5px] text-slate">Making QR code…</div>
            )}
            {qr && (
              <div className="flex gap-1.5">
                <a href={qr} download={`${storeSlug}-review-qr.png`} className="no-underline">
                  <Button size="xs" variant="outline" icon={<Download size={11} />}>Download</Button>
                </a>
                <Button size="xs" variant="outline" icon={<Printer size={11} />} onClick={() => printReviewQr(qr, storeName)}>Print</Button>
              </div>
            )}
          </div>
        </div>
      )}

      {editing && data && (
        <ReviewFormSettingsModal
          storeId={storeId}
          initial={data.form}
          onClose={() => setEditing(false)}
          onSaved={form => { setData({ ...data, form: { ...form, enabled: data.form.enabled } }); setEditing(false); }}
        />
      )}
    </Card>
  );
}
