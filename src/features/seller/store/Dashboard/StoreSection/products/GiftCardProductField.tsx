import { Toggle } from '@/components/comman/ui/Toggle';

/** "Sell this as a gift card": the buyer gets a code worth the price, emailed once the order is paid. */
export function GiftCardProductField({ enabled, onEnabled }: { enabled: boolean; onEnabled: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[13px] font-semibold text-charcoal">This is a gift card</p>
        <p className="text-[12px] text-ash">
          The buyer gets a gift card code worth the price. It is emailed once the order is paid (for cash on delivery or bank transfer: after you mark the order as paid).
          No files are needed, and discounts and tax do not apply to it.
        </p>
      </div>
      <Toggle checked={enabled} onChange={onEnabled} />
    </div>
  );
}
