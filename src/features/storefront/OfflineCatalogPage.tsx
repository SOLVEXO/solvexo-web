import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiGetStorefrontBootstrap, type PublicStoreData } from '@/api/services/store';
import { readBootSnapshot } from '@/utils/storefrontBootCache';
import { getStoreSlugFromHost } from '@/utils/storefrontUrl';
import { useNetStatus } from '@/utils/netStatus';
import { setPwaManifest } from '@/utils/pwaManifest';
import { isInstalledApp, readSavedMarker, saveStoreForOffline, savedStoreNeedsRefresh, useOfflineSave, type SavedMarker } from '@/utils/offlineStoreSync';

/**
 * `/offline-catalog` on a store's own address: keeps the store's REAL website (its theme, pages, collections, products, blog) on this device.
 * Opened ONCE with internet, it visits the store's pages in hidden frames so everything is saved by the service worker (utils/offlineStoreSync.ts).
 * Then "Add to home screen" puts ONE icon for the whole store; the icon opens the real store, which works with no internet for everything saved
 * and keeps itself fresh whenever there is signal. A real web address: the same on iPhone, Android and computers.
 */
const T = {
  en: {
    eyebrow: 'Offline store', title: 'Use this store without internet', sub: 'Save it once. Open it anywhere, even with no signal.',
    s1: 'Save the store', s1d: 'Your pages, products and pictures are saved on this device.', s2: 'Add to home screen', s2d: 'One icon for the whole store.', s3: 'Open it offline', s3d: 'Works with no internet, and updates itself when there is signal.',
    saving: 'Saving the store', keep: 'Keep this page open until it finishes.', pages: 'pages', done: 'Saved', doneHint: 'The store is saved on this device.', open: 'Open the store',
    install: 'Add to home screen', iphone: 'Tap the Share button, then "Add to Home Screen".', android: 'Open the browser menu (three dots), then "Add to Home screen".', installed: 'Added to your home screen',
    again: 'Save again now', offlineNew: 'You are offline. Open this link once with internet to save the store.', failed: 'Could not save the store. Check the internet and try again.', retry: 'Try again',
    unsupported: 'This browser cannot keep a store offline. Open the link in Chrome (Android) or Safari (iPhone).', savedOn: 'Last saved', private: 'This store is private right now.', needs: 'Needs internet: cart, checkout and payment.',
  },
  ur: {
    eyebrow: 'آف لائن اسٹور', title: 'اس اسٹور کو بغیر انٹرنیٹ استعمال کریں', sub: 'ایک بار محفوظ کریں۔ سگنل نہ ہو تب بھی کہیں بھی کھولیں۔',
    s1: 'اسٹور محفوظ کریں', s1d: 'آپ کے صفحات، پروڈکٹس اور تصاویر اس ڈیوائس میں محفوظ ہوتی ہیں۔', s2: 'ہوم اسکرین پر شامل کریں', s2d: 'پورے اسٹور کا ایک ہی آئیکن۔', s3: 'آف لائن کھولیں', s3d: 'انٹرنیٹ کے بغیر چلتا ہے، اور سگنل ملنے پر خود اپ ڈیٹ ہوتا ہے۔',
    saving: 'اسٹور محفوظ ہو رہا ہے', keep: 'مکمل ہونے تک یہ صفحہ کھلا رکھیں۔', pages: 'صفحات', done: 'محفوظ', doneHint: 'اسٹور اس ڈیوائس میں محفوظ ہو گیا۔', open: 'اسٹور کھولیں',
    install: 'ہوم اسکرین پر شامل کریں', iphone: 'Share دبائیں، پھر "Add to Home Screen"۔', android: 'براؤزر مینو (تین نقطے)، پھر "Add to Home screen"۔', installed: 'ہوم اسکرین پر شامل ہو گیا',
    again: 'ابھی دوبارہ محفوظ کریں', offlineNew: 'آپ آف لائن ہیں۔ اسٹور محفوظ کرنے کے لیے یہ لنک ایک بار انٹرنیٹ کے ساتھ کھولیں۔', failed: 'اسٹور محفوظ نہیں ہو سکا۔ انٹرنیٹ دیکھیں اور دوبارہ کوشش کریں۔', retry: 'دوبارہ کوشش',
    unsupported: 'یہ براؤزر اسٹور آف لائن نہیں رکھ سکتا۔ لنک کو Chrome (اینڈرائیڈ) یا Safari (آئی فون) میں کھولیں۔', savedOn: 'آخری بار محفوظ', private: 'یہ اسٹور فی الحال پرائیویٹ ہے۔', needs: 'انٹرنیٹ درکار: کارٹ، چیک آؤٹ اور ادائیگی۔',
  },
} as const;

type InstallEvent = Event & { prompt: () => Promise<{ outcome?: string } | void> };

export function OfflineCatalogPage() {
  const host = typeof window === 'undefined' ? '' : window.location.hostname;
  const boot = useMemo(() => readBootSnapshot(), []);
  const [store, setStore] = useState<PublicStoreData | null>(boot?.store ?? null);
  const [accent, setAccent] = useState<string>(((boot?.theme?.theme as { primaryColor?: string } | undefined)?.primaryColor) ?? '#111111');
  const [state, setState] = useState<'idle' | 'failed' | 'unsupported' | 'locked'>('idle');
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(() => isInstalledApp());
  const save = useOfflineSave();
  // Read again whenever a save finishes (this page's own, or the installed app's background one).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const marker: SavedMarker | null = useMemo(() => readSavedMarker(host), [host, save.finishedAt]);
  const net = useNetStatus();
  const started = useRef(false);

  const lang = (store?.defaultLanguage ?? 'en').toLowerCase() === 'ur' ? 'ur' : 'en';
  const t = T[lang];
  const rtl = ['ur', 'ar', 'fa', 'he'].includes((store?.defaultLanguage ?? 'en').toLowerCase());
  const busy = save.running;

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
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  const run = useCallback(async () => {
    if (!store) return;
    setState('idle');
    try {
      await saveStoreForOffline({ storeId: store.storeId });
    } catch (err) {
      setState((err as Error)?.message === 'NO_SERVICE_WORKER' ? 'unsupported' : 'failed');
    }
  }, [store]);

  // First visit, or a copy older than 12 hours: save (again) while there is signal.
  useEffect(() => {
    if (started.current || !store || net.offline || state !== 'idle') return;
    if (marker && !savedStoreNeedsRefresh(host)) return;
    started.current = true;
    // Starting the save is the point of this effect; the shared save state reports progress.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void run();
  }, [store, net.offline, marker, state, host, run]);

  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const pct = save.total > 0 ? Math.min(100, Math.round((save.done / save.total) * 100)) : 0;
  const saved = !!marker && !busy;
  const step = busy || !saved ? 1 : installed ? 3 : 2;

  const stepCard = (n: number, title: string, desc: string) => {
    const complete = n < step || (n === 1 && saved) || (n === 2 && installed);
    const active = n === step;
    return (
      <li key={n} style={{ flex: '1 1 180px', display: 'flex', gap: 12, alignItems: 'flex-start', padding: '16px 16px', borderRadius: 18, background: '#fff', border: `1.5px solid ${active ? accent : '#ece8df'}`, opacity: complete || active ? 1 : 0.55, textAlign: 'start' }}>
        <span style={{ flex: 'none', width: 30, height: 30, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13.5, background: complete ? '#16a34a' : active ? accent : '#e5e7eb', color: complete || active ? '#fff' : '#6b7280' }}>
          {complete ? '\u2713' : n}
        </span>
        <span><b style={{ display: 'block', fontSize: 15 }}>{title}</b><span style={{ color: '#6b7280', fontSize: 13 }}>{desc}</span></span>
      </li>
    );
  };

  // Same frame as the plan gate: dark top bar with the logo, a cream sheet with a rounded top, content centred in the sheet.
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ position: 'fixed', inset: 0, background: '#1a1a1a', font: '15px/1.5 system-ui, -apple-system, Segoe UI, Roboto, sans-serif', color: '#111827' }}>
      <div style={{ height: 64, padding: '0 24px', display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
        {store?.logo ? <img src={store.logo} alt="" style={{ height: 34, maxWidth: 140, objectFit: 'contain', borderRadius: 6 }} /> : null}
        <b style={{ fontSize: 17, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{store?.name ?? ''}</b>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 64, bottom: 0, background: '#faf9f5', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflowY: 'auto', display: 'flex', justifyContent: 'center', padding: '48px 20px 40px' }}>
        <section style={{ width: '100%', maxWidth: 760, margin: 'auto 0', textAlign: 'center' }}>
          <p style={{ margin: '0 0 14px', fontSize: 12, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: accent }}>{t.eyebrow}</p>
          <h1 style={{ margin: '0 0 14px', fontSize: 'clamp(28px, 5vw, 42px)', fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.01em' }}>{t.title}</h1>
          <p style={{ margin: '0 auto 30px', maxWidth: 480, color: '#6b7280', fontSize: 16, lineHeight: 1.65 }}>{t.sub}</p>

          <ol style={{ listStyle: 'none', margin: '0 0 30px', padding: 0, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {stepCard(1, t.s1, t.s1d)}
            {stepCard(2, t.s2, t.s2d)}
            {stepCard(3, t.s3, t.s3d)}
          </ol>

          {state === 'locked' ? <p>{t.private}</p>
            : state === 'unsupported' ? <p>{t.unsupported}</p>
            : state === 'failed' ? (<div><p style={{ color: '#b91c1c' }}>{t.failed}</p><button type="button" onClick={() => { void run(); }} style={btn(accent)}>{t.retry}</button></div>)
            : busy ? (
              <div style={{ maxWidth: 460, margin: '0 auto' }}>
                <div style={{ fontSize: 48, fontWeight: 800, lineHeight: 1 }}>{pct}%</div>
                <div style={{ height: 12, borderRadius: 999, background: '#e5e7eb', overflow: 'hidden', margin: '14px 0 10px' }}><div style={{ width: `${pct}%`, height: '100%', background: accent, transition: 'width .3s' }} /></div>
                <div style={{ color: '#6b7280', fontSize: 14 }}>{t.saving}: {save.done} / {save.total || '...'} {t.pages}</div>
                <div style={{ color: '#9ca3af', fontSize: 13, marginTop: 4 }}>{t.keep}</div>
              </div>
            )
            : saved ? (
              <div style={{ maxWidth: 460, margin: '0 auto' }}>
                <div style={{ color: '#15803d', fontWeight: 700, fontSize: 17, marginBottom: 14 }}>{t.doneHint}</div>
                {!installed && (installEvent
                  ? <button type="button" onClick={() => { void installEvent.prompt(); setInstallEvent(null); }} style={{ ...btn(accent), width: '100%', marginBottom: 10 }}>{t.install}</button>
                  : <p style={{ background: '#fff', border: '1px solid #ece8df', borderRadius: 14, padding: '12px 14px', fontSize: 14, margin: '0 0 12px', color: '#374151' }}>{isIos ? t.iphone : t.android}</p>)}
                {installed && <p style={{ color: '#15803d', fontSize: 14, margin: '0 0 12px' }}>{t.installed}</p>}
                <a href="/" style={{ ...btn(installed || installEvent ? '#374151' : accent), display: 'block', textDecoration: 'none', lineHeight: '22px' }}>{t.open}</a>
                <p style={{ color: '#9ca3af', fontSize: 12.5, margin: '16px 0 0' }}>{t.savedOn}: {marker ? new Date(marker.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''} {'\u00b7'} {marker?.pages} {t.pages}</p>
                <p style={{ color: '#9ca3af', fontSize: 12.5, margin: '4px 0 0' }}>{t.needs}</p>
                {!net.offline && <button type="button" onClick={() => { void run(); }} style={{ border: 0, background: 'none', color: '#6b7280', textDecoration: 'underline', marginTop: 8, cursor: 'pointer', fontSize: 13 }}>{t.again}</button>}
              </div>
            )
            : <p style={{ color: '#6b7280' }}>{net.offline || !store ? t.offlineNew : ''}</p>}
        </section>
      </div>
    </div>
  );
}

function btn(background: string): React.CSSProperties {
  return { border: 0, borderRadius: 999, padding: '13px 20px', background, color: '#fff', font: '600 15px system-ui', cursor: 'pointer', minHeight: 46 };
}

export default OfflineCatalogPage;
