const inp = 'h-9 w-28 px-3 rounded-lg border border-bone text-[13px] bg-white text-carbon outline-none focus:ring-2 focus:ring-brand-orange/30';

/**
 * "Let buyers name their price" (pay what you want). The price above becomes the SUGGESTED price; buyers can pay more
 * but never less than the minimum. One unit per order.
 */
export function PayWhatYouWantFields({ enabled, min, onEnabled, onMin }: { enabled: boolean; min: string; onEnabled: (v: boolean) => void; onMin: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2 text-[12px]">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={enabled} onChange={(e) => onEnabled(e.target.checked)} /> Let buyers name their price (pay what you want)
      </label>
      {enabled && (
        <div className="rounded-xl border border-bone p-3 flex flex-col gap-2">
          <p className="m-0 text-slate">The price you set above is the suggested price. Buyers can pay more, never less than your minimum. Each order is one unit.</p>
          <label className="flex items-center gap-2">Minimum price
            <input type="number" min={1} step="0.01" value={min} onChange={(e) => onMin(e.target.value)} placeholder="e.g. 5" className={inp} aria-describedby="pwyw-min-help" />
          </label>
          <span id="pwyw-min-help" className="text-slate">At least 1, in your store's currency.</span>
        </div>
      )}
    </div>
  );
}
