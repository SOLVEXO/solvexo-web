import { Fragment, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { gravityCfg } from '../gravitySettings';
import type { TopStripData } from '@/features/storefront/chrome/ChromeTopStrip';
import '../gravity-chrome.css';

/**
 * Gravity's announcement bar: a 940px dark pill, 39px high, with the messages scrolling as a slow marquee
 * (60s per loop). It is not sticky, and it grows to full width together with the header on the first scroll.
 * The messages are the seller's own top-bar text, phone, email and plain-text items; no bar when there are none.
 */
type StoreBar = {
  message?: string | null; ctaLabel?: string | null; ctaLink?: string | null; couponCode?: string | null;
  moreMessages?: { message?: string | null; ctaLabel?: string | null; ctaLink?: string | null; couponCode?: string | null }[] | null;
  bgColor?: string | null; textColor?: string | null; showOn?: string | null;
} | null | undefined;

/** The seller's Announcement bar (Customize -> Announcement bar) shown in Gravity's own pill, ahead of the header top-strip texts. */
function storeBarMessages(sb: StoreBar, home: boolean): { key: string; node: React.ReactNode }[] {
  if (!sb || (sb.showOn === 'home' && !home)) return [];
  type Msg = { key: string; node: React.ReactNode };
  const one = (m: { message?: string | null; ctaLabel?: string | null; ctaLink?: string | null; couponCode?: string | null }, key: string): Msg | null => {
    if (!m.message) return null;
    const cta = m.ctaLink ? <a href={m.ctaLink}>{m.ctaLabel || m.message}</a> : null;
    return {
      key,
      node: <>{m.ctaLink && !m.ctaLabel ? <a href={m.ctaLink}>{m.message}</a> : m.message}{m.ctaLink && m.ctaLabel ? <> {cta}</> : null}{m.couponCode ? <> <strong>{m.couponCode}</strong></> : null}</>,
    };
  };
  return [one(sb, 'sb0'), ...(sb.moreMessages ?? []).map((m, n) => one(m, `sb${n + 1}`))].filter((x): x is Msg => x !== null);
}

export function GravityAnnouncement({ bar, storeBar, home = false, full }: { bar: TopStripData | null; storeBar?: StoreBar; home?: boolean; full: boolean }) {
  const [i, setI] = useState(0);
  const cfg = gravityCfg.ann;
  const sbMessages = storeBarMessages(storeBar, home);
  const count = sbMessages.length + (bar ? 1 + (bar.items?.length ?? 0) + (bar.phone ? 1 : 0) + (bar.email ? 1 : 0) : 0);
  useEffect(() => {
    if (cfg.mode !== 'slider' || !cfg.autoplay || count < 2) return;
    const id = window.setInterval(() => setI(n => n + 1), cfg.delay * 1000);
    return () => window.clearInterval(id);
  }, [cfg.mode, cfg.autoplay, cfg.delay, count]);
  if (!bar && sbMessages.length === 0) return null;
  const messages: { key: string; node: React.ReactNode }[] = [...sbMessages];
  const bg = storeBar?.bgColor || bar?.bg || undefined;
  const fg = storeBar?.textColor || bar?.color || undefined;
  if (bar?.text) messages.push({ key: 't', node: bar.text });
  if (bar?.phone) messages.push({ key: 'p', node: <a href={`tel:${bar.phone}`}>{bar.phone}</a> });
  if (bar?.email) messages.push({ key: 'e', node: <a href={`mailto:${bar.email}`}>{bar.email}</a> });
  for (const it of bar?.items ?? []) {
    if (it.kind === 'text' && it.label) messages.push({ key: it.id ?? it.label, node: it.label });
    else if (it.url && it.label) messages.push({ key: it.id ?? it.label, node: <a href={it.url}>{it.label}</a> });
  }
  if (messages.length === 0) return null;
  if (cfg.mode !== 'marquee') {
    const idx = cfg.mode === 'static' ? 0 : ((i % messages.length) + messages.length) % messages.length;
    return (
      <div className="gx-ann" role="region" aria-label="Announcements">
        <div className={`gx-ann-pill gx-ann-one ${full ? 'is-full' : ''}`} style={{ background: bg, color: fg }}>
          {cfg.mode === 'slider' && cfg.arrows && messages.length > 1 && <button type="button" className="gx-ann-arrow" aria-label="Previous" onClick={() => setI(n => n - 1)}><ChevronLeft size={16} aria-hidden /></button>}
          <span key={`${idx}-${cfg.effect}`} className={`gx-ann-msg is-${cfg.effect}`} aria-live="polite">{messages[idx].node}</span>
          {cfg.mode === 'slider' && cfg.arrows && messages.length > 1 && <button type="button" className="gx-ann-arrow" aria-label="Next" onClick={() => setI(n => n + 1)}><ChevronRight size={16} aria-hidden /></button>}
        </div>
      </div>
    );
  }

  // Repeat the set until one half of the track is wider than a wide screen, then the track slides half of itself.
  const reps = Math.max(2, Math.ceil(12 / messages.length));
  const half = Array.from({ length: reps }, (_, r) => (
    <Fragment key={r}>
      {messages.map(m => (
        <span key={`${r}-${m.key}`} className="gx-ann-item">{m.node}<i className="gx-ann-dot" aria-hidden /></span>
      ))}
    </Fragment>
  ));
  return (
    <div className="gx-ann" role="region" aria-label="Announcements">
      <div className={`gx-ann-pill ${full ? 'is-full' : ''}`} style={{ background: bg, color: fg }}>
        <div className="gx-ann-track">{half}<span aria-hidden style={{ display: 'contents' }}>{half}</span></div>
      </div>
    </div>
  );
}
