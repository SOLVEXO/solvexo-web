import { RotateCw, TriangleAlert } from 'lucide-react';

/** One card or list that could not load: say which, offer to try again, and leave the rest of the page alone. */
export function CardError({ what, onRetry, className = '' }: { what: string; onRetry: () => void; className?: string }) {
  return (
    <div role="alert" className={`border border-bone bg-white rounded-2xl p-4 flex flex-wrap items-center gap-3 ${className}`}>
      <span className="size-9 rounded-full bg-brand-pale-orange text-brand-orange flex items-center justify-center shrink-0"><TriangleAlert size={16} aria-hidden="true" /></span>
      <div className="min-w-[140px] flex-1">
        <p className="text-[13px] font-bold text-charcoal">{what} couldn’t be shown</p>
        <p className="text-[12px] text-slate">The rest of the page is working.</p>
      </div>
      <button type="button" onClick={onRetry}
        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-bone bg-white text-[12.5px] font-semibold text-charcoal hover:bg-cream cursor-pointer">
        <RotateCw size={13} aria-hidden="true" /> Try again
      </button>
    </div>
  );
}
