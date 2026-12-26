/** A filter value as shoppers see it, with the seller's colour swatch when one is set. */
export function FilterValueLabel({ value, swatch }: { value: string; swatch?: string }) {
  if (!swatch) return <>{value}</>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className="inline-block size-3.5 shrink-0 rounded-full border border-black/15" style={{ background: swatch }} />
      {value}
    </span>
  );
}
