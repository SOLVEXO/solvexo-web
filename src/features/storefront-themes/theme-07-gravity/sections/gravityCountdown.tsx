/* eslint-disable @typescript-eslint/no-explicit-any -- section settings are seller-authored JSON */
import { useEffect, useRef, useState } from 'react';
import type { Block } from '@/api/services/storefrontTypes';
import { ts } from '@/utils/tStatic';
import { PreviewBlock } from '../../previewInspector';
import { GxLink } from './gravityHero';
import '../gravity-home.css';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const two = (n: number) => String(Math.max(0, n)).padStart(2, '0');

/** Accepts "dd-mm-yyyy hh:mm:ss" (the Gravity format) or any ISO date; returns epoch ms or null. */
export function parseTarget(v: string): number | null {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(v.trim());
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)).getTime();
  const t = Date.parse(v);
  return Number.isNaN(t) ? null : t;
}

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: two(Math.floor(s / 86400)), h: two(Math.floor((s % 86400) / 3600)), m: two(Math.floor((s % 3600) / 60)), s: two(s % 60) };
}

/** One number box. When its value changes the old one fades out (.35s), the text is swapped 180ms later and fades back in. */
function Unit({ value, label }: { value: string; label: string }) {
  const [shown, setShown] = useState(value);
  const [fading, setFading] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setFading(true);
    const t = window.setTimeout(() => { setShown(value); setFading(false); }, 180);
    return () => window.clearTimeout(t);
  }, [value]);
  return (
    <div className="gxd-box">
      <span className={`gxd-num ${shown.length > 2 ? 'is-3' : ''} ${fading ? 'is-updating' : ''}`}>{shown}</span>
      <span className="gxd-lab">{label}</span>
    </div>
  );
}

/** Countdown: four big boxes (days, hours, minutes, seconds) beside two tilted photo columns that scroll in opposite directions. */
export function GravityCountdown({ settings, blocks }: { settings: Record<string, any>; blocks: Block[] }) {
  const target = parseTarget(text(settings.endDate));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (target === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [target]);
  const left = target === null ? { d: '00', h: '00', m: '00', s: '00' } : parts(target - now);
  const imgs = blocks.map(b => text((b.settings as any)?.imageUrl)).filter(Boolean);
  const colA = imgs.filter((_, i) => i % 2 === 0);
  const colB = imgs.filter((_, i) => i % 2 === 1);
  const dark = settings.theme !== 'light';
  return (
    <section className={`gxh-sec gxd ${dark ? 'is-dark' : ''}`}>
      <div className="gxh-wrap gxd-in">
        <div className="gxd-copy">
          {text(settings.heading) && <h2>{text(settings.heading)}</h2>}
          {text(settings.text) && <p>{text(settings.text)}</p>}
          <div className="gxd-boxes" role="timer" aria-live="off">
            <Unit value={left.d} label={ts('gv.days', 'Days')} />
            <Unit value={left.h} label={ts('gv.hours', 'Hours')} />
            <Unit value={left.m} label={ts('gv.minutes', 'Minutes')} />
            <Unit value={left.s} label={ts('gv.seconds', 'Seconds')} />
          </div>
          {text(settings.buttonLabel) && <GxLink link={settings.link} className="gxh-btn gxd-btn">{text(settings.buttonLabel)}</GxLink>}
        </div>
        {imgs.length > 0 && (
          <div className="gxd-cols" aria-hidden>
            {[colA, colB].map((col, ci) => (
              <div key={ci} className={`gxd-col ${ci === 0 ? 'is-down' : 'is-up'}`}>
                <div className="gxd-track">
                  {[...col, ...col, ...col, ...col].map((u, i) => <img key={i} src={u} alt="" loading="lazy" />)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: 'none' }}>{blocks.map((b, i) => <PreviewBlock key={String(b._id ?? i)} blockId={String(b._id ?? i)}><span /></PreviewBlock>)}</div>
    </section>
  );
}
