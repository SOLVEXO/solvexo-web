import { Input, Toggle } from '@/components/comman/ui';

export interface TippingValue { enabled: boolean; presets: string[] }

export const tippingFromStore = (t?: { enabled: boolean; presets: number[] } | null): TippingValue => {
  const presets = (t?.presets ?? [10, 15, 20]).map(String);
  return { enabled: !!t?.enabled, presets: [0, 1, 2].map(i => presets[i] ?? '') };
};

/** Null when a percentage is not between 1 and 100. */
export const tippingToPayload = (v: TippingValue): { enabled: boolean; presets: number[] } | null => {
  const presets = v.presets.filter(p => p.trim()).map(Number);
  return presets.every(p => Number.isFinite(p) && p > 0 && p <= 100) ? { enabled: v.enabled, presets } : null;
};

/** Shopify "Tipping": off by default; up to three percentages, buyers can also type their own amount. */
export function TippingSettings({ value, onChange }: { value: TippingValue; onChange: (v: TippingValue) => void }) {
  return (
    <section className="rounded-xl border border-bone bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-[14px] font-semibold text-charcoal">Tipping</h3>
          <p className="text-[12px] text-slate mt-0.5">Let customers add a tip at checkout. The whole tip is yours and is paid with the order.</p>
        </div>
        <Toggle checked={value.enabled} onChange={enabled => onChange({ ...value, enabled })} ariaLabel="Show tipping options at checkout" />
      </div>
      {value.enabled && (
        <div className="mt-4 grid grid-cols-3 gap-3 max-w-[420px]">
          {value.presets.map((p, i) => (
            <label key={i} className="text-[12px] text-slate">
              Option {i + 1} (%)
              <Input type="number" min={1} max={100} value={p} onChange={e => onChange({ ...value, presets: value.presets.map((x, j) => (j === i ? e.target.value : x)) })} />
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
