/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useState, type FormEvent } from 'react';
import { ts } from '@/utils/tStatic';
import { apiSubscribeNewsletter } from '@/api/services/newsletter';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { GxLink } from './gravityHero';
import '../gravity-banner.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const num = (v: unknown, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? Math.min(max, Math.max(min, n)) : d; };
const HEIGHT: Record<string, string> = { full: '100svh', two_third: '66svh', half: '50svh', one_third: '33svh', auto: 'auto' };
const POS = (v: unknown, d: string) => (/^(top|middle|bottom)_(left|center|right)$/.test(String(v)) ? String(v) : d);

/**
 * Image banner: a full-width photo or video with an optional dark overlay and one block of copy placed at any of nine positions
 * (its own setting for phones). Sub heading, heading (light, extra large), text and a button.
 */
export function GravityImageBanner({ settings }: { settings: Record<string, any> }) {
  const img = text(settings.imageUrl);
  const imgMobile = text(settings.imageMobileUrl) || img;
  const video = text(settings.videoUrl);
  if (!img && !video) return null;
  const pos = POS(settings.position, 'bottom_right');
  const posM = POS(settings.positionMobile, 'middle_center');
  const alignOf = (v: unknown, d: string) => (v === 'left' || v === 'center' || v === 'right' ? String(v) : d);
  const width = settings.width === 'container' ? 'container' : settings.width === 'custom' ? 'custom' : 'full';
  const upper = settings.headingCase === 'upper';
  const sizeClass = settings.headingSize === 'xl' ? 'is-xl' : 'is-xxl';
  return (
    <section
      className={`gxh-sec gxb ${width === 'container' ? 'is-container' : ''}`}
      style={{
        ['--gxh-pt' as string]: `${num(settings.spacingTop, 0, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 0, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)',
        ['--gxb-h' as string]: HEIGHT[String(settings.height)] ?? HEIGHT.full, ['--gxb-hm' as string]: HEIGHT[String(settings.heightMobile)] ?? HEIGHT.two_third,
        ['--gxb-overlay' as string]: String(num(settings.overlay, 20, 0, 100) / 100), ['--gxb-max' as string]: width === 'custom' ? `${num(settings.customWidth, 1480, 600, 2400)}px` : '100%',
      }}
    >
      <div className="gxb-frame">
        {video
          ? <video className="gxb-media" src={video} autoPlay muted loop playsInline poster={img || undefined} />
          : <picture><source media="(max-width: 640px)" srcSet={imgMobile} /><img className="gxb-media" src={img} alt={text(settings.heading)} loading="lazy" /></picture>}
        <div className="gxb-shade" />
        <div className={`gxb-copy pos-${pos} posm-${posM}`} style={{ ['--gxb-w' as string]: `${num(settings.contentWidth, 660, 240, 1400)}px`, ['--gxb-ta' as string]: alignOf(settings.align, 'right'), ['--gxb-tam' as string]: alignOf(settings.alignMobile, 'right') }}>
          <div className="gxb-box">
            {text(settings.subheading) && <span className={`gxb-sub ${settings.subStyle === 'plain' ? '' : 'is-pill'}`}>{upper || settings.subCase === 'upper' ? text(settings.subheading).toUpperCase() : text(settings.subheading)}</span>}
            {text(settings.heading) && <h2 className={`gxb-h ${sizeClass}`} style={{ fontWeight: settings.headingWeight === 'bold' ? 700 : settings.headingWeight === 'regular' ? 400 : 300, textTransform: upper ? 'uppercase' : undefined }}>{text(settings.heading)}</h2>}
            {text(settings.text) && <p className="gxb-p">{text(settings.text)}</p>}
            {text(settings.buttonLabel) && <GxLink link={settings.link} className={`gxh-btn ${settings.buttonType === 'primary' ? '' : 'is-ghost'}`}>{text(settings.buttonLabel)}</GxLink>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Newsletter: a dark band with a light heading and one underlined email field with a Subscribe button (inline or stacked). */
export function GravityNewsletter({ settings }: { settings: Record<string, any> }) {
  const { store } = useStorefront();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setState('busy');
    try {
      const res = await apiSubscribeNewsletter(email.trim(), { storeId: store.storeId, source: 'store_section' });
      setMsg(res.data?.pendingConfirmation ? (res.message || ts('pg.almost_done_check_your_inbox_to_confirm', 'Almost done - check your inbox to confirm.')) : text(settings.successMessage) || ts('gv.subscribed', "Thank you, you're subscribed."));
      setState('done'); setEmail('');
    } catch (err: any) {
      setMsg(err?.response?.data?.message || ts('gv.subscribeFailed', 'Could not subscribe. Please try again.'));
      setState('error');
    }
  };
  const stack = settings.layout === 'stack';
  return (
    <section className="gxh-sec gxn" style={{ ['--gxh-pt' as string]: `${num(settings.spacingTop, 122, 0, 300)}px`, ['--gxh-pb' as string]: `${num(settings.spacingBottom, 122, 0, 300)}px`, paddingTop: 'var(--gxh-pt)', paddingBottom: 'var(--gxh-pb)', ['--gxn-w' as string]: `${num(settings.width, 1720, 500, 1720)}px` }}>
      <div className={`gxn-in ${stack ? 'is-stack' : ''}`}>
        <div className="gxn-copy">
          {text(settings.subheading) && <p className="gxn-sub">{text(settings.subheading)}</p>}
          <h2 style={{ fontWeight: settings.headingWeight === 'bold' ? 700 : settings.headingWeight === 'medium' ? 500 : 300 }}>{text(settings.heading) || 'Get the Latest Trends, Tips and Exclusive Offers Delivered to Inbox'}</h2>
        </div>
        <form className="gxn-form" onSubmit={submit} noValidate>
          <label className="gxn-field">
            <span className="gxn-label">{ts('gv.emailLabel', 'Enter your email address')} *</span>
            <input type="email" required value={email} onChange={e => { setEmail(e.target.value); if (state !== 'idle') setState('idle'); }} autoComplete="email" aria-invalid={state === 'error'} />
          </label>
          <button type="submit" className="gxn-btn" disabled={state === 'busy'}>{state === 'busy' ? ts('pg.word_subscribing', 'Subscribing…') : text(settings.buttonLabel) || ts('gv.subscribe', 'Subscribe')}</button>
          {(state === 'done' || state === 'error') && <p className={`gxn-msg ${state === 'error' ? 'is-err' : ''}`} role="status">{msg}</p>}
        </form>
      </div>
    </section>
  );
}
