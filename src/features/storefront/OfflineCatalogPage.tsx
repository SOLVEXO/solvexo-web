import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiGetStorefrontBootstrap, type PublicStoreData } from '@/api/services/store';
import { readBootSnapshot } from '@/utils/storefrontBootCache';
import { getStoreSlugFromHost } from '@/utils/storefrontUrl';
import { useNetStatus } from '@/utils/netStatus';
import { setPwaManifest } from '@/utils/pwaManifest';
import { buildCatalogHtml } from '@/features/seller/store/Dashboard/OnlineStore/offline/catalogHtml';
import { collectCatalog, toWhatsappNumber, type CollectProgress } from '@/features/seller/store/Dashboard/OnlineStore/offline/catalogData';
import { readSavedCatalog, sizeLabel, writeSavedCatalog, type SavedCatalog } from '@/features/seller/store/Dashboard/OnlineStore/offline/catalogStorage';

/**
 * `/offline-catalog` on a store's own address: the store's whole catalog, kept on this phone.
 * A salesman opens the link ONCE with internet; the page saves every product and picture on the device and can be put on the
 * home screen. From then on it opens with no internet at all (page shell: public/sw.js, catalog: IndexedDB) and refreshes
 * itself whenever there is signal. Real web page on a real address, so it works the same on iPhone, Android and computers
 * (a downloaded .html file does not open reliably from WhatsApp on phones).
 */
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000;

const T = {
  en: {
    title: 'Offline catalog', saving: 'Saving the store on this phone', photos: 'Pictures', products: 'Products', saved: 'Saved', update: 'Update now',
    updating: 'Updating...', ready: 'New version ready', show: 'Show it', offlineNoSave: 'Open this link once with internet to save the store on this phone.',
    failed: 'Could not save the store. Check the internet and try again.', retry: 'Try again', install: 'Install app', iphone: 'iPhone: tap Share, then Add to Home Screen.',
    keepOpen: 'Keep this page open until it finishes.', empty: 'This store has no products to show yet.', private: 'This store is private right now.', items: 'products',
  },
  ur: {
    title: 'آف لائن کیٹلاگ', saving: 'اسٹور اس فون میں محفوظ ہو رہا ہے', photos: 'تصاویر', products: 'پروڈکٹس', saved: 'محفوظ', update: 'ابھی اپ ڈیٹ کریں',
    updating: 'اپ ڈیٹ ہو رہا ہے...', ready: 'نیا ورژن تیار ہے', show: 'دکھائیں', offlineNoSave: 'اسٹور کو اس فون میں محفوظ کرنے کے لیے یہ لنک ایک بار انٹرنیٹ کے ساتھ کھولیں۔',
    failed: 'اسٹور محفوظ نہیں ہو سکا۔ انٹرنیٹ دیکھیں اور دوبارہ کوشش کریں۔', retry: 'دوبارہ کوشش', install: 'ایپ انسٹال کریں', iphone: 'آئی فون: Share دبائیں، پھر Add to Home Screen۔',
    keepOpen: 'مکمل ہونے تک یہ صفحہ کھلا رکھیں۔', empty: 'اس اسٹور میں ابھی دکھانے کو پروڈکٹ نہیں ہے۔', private: 'یہ اسٹور فی الحال پرائیویٹ ہے۔', items: 'پروڈکٹس',
  },
} as const;

type InstallEvent = Event & { prompt: () => Promise<void> };

export function OfflineCatalogPage() {
  const host = typeof window === 'undefined' ? '' : window.location.hostname;
  const boot = useMemo(() => readBootSnapshot(), []);
  const [store, setStore] = useState<PublicStoreData | null>(boot?.store ?? null);
  const [accent, setAccent] = useState<string>(((boot?.theme?.theme as { primaryColor?: string } | undefined)?.primaryColor) ?? '#111111');
  const [saved, setSaved] = useState<SavedCatalog | null>(null);
  const [loadedSaved, setLoadedSaved] = useState(false);
  const [fresh, setFresh] = useState<SavedCatalog | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [locked, setLocked] = useState(false);
  const [progress, setProgress] = useState<CollectProgress | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const net = useNetStatus();
  const started = useRef(false);

  const lang = (store?.defaultLanguage ?? 'en').toLowerCase() === 'ur' ? 'ur' : 'en';
  const t = T[lang];
  const rtl = ['ur', 'ar', 'fa', 'he'].includes((store?.defaultLanguage ?? 'en').toLowerCase());

  // What this device already holds (works with no internet: keyed by this address, not by store id).
  useEffect(() => {
    let alive = true;
    void readSavedCatalog(host).then(s => { if (alive) { setSaved(s); setLoadedSaved(true); } });
    return () => { alive = false; };
  }, [host]);

  // The store's own details, whenever there is signal.
  useEffect(() => {
    let alive = true;
    apiGetStorefrontBootstrap(getStoreSlugFromHost() ? { slug: getStoreSlugFromHost() } : { host })
      .then(b => {
        if (!alive) return;
        setStore(b.data.store);
        const colour = (b.data.theme as { theme?: { primaryColor?: string } } | null)?.theme?.primaryColor;
        if (colour) setAccent(colour);
      })
      .catch(err => { if (alive && err?.status === 403) setLocked(true); });
    return () => { alive = false; };
  }, [host]);

  useEffect(() => {
    if (store) setPwaManifest({ name: store.name, iconUrl: store.faviconUrl || store.logo, themeColor: accent, startUrl: `${window.location.origin}/offline-catalog` });
  }, [store, accent]);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvent(e as InstallEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const build = useCallback(async () => {
    if (!store || busy) return;
    setBusy(true); setFailed(false); setEmpty(false); setProgress(null);
    try {
      const input = await collectCatalog({
        store: { storeId: store.storeId, name: store.name, logo: store.logo, tagline: store.tagline, baseCurrency: store.baseCurrency, contactPhone: store.contactPhone, defaultLanguage: store.defaultLanguage },
        storeUrl: window.location.origin,
        accent,
        whatsapp: toWhatsappNumber(store.contactPhone, (store as { country?: string }).country),
        options: { photos: 1, includeOutOfStock: true },
        onProgress: setProgress,
      });
      if (input.products.length === 0) { setEmpty(true); return; }
      const html = buildCatalogHtml(input);
      const entry: SavedCatalog = { storeId: host, html, createdAt: input.createdAt, productCount: input.products.length, bytes: new Blob([html]).size };
      await writeSavedCatalog(entry);
      // First save: show it at once. A refresh of an older copy waits until the person taps, so a page never changes under their hands.
      if (saved) setFresh(entry); else setSaved(entry);
    } catch (err) {
      if ((err as { status?: number })?.status === 403) setLocked(true); else setFailed(true);
    } finally {
      setBusy(false);
    }
  }, [store, busy, accent, host, saved]);

  // First visit (nothing saved) or an old copy: refresh in the background while there is signal.
  useEffect(() => {
    if (started.current || !loadedSaved || !store || net.offline) return;
    const old = !saved || Date.now() - new Date(saved.createdAt).getTime() > REFRESH_AFTER_MS;
    if (!old) return;
    started.current = true;
    // Starting the background save is the point of this effect (it mirrors "is the saved copy old?"); build() sets its own busy state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void build();
  }, [loadedSaved, store, saved, net.offline, build]);

  const shown = fresh ?? saved;
  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const bar = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', background: '#f6f6f6', font: '14px/1.4 system-ui, -apple-system, Segoe UI, Roboto, sans-serif', color: '#1a1a1a' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#fff', borderBottom: '1px solid #e5e5e5', minHeight: 46, flexWrap: 'wrap' }}>
        <b style={{ flex: '1 1 140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{store?.name ?? ''} <span style={{ color: '#888', fontWeight: 400 }}>{t.title}</span></b>
        {shown && <span style={{ color: '#666', fontSize: 12.5 }}>{t.saved}: {new Date(shown.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · {shown.productCount} {t.items} · {sizeLabel(shown.bytes)}</span>}
        {fresh && <button type="button" onClick={() => { setSaved(fresh); setFresh(null); }} style={chip('#16a34a')}>{t.ready}: {t.show}</button>}
        {installEvent && <button type="button" onClick={() => { void installEvent.prompt(); setInstallEvent(null); }} style={chip(accent)}>{t.install}</button>}
        {shown && !busy && !net.offline && !fresh && <button type="button" onClick={() => { void build(); }} style={chip('#444')}>{t.update}</button>}
        {busy && shown && <span style={{ color: '#666', fontSize: 12.5 }}>{t.updating}</span>}
      </div>
      {isIos && shown && !window.matchMedia('(display-mode: standalone)').matches && <div style={{ padding: '6px 12px', background: '#eef6ff', color: '#25508a', fontSize: 12.5 }}>{t.iphone}</div>}

      {shown ? (
        <iframe title={t.title} srcDoc={shown.html} style={{ flex: 1, width: '100%', border: 0, background: '#fff' }} />
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <div style={{ maxWidth: 360, width: '100%' }}>
            {locked ? <p>{t.private}</p>
              : empty ? <p>{t.empty}</p>
              : failed ? (<><p>{t.failed}</p><button type="button" onClick={() => { void build(); }} style={chip(accent)}>{t.retry}</button></>)
              : net.offline || !store ? <p>{t.offlineNoSave}</p>
              : (
                <>
                  <h1 style={{ fontSize: 18, margin: '0 0 6px' }}>{t.saving}</h1>
                  <p style={{ color: '#666', margin: '0 0 14px' }}>{t.keepOpen}</p>
                  <div style={{ height: 10, borderRadius: 999, background: '#e5e5e5', overflow: 'hidden' }}><div style={{ width: `${bar}%`, height: '100%', background: accent, transition: 'width .2s' }} /></div>
                  <p style={{ color: '#666', marginTop: 8 }}>{progress ? `${progress.stage === 'products' ? t.products : t.photos}: ${progress.done} / ${progress.total}` : ''}</p>
                </>
              )}
          </div>
        </div>
      )}
    </div>
  );
}

function chip(background: string): React.CSSProperties {
  return { border: 0, borderRadius: 999, padding: '7px 14px', background, color: '#fff', font: '600 13px system-ui', cursor: 'pointer', minHeight: 34 };
}

export default OfflineCatalogPage;
