import { useRef } from 'react';
import { Ruler, X } from 'lucide-react';
import type { SizeChart } from '@/api/services/product';
import { ts } from '@/utils/tStatic';
import { hasSizeChart } from './sizeChartUtil';

/** The few colours the pop-up needs. Every theme passes its own palette (`t.colors`), so one component looks native in all of them. */
export interface SizeChartTone { bg: string; ink: string; inkMuted: string; border: string }

function unitText(unit: SizeChart['unit']): string {
  if (unit === 'cm') return ts('product.sizeChartUnitCm', 'Measurements are in centimetres (cm).');
  if (unit === 'in') return ts('product.sizeChartUnitIn', 'Measurements are in inches (in).');
  if (unit === 'mixed') return ts('product.sizeChartUnitMixed', 'Measurements are in centimetres and inches, as shown in each column.');
  return '';
}

/** The table itself: real <table> markup, so screen readers read each value with its row and column. */
export function SizeChartTable({ chart, tone }: { chart: SizeChart; tone: SizeChartTone }) {
  const cell = { border: `1px solid ${tone.border}`, padding: '10px 12px', textAlign: 'left' as const, whiteSpace: 'nowrap' as const };
  return (
    <div data-lenis-prevent style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, color: tone.ink }}>
        <caption className="sr-only">{chart.title}</caption>
        <thead>
          <tr>
            <th scope="col" style={{ ...cell, color: tone.inkMuted, fontWeight: 600 }}>{ts('product.sizeChartSize', 'Size')}</th>
            {chart.columns.map((c, i) => <th key={i} scope="col" style={{ ...cell, fontWeight: 600 }}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((r, i) => (
            <tr key={i}>
              <th scope="row" style={{ ...cell, fontWeight: 600 }}>{r.label}</th>
              {chart.columns.map((_, c) => <td key={c} style={cell}>{r.values[c] ?? ''}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "Size chart" button on the product page that opens the chart in a pop-up. Renders nothing when the product has no chart. */
export function SizeChartButton({ chart, tone, radius = 8, className }: { chart: SizeChart | null | undefined; tone: SizeChartTone; radius?: number | string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  if (!hasSizeChart(chart)) return null;

  const open = () => {
    const d = ref.current;
    if (!d) return;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  };
  const close = () => {
    const d = ref.current;
    if (!d) return;
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  };
  const unit = unitText(chart.unit);

  return (
    <>
      <button type="button" onClick={open} className={className ?? 'inline-flex items-center gap-2 border-0 bg-transparent p-0 text-sm font-medium underline underline-offset-4 cursor-pointer'}
        style={{ color: tone.ink }}>
        <Ruler size={16} aria-hidden="true" /> {ts('product.sizeChart', 'Size chart')}
      </button>
      {/* A native <dialog>: the browser traps focus, closes on Esc and dims the page. */}
      {/* Backdrop click is a mouse convenience only: Esc and the Close button are the keyboard ways out. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <dialog ref={ref} aria-label={chart.title} onClick={e => { if (e.target === ref.current) close(); }}
        className="m-auto w-[min(92vw,640px)] max-h-[85vh] p-0 backdrop:bg-black/50"
        style={{ background: tone.bg, color: tone.ink, border: `1px solid ${tone.border}`, borderRadius: radius }}>
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
          <h2 className="m-0 text-lg font-semibold">{chart.title}</h2>
          <button type="button" onClick={close} aria-label={ts('browse.close', 'Close')} className="flex size-9 items-center justify-center rounded-full border-0 bg-transparent cursor-pointer" style={{ color: tone.ink }}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="px-5 pb-5">
          {unit && <p className="m-0 mb-3 text-[13px]" style={{ color: tone.inkMuted }}>{unit}</p>}
          <SizeChartTable chart={chart} tone={tone} />
          {chart.note && <p className="m-0 mt-3 text-[13px]" style={{ color: tone.inkMuted }}>{chart.note}</p>}
        </div>
      </dialog>
    </>
  );
}
