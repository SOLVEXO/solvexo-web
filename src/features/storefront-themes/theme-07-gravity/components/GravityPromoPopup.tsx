import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { gravityCfg } from '../gravitySettings';
import '../gravity-chrome.css';

const KEY = 'gv-promo-seen';

function seenRecently(days: number): boolean {
  try {
    const at = Number(localStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < days * 86_400_000;
  } catch {
    return false;
  }
}

/** Promo popup (Theme settings -> Promo popup): opens after a delay, remembered for N days after it is closed. */
export function GravityPromoPopup() {
  const cfg = gravityCfg.promo;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const framed = typeof window !== 'undefined' && window.self !== window.top;
    if (!cfg.show || framed || seenRecently(cfg.days)) return;
    const id = window.setTimeout(() => setOpen(true), cfg.delay * 1000);
    return () => window.clearTimeout(id);
  }, [cfg.show, cfg.delay, cfg.days]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  if (!open) return null;
  function close() {
    try { localStorage.setItem(KEY, String(Date.now())); } catch { /* the popup shows again next visit */ }
    setOpen(false);
  }
  const internal = cfg.link.startsWith('/');
  const external = cfg.link.startsWith('https://');
  return (
    <div className="gx-promo" role="dialog" aria-modal="true" aria-label={cfg.heading} onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <div className={`gx-promo-box ${cfg.image ? 'has-img' : ''}`}>
        <button type="button" className="gx-promo-x" aria-label={ts('common.close', 'Close')} onClick={close}><X size={18} aria-hidden /></button>
        {cfg.image && <img src={cfg.image} alt="" />}
        <div className="gx-promo-body">
          <h2>{cfg.heading}</h2>
          {cfg.text && <p>{cfg.text}</p>}
          {cfg.button && internal && <Link to={cfg.link} className="gxl-btn" onClick={close}>{cfg.button}</Link>}
          {cfg.button && external && <a href={cfg.link} className="gxl-btn" rel="noopener noreferrer" onClick={close}>{cfg.button}</a>}
        </div>
      </div>
    </div>
  );
}
