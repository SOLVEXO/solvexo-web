import { ImageUpload } from '@/components/comman/ui';
import type { StorefrontHeader } from '@/api/services/storeTheme';

/** Own logo for the see-through header (over the banner). Only shown while "Header over banner" is on; empty = the normal logo. */
export function BannerLogoField({ header, onChange, storeId }: { header: StorefrontHeader; onChange: (next: StorefrontHeader) => void; storeId: string }) {
  if (!header.transparentOnHome) return null;
  return (
    <div className="mt-2 flex flex-col gap-2 rounded-lg border border-bone p-2.5">
      <p className="m-0 text-[11.5px] font-semibold text-charcoal">Logo over the banner (see-through header)</p>
      <ImageUpload value={header.transparentLogoUrl ? [header.transparentLogoUrl] : []} onChange={urls => onChange({ ...header, transparentLogoUrl: urls[0] ?? null })} maxFiles={1} storeId={storeId} />
      <p className="m-0 text-[10.5px] text-slate">Upload a logo that is readable on your banner (for example a white one). It is used while the header is see-through; when the header turns solid on scroll, your normal logo above comes back. Leave empty to use the same logo.</p>
    </div>
  );
}
