import { useCallback, useSyncExternalStore } from 'react';

/** The browser's "install this app" event (Chrome, Edge, Android). Not in lib.dom yet. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// The browser fires `beforeinstallprompt` once, early. It is kept at module level (this file is imported from main.tsx),
// so a component that mounts later still gets it.
let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
}

/** iPhone/iPad Safari has no install event: the only way is Share > Add to Home Screen. */
export function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  return ios && /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    emit();
  });
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const hasPrompt = () => deferred !== null;
const wasInstalled = () => installed;

/** Test helper: forget everything captured so far. */
export function resetInstallPromptForTests(): void { deferred = null; installed = false; emit(); }

export function useInstallPrompt() {
  const canPrompt = useSyncExternalStore(subscribe, hasPrompt, () => false);
  const justInstalled = useSyncExternalStore(subscribe, wasInstalled, () => false);
  const standalone = isStandalone();
  const done = standalone || justInstalled;

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const ev = deferred;
    if (!ev) return 'unavailable';
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    // A prompt can be used once; after it the browser fires a new event if the person may try again.
    deferred = null;
    emit();
    return outcome;
  }, []);

  return {
    /** The browser can show its install dialog right now. */
    canInstall: !done && canPrompt,
    /** iPhone Safari: show the "Share > Add to Home Screen" hint instead. */
    showIosHint: !done && !canPrompt && isIosSafari(),
    installed: done,
    install,
  };
}
