import { useEffect, useRef, useState } from 'react';
import { Copy, Download, ExternalLink, FileText, Share2, Smartphone, Eye } from 'lucide-react';
import { StorePageHeader, useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { Button } from '@/components/comman/ui/Button';
import { Select } from '@/components/comman/ui';
import { useToast } from '@/contexts/ToastContext';
import { apiGetPublicStoreTheme } from '@/api/services/storeTheme';
import { getStoreLiveUrl } from '@/utils/storefrontUrl';
import { buildCatalogHtml } from './catalogHtml';
import { collectCatalog, toWhatsappNumber, MAX_CATALOG_PRODUCTS, type CollectProgress } from './catalogData';
import { sizeLabel } from './catalogStorage';

/**
 * Online Store -> Offline catalog.
 * 1) A link for salesmen: opened once with internet, the whole store is kept on their device and opens without signal after that
 *    (works on iPhone and Android, because it is a real web address, not a file).
 * 2) A file for computers/Android: one HTML page with everything inside, made on demand as often as the seller wants.
 */
interface Made { blob: Blob; name: string; createdAt: string; products: number }

export function OfflineCatalogManager() {
  const { store } = useStoreWorkspace();
  const toast = useToast();
  const [photos, setPhotos] = useState<1 | 3>(1);
  const [includeOut, setIncludeOut] = useState(true);
  // null = the person has not typed: show the store's own contact phone.
  const [typedPhone, setTypedPhone] = useState<string | null>(null);
  const [accent, setAccent] = useState('#111111');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<CollectProgress | null>(null);
  const [error, setError] = useState('');
  const [made, setMade] = useState<Made | null>(null);
  const abort = useRef<AbortController | null>(null);

  const phone = typedPhone ?? store?.contactPhone ?? '';
  const link = store ? getStoreLiveUrl(store, '/offline-catalog') : '';

  useEffect(() => {
    if (!store?._id) return;
    apiGetPublicStoreTheme(store._id).then(r => { const c = r.data?.theme?.primaryColor; if (c) setAccent(c); }).catch(() => {});
  }, [store?._id]);

  useEffect(() => () => abort.current?.abort(), []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success('Link copied'); }
    catch { toast.error('Could not copy. Select the link and copy it by hand.'); }
  };

  const shareLink = async () => {
    if (navigator.share) { try { await navigator.share({ title: `${store?.name ?? 'Store'} offline catalog`, url: link }); } catch { /* cancelled */ } }
    else void copy();
  };

  const create = async () => {
    if (!store || busy) return;
    setBusy(true); setError(''); setMade(null); setProgress(null);
    abort.current = new AbortController();
    try {
      const input = await collectCatalog({
        store: { storeId: store._id, name: store.name, logo: store.logo, tagline: store.tagline, baseCurrency: store.baseCurrency, contactPhone: store.contactPhone, defaultLanguage: store.defaultLanguage },
        storeUrl: getStoreLiveUrl(store) || window.location.origin,
        accent,
        whatsapp: toWhatsappNumber(phone, (store as { country?: string }).country),
        options: { photos, includeOutOfStock: includeOut },
        onProgress: setProgress,
        signal: abort.current.signal,
      });
      if (input.products.length === 0) { setError('Your store has no products to put in the catalog yet.'); return; }
      const html = buildCatalogHtml(input);
      const day = input.createdAt.slice(0, 10);
      const safeName = store.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'store';
      setMade({ blob: new Blob([html], { type: 'text/html;charset=utf-8' }), name: `${safeName}-catalog-${day}.html`, createdAt: input.createdAt, products: input.products.length });
    } catch (e) {
      if ((e as { name?: string }).name !== 'AbortError') setError(e instanceof Error && e.message ? e.message : 'Could not create the catalog. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    if (!made) return;
    const url = URL.createObjectURL(made.blob);
    const a = document.createElement('a');
    a.href = url; a.download = made.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const preview = (print: boolean) => {
    if (!made) return;
    const url = URL.createObjectURL(made.blob);
    const w = window.open(url, '_blank');
    if (!w) { toast.error('Your browser blocked the new tab. Allow pop-ups and try again.'); return; }
    if (print) w.addEventListener('load', () => w.print());
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  };

  const shareFile = async () => {
    if (!made) return;
    const file = new File([made.blob], made.name, { type: 'text/html' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: `${store?.name ?? 'Store'} catalog` }); } catch { /* cancelled */ }
    } else {
      download();
      toast.info('Sharing a file is not supported here. The file was downloaded: send it from your files.');
    }
  };

  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;

  return (
    <div>
      <StorePageHeader title="Offline catalog" subtitle="Show your store to customers where there is no internet." />
      <div className="px-4 lg:px-7 pt-5 pb-10 w-full grid gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] items-start">

        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2 mb-1"><Smartphone size={18} /><h2 className="text-[16px] font-semibold">Your real store, offline (works on any phone or computer)</h2></div>
          <p className="text-[13px] text-gray-600 mb-4">Your salesman opens this link once with internet. Your actual store website (your theme, pages, collections and products) is saved on their device and then opens with no internet, exactly as customers see it online.</p>
          <div className="flex items-center gap-2 rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 mb-3">
            <input readOnly value={link} aria-label="Offline catalog link" className="flex-1 min-w-0 bg-transparent text-[13px] outline-none" onFocus={e => e.currentTarget.select()} />
          </div>
          <div className="flex flex-wrap gap-2 mb-4">
            <Button type="button" onClick={copy} disabled={!link}><Copy size={15} /> Copy link</Button>
            <Button type="button" variant="outline" onClick={shareLink} disabled={!link}><Share2 size={15} /> Share</Button>
            <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[13px] px-3 min-h-[40px] rounded-lg border border-gray-200 hover:bg-gray-50"><ExternalLink size={15} /> Open</a>
          </div>
          <ol className="list-decimal ps-5 space-y-1.5 text-[13px] text-gray-700">
            <li>Send this link to your salesman (WhatsApp is fine).</li>
            <li>They open it <b>once with internet</b> and wait until it says the store is saved (it visits your pages one by one).</li>
            <li>Then in the browser menu choose <b>Add to Home Screen</b> (iPhone: Share, then Add to Home Screen).</li>
            <li>From the icon your real store opens <b>with no internet</b> and updates itself whenever there is signal.</li>
          </ol>
          <p className="text-[12.5px] text-gray-500 mt-3">Only pages that were saved open offline (home, your pages, collections, best-selling products, blog), as of the last update. Adding to cart and paying need internet. For taking orders with no signal, use the simple product list on the right.</p>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-2 mb-1"><FileText size={18} /><h2 className="text-[16px] font-semibold">Simple product list file (with WhatsApp orders)</h2></div>
          <p className="text-[13px] text-gray-600 mb-4">A plain, light list of all your products in one file. It works with no internet on computers and Android, and the cart turns into an order message on WhatsApp. It does not look like your store theme.</p>

          <div className="grid gap-3 mb-4">
            <div className="text-[13px]">
              <label htmlFor="oc-photos">Pictures</label>
              <Select id="oc-photos" value={photos} onChange={e => setPhotos(Number(e.target.value) as 1 | 3)} disabled={busy} className="mt-1 w-full">
                <option value={1}>1 small picture per product (small file, easy to send)</option>
                <option value={3}>Up to 3 pictures per product (bigger file)</option>
              </Select>
            </div>
            <label className="text-[13px] flex items-center gap-2">
              <input type="checkbox" checked={includeOut} onChange={e => setIncludeOut(e.target.checked)} disabled={busy} /> Include products that are out of stock
            </label>
            <label className="text-[13px]">WhatsApp number for orders
              <input value={phone} onChange={e => setTypedPhone(e.target.value)} disabled={busy} placeholder="e.g. 0300 1234567" inputMode="tel" className="mt-1 w-full rounded-lg border border-gray-200 px-3 min-h-[42px]" />
            </label>
          </div>

          <Button type="button" onClick={create} disabled={busy || !store}>{busy ? 'Creating...' : made ? 'Create a new file' : 'Create catalog file'}</Button>
          <p className="text-[12px] text-gray-500 mt-2">Up to {MAX_CATALOG_PRODUCTS} products. Only what customers can already see in your store is included.</p>

          {busy && (
            <div className="mt-4" role="status" aria-live="polite">
              <div className="h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full bg-brand-orange transition-all" style={{ width: `${pct}%` }} /></div>
              <p className="text-[12.5px] text-gray-600 mt-1">{progress ? `${progress.stage === 'products' ? 'Reading products' : 'Preparing pictures'}: ${progress.done} / ${progress.total}` : 'Starting...'}</p>
              <button type="button" onClick={() => abort.current?.abort()} className="text-[12.5px] underline mt-1">Cancel</button>
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-[13px] text-red-600">{error}</p>}

          {made && !busy && (
            <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="text-[13.5px] font-semibold text-green-900">Ready: {made.products} products, {sizeLabel(made.blob.size)}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button type="button" onClick={download}><Download size={15} /> Download file</Button>
                <Button type="button" variant="outline" onClick={shareFile}><Share2 size={15} /> Share</Button>
                <Button type="button" variant="outline" onClick={() => preview(false)}><Eye size={15} /> Preview</Button>
                <Button type="button" variant="outline" onClick={() => preview(true)}>Save as PDF</Button>
              </div>
              <p className="text-[12.5px] text-green-900/80 mt-3">
                On a computer or Android it opens in the browser. <b>iPhone usually cannot open a .html file from WhatsApp</b>: use the link on the left for iPhones, or send the PDF.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
