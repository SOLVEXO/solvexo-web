import { useEffect, useState } from 'react';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import { freshcartTheme as t } from '../theme.config';

const SEEN_KEY = 'freshcart:preloader';

/** Intro screen: the FreshCart line-drawn cart animation (like theme-1's Loading), then a fade away. The seller picks when it shows, the background, the video and how long it stays (Theme settings > Effects). */
export function FreshcartPreloader() {
  const { store } = useStorefront();
  const cfg = t.preloader;
  const [phase, setPhase] = useState<'show' | 'leaving' | 'gone'>(() => {
    try {
      if (cfg.mode === 'hide') return 'gone';
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'gone';
      if (cfg.mode === 'once' && sessionStorage.getItem(SEEN_KEY)) return 'gone';
    } catch { /* storage blocked: just show it */ }
    return 'show';
  });

  useEffect(() => {
    if (phase !== 'show') return;
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
    const ms = Math.round(cfg.seconds * 1000);
    const a = window.setTimeout(() => setPhase('leaving'), ms);
    const b = window.setTimeout(() => setPhase('gone'), ms + 550);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [phase, cfg.seconds]);

  if (phase === 'gone') return null;
  const ink = cfg.tone === 'light' ? '#ffffff' : t.colors.accent;

  return (
    <div className={`fc-preloader ${phase === 'leaving' ? 'is-leaving' : ''}`} style={{ background: cfg.bg }} role="status" aria-label={store.name}>
      <style>{FC_CART_CSS}</style>
      {cfg.video ? (
        <video src={cfg.video} autoPlay muted loop playsInline aria-hidden className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="fc-cart-wrap">
          <svg className="fc-cart" role="img" aria-label="Shopping cart line animation" viewBox="0 0 128 128" width="128px" height="128px" xmlns="http://www.w3.org/2000/svg" style={{ color: ink }}>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={8}>
              <g className="fc-cart__track" stroke="hsla(0,10%,10%,0.1)">
                <polyline points="4,4 21,4 26,22 124,22 112,64 35,64 39,80 106,80" />
                <circle cx={43} cy={111} r={13} />
                <circle cx={102} cy={111} r={13} />
              </g>
              <g className="fc-cart__lines" stroke="currentColor">
                <polyline className="fc-cart__top" points="4,4 21,4 26,22 124,22 112,64 35,64 39,80 106,80" strokeDasharray="338 338" strokeDashoffset={-338} />
                <g className="fc-cart__wheel1" transform="rotate(-90,43,111)">
                  <circle className="fc-cart__wheel-stroke" cx={43} cy={111} r={13} strokeDasharray="81.68 81.68" strokeDashoffset="81.68" />
                </g>
                <g className="fc-cart__wheel2" transform="rotate(90,102,111)">
                  <circle className="fc-cart__wheel-stroke" cx={102} cy={111} r={13} strokeDasharray="81.68 81.68" strokeDashoffset="81.68" />
                </g>
              </g>
            </g>
          </svg>
          <p className="fc-cart-label" style={{ color: ink }}>Loading ......</p>
        </div>
      )}
    </div>
  );
}

const FC_CART_CSS = `
.fc-cart-wrap { text-align: center; max-width: 20rem; width: 100%; }
.fc-cart { display: block; margin: 0 auto 1.5em auto; width: 8rem; height: 8rem; }
.fc-cart__lines, .fc-cart__top, .fc-cart__wheel1, .fc-cart__wheel2, .fc-cart__wheel-stroke { animation: fcCartLines 2s ease-in-out infinite; }
.fc-cart__lines { stroke: rgb(37, 244, 140); }
.fc-cart__top { animation-name: fcCartTop; }
.fc-cart__wheel1 { animation-name: fcCartWheel1; transform: rotate(-0.25turn); transform-origin: 43px 111px; }
.fc-cart__wheel2 { animation-name: fcCartWheel2; transform: rotate(0.25turn); transform-origin: 102px 111px; }
.fc-cart__wheel-stroke { animation-name: fcCartWheelStroke; }
.fc-cart__track { stroke: rgba(23, 28, 26, 0.1); transition: stroke .3s; }
.fc-cart-label { font-size: 1rem; font-weight: 700; }
@keyframes fcCartLines { from, to { opacity: 0; } 8%, 92% { opacity: 1; } }
@keyframes fcCartTop { from { stroke-dashoffset: -338; } 50% { stroke-dashoffset: 0; } to { stroke-dashoffset: 338; } }
@keyframes fcCartWheel1 { from { transform: rotate(-0.25turn); } to { transform: rotate(2.75turn); } }
@keyframes fcCartWheel2 { from { transform: rotate(0.25turn); } to { transform: rotate(3.25turn); } }
@keyframes fcCartWheelStroke { from, to { stroke-dashoffset: 81.68; } 50% { stroke-dashoffset: 40.84; } }
`;