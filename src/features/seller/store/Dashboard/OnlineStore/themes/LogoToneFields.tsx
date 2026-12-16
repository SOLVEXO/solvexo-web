import { ImageUpload, Select } from '@/components/comman/ui';
import type { StorefrontHeader } from '@/api/services/storeTheme';

/** Header logo colour per state: normal header, and (when the header is see-through over the banner) its own picture and colour. */
export function LogoToneFields({ header, onChange, storeId }: { header: StorefrontHeader; onChange: (next: StorefrontHeader) => void; storeId: string }) {
  return (
    <>
      <label className="mt-2 flex flex-col gap-1">
        <span className="text-[11.5px] text-charcoal">Logo colour on the normal header</span>
        <Select value={header.logoTone ?? 'original'} onChange={e => onChange({ ...header, logoTone: e.target.value as StorefrontHeader['logoTone'] })}>
          <option value="original">As uploaded</option>
          <option value="dark">Make it black (for a light header)</option>
          <option value="light">Make it white (for a dark header)</option>
        </Select>
      </label>
      {header.transparentOnHome && (
        <div className="mt-2 flex flex-col gap-2 rounded-lg border border-bone p-2.5">
          <p className="m-0 text-[11.5px] font-semibold text-charcoal">Logo over the banner (see-through header)</p>
          <ImageUpload value={header.transparentLogoUrl ? [header.transparentLogoUrl] : []} onChange={urls => onChange({ ...header, transparentLogoUrl: urls[0] ?? null })} maxFiles={1} storeId={storeId} />
          <p className="m-0 text-[10.5px] text-slate">Optional. Leave empty to use the same logo; it goes back to the normal logo when the header turns solid on scroll.</p>
          <Select value={header.transparentLogoTone ?? 'original'} aria-label="Logo colour over the banner" onChange={e => onChange({ ...header, transparentLogoTone: e.target.value as StorefrontHeader['transparentLogoTone'] })}>
            <option value="original">As uploaded</option>
            <option value="light">Make it white (for a dark banner)</option>
            <option value="dark">Make it black (for a light banner)</option>
          </Select>
        </div>
      )}
    </>
  );
}
