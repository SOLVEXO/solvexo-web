import { useEffect, useId, useState } from 'react';

/** "Play only this part": one bar with two handles. The left handle is where the video starts, the right one where it stops.
 *  The bar's length is the video's own length (read from the file). A link that cannot be read this way (YouTube, Vimeo, a page)
 *  gets two plain number boxes instead. 0 / empty = the beginning / the end. */

export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const CSS = `
.vrb-track{position:relative;height:28px}
.vrb-rail{position:absolute;left:0;right:0;top:11px;height:6px;border-radius:3px;background:#d9d6d1}
.vrb-fill{position:absolute;top:11px;height:6px;border-radius:3px;background:var(--color-brand-orange,#e07a5f)}
.vrb-in{position:absolute;left:0;top:0;width:100%;height:28px;margin:0;background:none;pointer-events:none;-webkit-appearance:none;appearance:none}
.vrb-in::-webkit-slider-runnable-track{background:none;height:28px}
.vrb-in::-moz-range-track{background:none}
.vrb-in::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:20px;height:20px;margin-top:4px;border-radius:50%;background:var(--color-brand-orange,#e07a5f);border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.2);cursor:grab}
.vrb-in::-moz-range-thumb{pointer-events:auto;width:14px;height:14px;border-radius:50%;background:var(--color-brand-orange,#e07a5f);border:3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.2);cursor:grab}
.vrb-in:focus-visible::-webkit-slider-thumb{outline:2px solid #111}
`;

export function VideoRangeBar({ url, start, end, onChange }: { url: string; start: number; end: number; onChange: (v: { start: number; end: number }) => void }) {
  const id = useId();
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setDuration(0); setFailed(false); }, [url]);

  const readable = !!url && !/(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(url);
  const total = Math.floor(duration);
  const a = Math.min(start || 0, total || start || 0);
  const b = end > 0 ? Math.min(end, total || end) : total;

  const set = (s: number, e: number) => {
    const ns = Math.max(0, Math.floor(s));
    let ne = Math.max(0, Math.floor(e));
    if (total && ne >= total) ne = 0; // the right handle all the way = "till the end"
    if (ne && ne <= ns) ne = 0;
    onChange({ start: ns, end: ne });
  };

  const hidden = readable && !failed && (
    // eslint-disable-next-line jsx-a11y/media-has-caption -- only reads the length, never shown
    <video src={url} preload="metadata" muted style={{ display: 'none' }} onLoadedMetadata={e => setDuration(e.currentTarget.duration || 0)} onError={() => setFailed(true)} />
  );

  if (!readable || failed || !total) {
    const box = 'w-[96px] rounded-[8px] border border-bone bg-white px-2 py-[6px] text-[12.5px] text-charcoal outline-none focus:border-brand-orange';
    return (
      <div>
        {hidden}
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor={`${id}-s`} className="mb-1 block text-[11.5px] font-medium text-graphite">Start at (seconds)</label>
            <input id={`${id}-s`} type="number" min={0} max={86400} value={start || ''} placeholder="0" onChange={e => set(Number(e.target.value) || 0, end)} className={box} />
          </div>
          <div>
            <label htmlFor={`${id}-e`} className="mb-1 block text-[11.5px] font-medium text-graphite">Stop at (seconds)</label>
            <input id={`${id}-e`} type="number" min={0} max={86400} value={end || ''} placeholder="End" onChange={e => set(start, Number(e.target.value) || 0)} className={box} />
          </div>
        </div>
        <p className="m-0 mt-1 text-[11.5px] text-slate">
          {readable && !failed && !total ? 'Reading the video length…' : 'Empty = the whole video (90 = 1:30). For YouTube both times work; for Vimeo only the start time works.'}
        </p>
      </div>
    );
  }

  return (
    <div>
      <style>{CSS}</style>
      {hidden}
      <div className="mb-1 flex items-center justify-between text-[12px] text-charcoal">
        <span>Start <strong>{fmtTime(a)}</strong></span>
        <span>Stop <strong>{end > 0 ? fmtTime(b) : `${fmtTime(total)} (end)`}</strong></span>
      </div>
      <div className="vrb-track">
        <div className="vrb-rail" />
        <div className="vrb-fill" style={{ left: `${(a / total) * 100}%`, width: `${((b - a) / total) * 100}%` }} />
        <input className="vrb-in" type="range" min={0} max={total} step={1} value={a} aria-label="Start of the video" onChange={e => set(Math.min(Number(e.target.value), Math.max(0, b - 1)), end)} />
        <input className="vrb-in" type="range" min={0} max={total} step={1} value={b} aria-label="Stop of the video" onChange={e => set(a, Math.max(Number(e.target.value), a + 1))} />
      </div>
      <div className="mt-1 flex items-center justify-between text-[11.5px] text-slate">
        <span>Drag the two dots. Whole video = dots at both ends.</span>
        {(a > 0 || end > 0) && <button type="button" onClick={() => onChange({ start: 0, end: 0 })} className="cursor-pointer border-none bg-transparent p-0 text-[11.5px] font-semibold text-brand-orange">Play the whole video</button>}
      </div>
    </div>
  );
}
