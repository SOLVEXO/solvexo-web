import { Ban } from 'lucide-react';

/** A store Solvexo has suspended: shoppers cannot use it, the owner can still look at their data. Say so on every page. */
export function SuspendedStoreStrip({ status, storeId }: { status?: string; storeId: string }) {
  if (status !== 'suspended') return null;
  return (
    <div role="alert" className="shrink-0 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 bg-carbon text-white px-4 py-2.5 text-center">
      <Ban size={15} className="text-brand-orange shrink-0" aria-hidden="true" />
      <p className="m-0 text-[12.5px] font-medium">This store is suspended, so shoppers can’t use it right now.</p>
      <button type="button" onClick={() => window.location.assign(`/store/${storeId}/help`)}
        className="h-8 px-3.5 rounded-full border-0 bg-white text-carbon text-[12px] font-bold cursor-pointer">
        Contact support
      </button>
    </div>
  );
}
