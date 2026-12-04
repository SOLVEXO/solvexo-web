import { useEffect, useState } from 'react';
import { ts } from '@/utils/tStatic';
import { gravityCfg } from '../gravitySettings';
import '../gravity-chrome.css';

const KEY = 'gv-age-ok';

function readOk(days: number): boolean {
  try {
    const at = Number(localStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < days * 86_400_000;
  } catch {
    return false;
  }
}

/** Age verification popup (Gravity "Age verification" settings): blocks the page until the visitor confirms, remembered for N days. */
export function GravityAgeGate() {
  const cfg = gravityCfg.age;
  const [open, setOpen] = useState(false);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    // Never inside the editor preview frame.
    const framed = typeof window !== 'undefined' && window.self !== window.top;
    setOpen(cfg.enabled && !framed && !readOk(cfg.days));
  }, [cfg.enabled, cfg.days]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;
  const accept = () => {
    try { localStorage.setItem(KEY, String(Date.now())); } catch { /* private mode: the popup shows again next visit */ }
    setOpen(false);
  };
  return (
    <div className={`gx-age ${cfg.dark ? 'is-dark' : 'is-light'}`} role="dialog" aria-modal="true" aria-labelledby="gx-age-h">
      <div className="gx-age-box">
        <h2 id="gx-age-h">{cfg.heading}</h2>
        <p>{declined ? cfg.warning : cfg.text}</p>
        {!declined && (
          <div className="gx-age-btns">
            <button type="button" className="gx-age-yes" onClick={accept}>{cfg.accept}</button>
            <button type="button" className="gx-age-no" onClick={() => setDeclined(true)}>{cfg.decline}</button>
          </div>
        )}
        {declined && <button type="button" className="gx-age-no" onClick={() => setDeclined(false)}>{ts('common.back', 'Back')}</button>}
      </div>
    </div>
  );
}
