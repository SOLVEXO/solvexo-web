import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiGetStorefrontBootstrap, type PublicStoreData } from '@/api/services/store';
import { readBootSnapshot } from '@/utils/storefrontBootCache';
import { getStoreSlugFromHost } from '@/utils/storefrontUrl';
import { useNetStatus } from '@/utils/netStatus';
import { setPwaManifest } from '@/utils/pwaManifest';
import { readSavedMarker, saveStoreForOffline, savedStoreNeedsRefresh, type SavedMarker, type SyncProgress } from '@/utils/offlineStoreSync';

/**
 * `/offline-catalog` on a store's own address: keeps the store's REAL website (its theme, pages, collections, products, blog) on this device.
 * A salesman opens the link ONCE with internet; the page visits the store's pages in hidden frames so everything they need is saved
 * by the service worker (see utils/offlineStoreSync.ts). After "Add to Home Screen" the icon opens the real store, which then works
 * with no internet for everything that was saved, and refreshes itself in the background whenever there is signal.
 * A real web address, so it behaves the same on iPhone, Android and computers.
 */
const T = {
  en: {
    title: 'Offline store', saving: 'Saving the store on this device', pages: 'Pages saved', keep: 'Keep this page open until it finishes.',
    done: 'The store is saved on this device', doneHint: 'It now opens without internet, and updates itself when there is signal.', open: 'Open the store',
    again: 'Save again now', offlineNew: 'Open this link once with internet to save the store on this device.', failed: 'Could not save the store. Check the internet and try again.',
    retry: 'Try again', install: 'Add to home screen', iphone: 'iPhone: tap Share, then Add to Home Screen. Android: browser menu, then Add to Home screen.',
    unsupported: 'This browser cannot keep a store offline. Open the link in Chrome (Android) or Safari (iPhone).', savedOn: 'Saved', private: 'This store is private right now.',
  },
  ur: {
    title: 'آف لائن اسٹور', saving: 'اسٹور اس ڈیوائس میں محفوظ ہو رہا ہے', pages: 'محفوظ صفحات', keep: 'مکمل ہونے تک یہ صفحہ کھلا رکھیں۔',
    done: 'اسٹور اس ڈیوائس میں محفوظ ہو گیا', doneHint: 'اب یہ انٹرنیٹ کے بغیر کھلے گا اور سگنل ملنے پر خود اپ ڈیٹ ہو گا۔', open: 'اسٹور کھولیں',
    again: 'ابھی دوبارہ محفوظ کریں', offlineNew: 'اسٹور کو اس ڈیوائس میں محفوظ کرنے کے لیے یہ لنک ایک بار انٹرنیٹ کے ساتھ کھولیں۔', failed: 'اسٹور محفوظ نہیں ہو سکا۔ انٹرنیٹ دیکھیں اور دوبارہ کوشش کریں۔',
    retry: 'دوبارہ کوشش', install: 'ہوم اسکرین پر شامل کریں', iphone: 'آئی فون: Share دبائیں، پھر Add to Home Screen۔ اینڈرائیڈ: براؤزر مینو، پھر Add to Home screen۔',
    unsupported: 'یہ براؤزر اسٹور آف لائن نہیں رکھ سکتا۔ لنک کو Chrome (اینڈرائیڈ) یا Safari (آئی فون) میں کھولیں۔', savedOn: 'محفوظ', private: 'یہ اسٹور فی الحال پرائیویٹ ہے۔',
  },
} as const;

type InstallEvent = Event & { prompt: () => Promise<void> };

export function OfflineCatalogPage() {
  const host = typeof window === 'undefined' ? '' : window.location.hostname;
  const boot = useMemo(() => readBootSnapshot(), []);
  const [store, setStore] = useState<PublicStoreData | null>(boot?.store ?? null);
  const [accent, setAccent] = useState<string>(((boot?.theme?.theme as { primaryColor?: string } | undefined)?.primaryColor) ?? '#111111');
  const [marker, setMarker] = useState<SavedMarker | null>(() => readSavedMarker(host));
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<'idle' | 'failed' | 'unsupported' | 'locked'>('idle');
  const [progress, setProgress] = useState<SyncProgress | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const net = useNetStatus();
  const started = useRef(false);

  const lang = (store?.defaultLanguage ?? 'en').toLowerCase() === 'ur' ? 'ur' : 'en';
  const t = T[lang];
  const rtl = ['ur', 'ar', 'fa', 'he'].includes((store?.defaultLanguage ?? 'en').toLowerCase());

  // The store's own details whenever there is signal (a saved copy needs none: the page opens from the device).
  useEffect(() => {
    let alive = true;
    const slug = getStoreSlugFromHost();
    apiGetStorefrontBootstrap(slug ? { slug } : { host })
      .then(b => {
        if (!alive) return;
        setStore(b.data.store);
        const colour = (b.data.theme as { theme?: { primaryColor?: string } } | null)?.theme?.primaryColor;
        if (colour) setAccent(colour);
      })
      .catch(err => { if (alive && err?.status === 403) setState('locked'); });
    return () => { alive = false; };
  }, [host]);

  // The home-screen icon opens the real store.
  useEffect(() => {
    if (store) setPwaManifest({ name: store.name, iconUrl: store.faviconUrl || store.logo, themeColor: accent, startUrl: `${window.location.origin}/` });
  }, [store, accent]);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvent(e as InstallEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const save = useCallback(async () => {
    if (!store || busy) return;
    setBusy(true); setState('idle'); setProgress(null);
    try {
      await saveStoreForOffline({ storeId: store.storeId, onProgress: setProgress });
      setMarker(readSavedMarker(host));
    } catch (err) {
      setState((err as Error)?.message === 'NO_SERVICE_WORKER' ? 'unsupported' : 'failed');
    } finally {
      setBusy(false);
    }
  }, [store, busy, host]);

  // First visit, or a copy older than 12 hours: save (again) while there is signal.
  useEffect(() => {
    if (started.current || !store || net.offline || state !== 'idle') return;
    if (marker && !savedStoreNeedsRefresh(host)) return;
    started.current = true;
    // Starting the save is the point of this effect; save() sets its own busy state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void save();
  }, [store, net.offline, marker, state, host, save]);

  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 0;

  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#f6f6f6', font: '15px/1.5 system-ui, -apple-system, Segoe UI, Roboto, sans-serif', color: '#1a1a1a' }}>
      <div style={{ maxWidth: 400, width: '100%', background: '#fff', borderRadius: 20, padding: '28px 24px', textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,.06)' }}>
        <div style={{ fontWeight: 700, fontSize: 18 }}>{store?.name ?? ''}</div>
        <div style={{ color: '#888', fontSize: 13, marginBottom: 18 }}>{t.title}</div>

        {state === 'locked' ? <p>{t.private}</p>
          : state === 'unsupported' ? <p>{t.unsupported}</p>
          : state === 'failed' ? (<><p>{t.failed}</p><button type="button" onClick={() => { void save(); }} style={btn(accent)}>{t.retry}</button></>)
          : busy ? (
            <>
              <h1 style={{ fontSize: 17, margin: '0 0 6px' }}>{t.saving}</h1>
              <p style={{ color: '#666', margin: '0 0 14px', fontSize: 13.5 }}>{t.keep}</p>
              <div style={{ height: 10, borderRadius: 999, background: '#e5e5e5', overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', background: accent, transition: 'width .3s' }} /></div>
              <p style={{ color: '#666', marginTop: 8, fontSize: 13 }}>{progress ? `${t.pages}: ${progress.done} / ${progress.total}` : ''}</p>
            </>
          )
          : marker ? (
            <>
              <h1 style={{ fontSize: 17, margin: '0 0 6px', color: '#15803d' }}>{t.done}</h1>
              <p style={{ color: '#666', margin: '0 0 6px', fontSize: 13.5 }}>{t.doneHint}</p>
              <p style={{ color: '#999', margin: '0 0 16px', fontSize: 12.5 }}>{t.savedOn}: {new Date(marker.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {marker.pages} {t.pages.toLowerCase()}</p>
              <a href="/" style={{ ...btn(accent), display: 'block', textDecoration: 'none', lineHeight: '22px' }}>{t.open}</a>
              {installEvent
                ? <button type="button" onClick={() => { void installEvent.prompt(); setInstallEvent(null); }} style={{ ...btn('#444'), marginTop: 10, width: '100%' }}>{t.install}</button>
                : <p style={{ color: '#666', fontSize: 12.5, marginTop: 14 }}>{t.iphone}</p>}
              {!net.offline && <button type="button" onClick={() => { void save(); }} style={{ border: 0, background: 'none', color: '#666', textDecoration: 'underline', marginTop: 10, cursor: 'pointer', fontSize: 13 }}>{t.again}</button>}
            </>
          )
          : <p>{net.offline || !store ? t.offlineNew : ''}</p>}
      </div>
    </div>
  );
}

function btn(background: string): React.CSSProperties {
  return { border: 0, borderRadius: 999, padding: '12px 20px', background, color: '#fff', font: '600 15px system-ui', cursor: 'pointer', minHeight: 44 };
}

export default OfflineCatalogPage;
