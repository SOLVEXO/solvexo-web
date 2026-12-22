import { useState } from 'react';
import { cloudinaryUrl } from '@/utils/cloudinaryImage';

export const IMAGE_ALT_MAX = 125;

/** The seller's alt texts as the list the API stores: only photos that still exist and have text. */
export function altsPayload(images: string[], alts: Record<string, string>): { url: string; alt: string }[] {
  return images.filter(u => (alts[u] ?? '').trim()).map(u => ({ url: u, alt: alts[u].trim() }));
}

/** Turns the saved list back into a url → text map for the form. */
export function altsFromList(list: { url: string; alt: string }[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const a of list ?? []) if (a?.url && a.alt) out[a.url] = a.alt;
  return out;
}

/**
 * "Image descriptions": one short sentence per photo for screen readers and Google Images.
 * Empty = the storefront uses the product name.
 */
export function ImageAltFields({ images, alts, onChange, productName }: {
  images: string[]; alts: Record<string, string>; onChange: (next: Record<string, string>) => void; productName?: string;
}) {
  const [open, setOpen] = useState(false);
  if (images.length === 0) return null;
  const filled = images.filter(u => (alts[u] ?? '').trim()).length;
  return (
    <div className="mt-4 border-t border-border pt-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="text-[13px] font-semibold text-carbon">
        Image descriptions (alt text) <span className="font-normal text-slate">— {filled} of {images.length} written</span>
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-[12px] text-slate">Describe what each photo shows, for example "Red running shoe, side view". Screen readers and Google Images use it. Left empty, the product name is used.</p>
          {images.map((url, i) => (
            <div key={url} className="flex items-center gap-3">
              <img src={cloudinaryUrl(url, 96)} alt="" className="size-12 shrink-0 rounded-md object-cover bg-gray-100" />
              <div className="flex-1 min-w-0">
                <label htmlFor={`img-alt-${i}`} className="sr-only">Description of image {i + 1}</label>
                <input
                  id={`img-alt-${i}`}
                  value={alts[url] ?? ''}
                  maxLength={IMAGE_ALT_MAX}
                  placeholder={productName ? `${productName} (default)` : 'Describe this photo'}
                  onChange={e => onChange({ ...alts, [url]: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2 text-[13px]"
                />
              </div>
              <span className="w-12 shrink-0 text-right text-[11px] text-slate">{(alts[url] ?? '').length}/{IMAGE_ALT_MAX}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
