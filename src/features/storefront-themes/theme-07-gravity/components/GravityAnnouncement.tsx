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
export function GravityAnnouncement({ bar, full }: { bar: TopStripData | null; full: boolean }) {
  const [i, setI] = useState(0);
  const cfg = gravityCfg.ann;
  const count = bar ? 1 + (bar.items?.length ?? 0) + (bar.phone ? 1 : 0) + (bar.email ? 1 : 0) : 0;
  useEffect(() => {
    if (cfg.mode !== 'slider' || !cfg.autoplay || count < 2) return;
    const id = window.setInterval(() => setI(n => n + 1), cfg.delay * 1000);
    return () => window.clearInterval(id);
  }, [cfg.mode, cfg.autoplay, cfg.delay, count]);
  if (!bar) return null;
  const messages: { key: string; node: React.ReactNode }[] = [];
  if (bar.text) messages.push({ key: 't', node: bar.text });
  if (bar.phone) messages.push({ key: 'p', node: <a href={`tel:${bar.phone}`}>{bar.phone}</a> });
  if (bar.email) messages.push({ key: 'e', node: <a href={`mailto:${bar.email}`}>{bar.email}</a> });
  for (const it of bar.items) {
    if (it.kind === 'text' && it.label) messages.push({ key: it.id ?? it.label, node: it.label });
    else if (it.url && it.label) messages.push({ key: it.id ?? it.label, node: <a href={it.url}>{it.label}</a> });
  }
  if (messages.length === 0) return null;
  if (cfg.mode !== 'marquee') {
    const idx = cfg.mode === 'static' ? 0 : ((i % messages.length) + messages.length) % messages.length;
    return (
      <div className="gx-ann" role="region" aria-label="Announcements">
        <div className={`gx-ann-pill gx-ann-one ${full ? 'is-full' : ''}`} style={{ background: bar.bg ?? undefined, color: bar.color ?? undefined }}>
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
      <div className={`gx-ann-pill ${full ? 'is-full' : ''}`} style={{ background: bar.bg ?? undefined, color: bar.color ?? undefined }}>
        <div className="gx-ann-track">{half}<span aria-hidden style={{ display: 'contents' }}>{half}</span></div>
      </div>
    </div>
  );
}
