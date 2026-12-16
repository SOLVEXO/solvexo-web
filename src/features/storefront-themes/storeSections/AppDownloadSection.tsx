import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Eyebrow } from '../Eyebrow';
export { APP_DOWNLOAD_KEY } from './appDownloadDef';

/**
 * "Get our app" section shared by every theme (key `app.download`, a platform-neutral `theme_section`).
 * Real App Store / Google Play badges, optional QR code, phone photo, three layouts and four tones.
 * Only https links are used; a store without a link simply shows no badge.
 */
export const safeUrl = (v: unknown): string => {
  const s = typeof v === 'string' ? v.trim() : '';
  return /^https:\/\/[^\s]+$/i.test(s) ? s : '';
};
const txt = (v: unknown): string => (typeof v === 'string' ? v : '');

function AppleGlyph() {
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>;
}
function PlayGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path fill="#00C3FF" d="M3.6 2.2 13.4 12 3.6 21.8c-.4-.2-.6-.6-.6-1.1V3.3c0-.5.2-.9.6-1.1z" />
      <path fill="#FFD400" d="M16.7 8.7 13.4 12l3.3 3.3 3.8-2.2c.8-.5.8-1.6 0-2.1z" />
      <path fill="#00F076" d="M3.6 2.2c.3-.2.8-.2 1.2.1l11.9 6.4L13.4 12z" />
      <path fill="#FF3A44" d="M3.6 21.8 13.4 12l3.3 3.3L4.8 21.7c-.4.3-.9.3-1.2.1z" />
    </svg>
  );
}

function Badge({ href, kind, white }: { href: string; kind: 'ios' | 'android'; white: boolean }) {
  const bg = white ? '#fff' : '#000';
  const fg = white ? '#000' : '#fff';
  return (
    <a
      href={href} target="_blank" rel="noopener noreferrer"
      aria-label={kind === 'ios' ? 'Download on the App Store' : 'Get it on Google Play'}
      style={{ background: bg, color: fg, border: `1px solid ${white ? '#d1d5db' : '#a6a6a6'}`, borderRadius: 10, display: 'inline-flex', alignItems: 'center', gap: 10, padding: '7px 16px', minWidth: 156, height: 50, textDecoration: 'none', lineHeight: 1.1 }}
    >
      {kind === 'ios' ? <AppleGlyph /> : <PlayGlyph />}
      <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'start' }}>
        <span style={{ fontSize: 10, letterSpacing: '.02em' }}>{kind === 'ios' ? 'Download on the' : 'GET IT ON'}</span>
        <span style={{ fontSize: 19, fontWeight: 600, marginTop: 1 }}>{kind === 'ios' ? 'App Store' : 'Google Play'}</span>
      </span>
    </a>
  );
}

function Qr({ url, label, fg }: { url: string; label: string; fg: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(url, { margin: 1, width: 224, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } })
      .then(d => { if (live) setSrc(d); }).catch(() => { if (live) setSrc(''); });
    return () => { live = false; };
  }, [url]);
  if (!src) return null;
  return (
    <figure style={{ margin: 0, textAlign: 'center', color: fg }}>
      <img src={src} alt="QR code to download the app" width={112} height={112} style={{ background: '#fff', padding: 6, borderRadius: 12, display: 'block', margin: '0 auto' }} />
      {label && <figcaption style={{ fontSize: 12, marginTop: 6, opacity: 0.85 }}>{label}</figcaption>}
    </figure>
  );
}

export function AppDownloadSection({ settings }: { settings: Record<string, any> }) {
  const s = settings ?? {};
  const ios = safeUrl(s.iosUrl);
  const android = safeUrl(s.androidUrl);
  const qrTarget = safeUrl(s.qrUrl) || ios || android;
  const showQr = s.showQr !== 'no' && !!qrTarget;
  const layout = ['split', 'banner', 'strip'].includes(s.layout) ? s.layout : 'split';
  const tone = ['dark', 'light', 'plain', 'custom'].includes(s.tone) ? s.tone : 'dark';
  const custom = tone === 'custom';
  const bg = custom && /^#[0-9a-f]{3,8}$/i.test(txt(s.bgColor)) ? s.bgColor : tone === 'dark' ? '#111827' : tone === 'light' ? 'rgba(127,127,127,.12)' : 'transparent';
  const fg = custom && /^#[0-9a-f]{3,8}$/i.test(txt(s.textColor)) ? s.textColor : tone === 'dark' ? '#fff' : 'inherit';
  const white = s.badgeTone === 'white' || (s.badgeTone !== 'black' && tone === 'dark');
  const image = txt(s.imageUrl);
  const heading = txt(s.heading); const text = txt(s.text); const eyebrow = txt(s.eyebrow);
  if (!ios && !android && !heading && !image) return null;

  const copy = (center: boolean) => (
    <div style={{ flex: '1 1 320px', minWidth: 0, textAlign: center ? 'center' : 'start' }}>
      {eyebrow && <Eyebrow style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', opacity: 0.75 }}>{eyebrow}</Eyebrow>}
      {heading && <h2 className="sx-h2" style={{ margin: 0, fontSize: layout === 'strip' ? 22 : 'clamp(24px,3.4vw,38px)', lineHeight: 1.15 }}>{heading}</h2>}
      {text && <p style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.6, opacity: 0.85, maxWidth: 520, marginInline: center ? 'auto' : undefined }}>{text}</p>}
    </div>
  );
  const buttons = (center: boolean) => (ios || android || showQr) && (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: center ? 'center' : 'flex-start', marginTop: layout === 'strip' ? 0 : 22 }}>
      {ios && <Badge href={ios} kind="ios" white={white} />}
      {android && <Badge href={android} kind="android" white={white} />}
      {showQr && <Qr url={qrTarget} label={txt(s.qrLabel)} fg={fg} />}
    </div>
  );

  const box: React.CSSProperties = { maxWidth: 1200, margin: '0 auto', padding: '0 16px' };
  const wrap: React.CSSProperties = { background: bg, color: fg };

  if (layout === 'strip') {
    return (
      <section style={{ ...wrap, padding: '22px 0' }} aria-label={heading || 'Download our app'}>
        <div style={{ ...box, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          {copy(false)}
          {buttons(false)}
        </div>
      </section>
    );
  }
  if (layout === 'banner') {
    return (
      <section style={{ padding: '32px 0' }} aria-label={heading || 'Download our app'}>
        <div style={box}>
          <div style={{ ...wrap, borderRadius: 28, padding: 'clamp(28px,5vw,56px) 24px', textAlign: 'center', overflow: 'hidden' }}>
            {image && <img src={image} alt="" loading="lazy" style={{ maxHeight: 220, maxWidth: '100%', objectFit: 'contain', margin: '0 auto 22px', display: 'block' }} />}
            {copy(true)}
            {buttons(true)}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section style={{ ...wrap, padding: 'clamp(36px,6vw,72px) 0' }} aria-label={heading || 'Download our app'}>
      <div style={{ ...box, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 32 }}>
        <div style={{ flex: '1 1 340px', minWidth: 0 }}>
          {copy(false)}
          {buttons(false)}
        </div>
        {image && <img src={image} alt="" loading="lazy" style={{ flex: '0 1 340px', width: 'min(100%,340px)', maxHeight: 420, objectFit: 'contain' }} />}
      </div>
    </section>
  );
}

/** Footer column version: badges stacked, QR under them. Settings: iosUrl, androidUrl, showQr, qrUrl, qrLabel, badgeTone. */
export function FooterAppBlock({ settings, center }: { settings: Record<string, any>; center?: boolean }) {
  const s = settings ?? {};
  const ios = safeUrl(s.iosUrl);
  const android = safeUrl(s.androidUrl);
  const qrTarget = safeUrl(s.qrUrl) || ios || android;
  const showQr = s.showQr !== 'no' && !!qrTarget;
  const white = s.badgeTone === 'white';
  if (!ios && !android && !showQr) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: center ? 'center' : 'flex-start' }}>
      {ios && <Badge href={ios} kind="ios" white={white} />}
      {android && <Badge href={android} kind="android" white={white} />}
      {showQr && <Qr url={qrTarget} label={typeof s.qrLabel === 'string' ? s.qrLabel : ''} fg="inherit" />}
    </div>
  );
}
