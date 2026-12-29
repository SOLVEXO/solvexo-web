import { useEffect, useState } from 'react';
import { getDismissedBannerIds, dismissBanner } from '@/utils/dismissedBanners';

/** Headless parts of the store's Announcement bar; each theme draws its own bar. */
export type DismissFor = 'forever' | 'day' | 'session';

const DAY_MS = 86_400_000;
export const SAFE_ANNOUNCEMENT_LINK = /^(https?:\/\/|\/(?!\/))/i;

export function wasAnnouncementDismissed(id: string, dismissFor: DismissFor): boolean {
  try {
    if (dismissFor === 'session') return sessionStorage.getItem(`sx-ann:${id}`) === '1';
    if (dismissFor === 'day') return Date.now() - Number(localStorage.getItem(`sx-ann:${id}`) ?? 0) < DAY_MS;
  } catch { return false; }
  return getDismissedBannerIds().includes(id);
}

export function rememberAnnouncementDismiss(id: string, dismissFor: DismissFor) {
  try {
    if (dismissFor === 'session') sessionStorage.setItem(`sx-ann:${id}`, '1');
    else if (dismissFor === 'day') localStorage.setItem(`sx-ann:${id}`, String(Date.now()));
    else dismissBanner(id);
  } catch { /* storage blocked: the bar simply hides for this page view */ }
}

/** "2d 04:11:09" until `endAt`; null when there is no end or it has passed. */
export function useAnnouncementCountdown(endAt: string | null | undefined): string | null {
  const end = endAt ? new Date(endAt).getTime() : NaN;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!Number.isFinite(end)) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [end]);
  if (!Number.isFinite(end) || end <= now) return null;
  const s = Math.floor((end - now) / 1000);
  const d = Math.floor(s / 86400);
  const pad = (n: number) => String(n).padStart(2, '0');
  const hms = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  return d > 0 ? `${d}d ${hms}` : hms;
}

/** Whether a bar limited to phones or computers belongs on this screen (computers start at 1024px). */
export function useAnnouncementDevice(device: 'all' | 'mobile' | 'desktop' = 'all'): boolean {
  const query = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null);
  const [wide, setWide] = useState(() => query()?.matches ?? true);
  useEffect(() => {
    const m = query();
    if (!m?.addEventListener) return;
    const onChange = () => setWide(m.matches);
    onChange();
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, []);
  return device === 'all' || (device === 'desktop') === wide;
}
