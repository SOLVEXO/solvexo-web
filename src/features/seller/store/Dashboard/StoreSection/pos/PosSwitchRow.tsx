import { Toggle } from '@/components/comman/ui';

export function SwitchRow({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="m-0 text-[13px] font-medium text-carbon">{label}</p>
        {hint && <p className="m-0 text-[12px] text-slate">{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} ariaLabel={label} />
    </div>
  );
}
