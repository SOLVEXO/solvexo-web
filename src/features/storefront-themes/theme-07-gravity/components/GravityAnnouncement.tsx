import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Info, PartyPopper, Percent, Tag, Truck, X, type LucideIcon } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { gravityCfg } from '../gravitySettings';
import type { TopStripData } from '@/features/storefront/chrome/ChromeTopStrip';
import type { PublicStoreData } from '@/api/services/store';
import {
  SAFE_ANNOUNCEMENT_LINK, rememberAnnouncementDismiss, wasAnnouncementDismissed, useAnnouncementCountdown, useAnnouncementDevice,
} from '../../core/announcement';
import '../gravity-chrome.css';

/**
 * Gravity's announcement bar: a 940px dark pill, 39px high, with the messages scrolling as a slow marquee
 * (60s per loop). It is not sticky, and it grows to full width together with the header on the first scroll.
 * It carries the seller's Announcement bar (dismiss, countdown, device, icon, per-message colours, bottom line)
 * followed by the header's top-bar text, phone, email and plain-text items; no bar when there is nothing.
 */
type StoreBar = PublicStoreData['announcementBar'] | undefined;
type Msg = { key: string; node: ReactNode; bg?: string | null; fg?: string | null };

const ICON: Record<string, LucideIcon> = { info: Info, sale: Percent, coupon: Tag, warning: AlertTriangle, shipping: Truck, holiday: PartyPopper };

/** The seller's Announcement bar (Customize -> Announcement bar) as Gravity messages. */
function storeBarMessages(sb: StoreBar): Msg[] {
  if (!sb) return [];
  const all = [
    { message: sb.message, ctaLabel: sb.ctaLabel, ctaLink: sb.ctaLink, couponCode: sb.couponCode, icon: sb.messageIcon, bg: sb.messageBg, fg: sb.messageFg, hidden: false },
    ...(sb.moreMessages ?? []),
  ];
  return all.filter(m => m.message && !m.hidden).map((m, n) => {
    const link = m.ctaLink && SAFE_ANNOUNCEMENT_LINK.test(m.ctaLink) ? m.ctaLink : null;
    const Icon = sb.showIcon === false ? null : ICON[m.icon ?? sb.type] ?? ICON[sb.type] ?? Info;
    return {
      key: `sb${n}`,
      bg: m.bg,
      fg: m.fg,
      node: (
        <>
          {Icon && <Icon size={14} aria-hidden style={{ display: 'inline', verticalAlign: '-2px', marginInlineEnd: 6 }} />}
          {link && !m.ctaLabel ? <a href={link}>{m.message}</a> : m.message}
          {link && m.ctaLabel ? <> <a href={link}>{m.ctaLabel}</a></> : null}
          {m.couponCode ? <> <strong>{m.couponCode}</strong></> : null}
        </>
      ),
    };
  });
}

export function GravityAnnouncement({ storeId, bar, storeBar, home = false, full }: { storeId: string; bar: TopStripData | null; storeBar?: StoreBar; home?: boolean; full: boolean }) {
  const [i, setI] = useState(0);
  const [closedId, setClosedId] = useState<string | null>(null);
  const cfg = gravityCfg.ann;
  const countdown = useAnnouncementCountdown(storeBar?.countdownEndAt);
  const onThisDevice = useAnnouncementDevice(storeBar?.device);
  const fromStore = storeBarMessages(storeBar);
  // Any change to the wording brings a dismissed bar back.
  const dismissFor = storeBar?.dismissFor ?? 'forever';
  const id = `store:${storeId}:${[storeBar?.message, ...(storeBar?.moreMessages ?? []).map(m => m.message)].join('|')}`;
  const showStore = fromStore.length > 0 && onThisDevice && !(storeBar?.showOn === 'home' && !home)
    && closedId !== id && !wasAnnouncementDismissed(id, dismissFor);

  const messages: Msg[] = showStore ? [...fromStore] : [];
  if (showStore && countdown) messages.push({ key: 'cd', node: <b aria-label={ts('pg.ends_in_time', 'Ends in {{time}}', { time: countdown })}>{countdown}</b> });
  if (bar?.text) messages.push({ key: 't', node: bar.text });
  if (bar?.phone) messages.push({ key: 'p', node: <a href={`tel:${bar.phone}`}>{bar.phone}</a> });
  if (bar?.email) messages.push({ key: 'e', node: <a href={`mailto:${bar.email}`}>{bar.email}</a> });
  for (const it of bar?.items ?? []) {
    if (it.kind === 'text' && it.label) messages.push({ key: it.id ?? it.label, node: it.label });
    else if (it.url && it.label) messages.push({ key: it.id ?? it.label, node: <a href={it.url}>{it.label}</a> });
  }

  const count = messages.length;
  useEffect(() => {
    if (cfg.mode !== 'slider' || !cfg.autoplay || count < 2) return;
    const timer = window.setInterval(() => setI(n => n + 1), cfg.delay * 1000);
    return () => window.clearInterval(timer);
  }, [cfg.mode, cfg.autoplay, cfg.delay, count]);
  if (count === 0) return null;

  const from = (showStore && storeBar?.bgColor) || bar?.bg || undefined;
  const fg = (showStore && storeBar?.textColor) || bar?.color || undefined;
  const style: CSSProperties = {
    background: showStore && storeBar?.bgColor2 && from ? `linear-gradient(90deg, ${from}, ${storeBar.bgColor2})` : from,
    color: fg,
    ...(showStore && storeBar?.borderColor ? { borderBottom: `1px solid ${storeBar.borderColor}` } : {}),
    ...(showStore && storeBar?.fontSizePx ? { fontSize: storeBar.fontSizePx, height: 'auto', minHeight: 39 } : {}),
    ...(showStore && storeBar?.bold ? { fontWeight: 700 } : {}),
    ...(showStore && storeBar?.uppercase ? { textTransform: 'uppercase' } : {}),
  };
  const close = showStore && storeBar?.closable !== false ? (
    <button type="button" className="gx-ann-arrow gx-ann-close" aria-label={ts('pg.dismiss_announcement', 'Dismiss announcement')}
      onClick={() => { rememberAnnouncementDismiss(id, dismissFor); setClosedId(id); }}>
      <X size={15} aria-hidden />
    </button>
  ) : null;

  if (cfg.mode !== 'marquee') {
    const idx = cfg.mode === 'static' ? 0 : ((i % count) + count) % count;
    const current = messages[idx];
    const arrows = cfg.mode === 'slider' && cfg.arrows && count > 1;
    return (
      <div className="gx-ann" role="region" aria-label={ts('pg.announcement', 'Announcement')}>
        <div className={`gx-ann-pill gx-ann-one ${full ? 'is-full' : ''}`} style={{ ...style, ...(current.bg ? { background: current.bg } : {}), ...(current.fg ? { color: current.fg } : {}) }}>
          {arrows && <button type="button" className="gx-ann-arrow" aria-label={ts('pg.previous_announcement', 'Previous announcement')} onClick={() => setI(n => n - 1)}><ChevronLeft size={16} aria-hidden /></button>}
          <span key={`${idx}-${cfg.effect}`} className={`gx-ann-msg is-${cfg.effect}`} aria-live="polite">{current.node}</span>
          {arrows && <button type="button" className="gx-ann-arrow" aria-label={ts('pg.next_announcement', 'Next announcement')} onClick={() => setI(n => n + 1)}><ChevronRight size={16} aria-hidden /></button>}
          {close}
        </div>
      </div>
    );
  }

  // Repeat the set until one half of the track is wider than a wide screen, then the track slides half of itself.
  const reps = Math.max(2, Math.ceil(12 / count));
  const half = Array.from({ length: reps }, (_, r) => (
    <Fragment key={r}>
      {messages.map(m => (
        <span key={`${r}-${m.key}`} className="gx-ann-item" style={m.bg || m.fg ? { background: m.bg ?? undefined, color: m.fg ?? undefined, paddingBlock: 12, paddingInlineStart: 24, marginInlineEnd: 24 } : undefined}>{m.node}<i className="gx-ann-dot" aria-hidden /></span>
      ))}
    </Fragment>
  ));
  return (
    <div className="gx-ann" role="region" aria-label={ts('pg.announcement', 'Announcement')}>
      <div className={`gx-ann-pill ${full ? 'is-full' : ''}`} style={{ ...style, position: 'relative' }}>
        <div className="gx-ann-track">{half}<span aria-hidden style={{ display: 'contents' }}>{half}</span></div>
        {close && <span style={{ position: 'absolute', insetInlineEnd: 8, top: 0, bottom: 0, display: 'flex', alignItems: 'center', paddingInlineStart: 8, background: 'inherit' }}>{close}</span>}
      </div>
    </div>
  );
}
