import { useMemo, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { Modal } from '@/components/comman/ui/Modal';
import { Button } from '@/components/comman/ui/Button';
import { VariantPhotosScreen } from '../VariantPhotosScreen';
import { blankVariantRow, type VariantRow } from '../variantMatrix';
import { groupValue, photoOptionName, rowName } from '../variantPhotos';
import { rowOptions, type EditorRow } from './types';

const splitList = (v: string | undefined) => (v ?? '').split(';').map(s => s.trim()).filter(Boolean);

interface Props {
  storeId: string;
  handle: string;
  /** Every grid row; the ones of this handle are the product's variants. */
  rows: EditorRow[];
  /** Applies several cell changes in ONE step: { rowId: { column: value } }. */
  onPatch: (updates: Record<string, Record<string, string>>) => void;
  onClose: () => void;
}

/**
 * "Variant photos" for one product of the bulk grid. It is the SAME screen the single-product form uses
 * (upload / library / pick from the gallery, linked to a colour so every size of it gets the photos);
 * only the storage differs: the photos land in the `Variant Image` cells of the variants' rows, and new
 * uploads are added to the product's own `Image Src` gallery.
 */
export function BulkVariantPhotos({ storeId, handle, rows, onPatch, onClose }: Props) {
  const group = useMemo(
    () => rows.filter(r => (r.cells['Handle'] ?? '').trim().toLowerCase() === handle.toLowerCase()),
    [rows, handle],
  );
  const first = group[0];
  const productImages = useMemo(() => splitList(first?.cells['Image Src']), [first]);

  const variantRows: VariantRow[] = useMemo(
    () => group
      .filter(r => rowOptions(r.cells).length > 0)
      .map(r => ({
        ...blankVariantRow({ key: r.id, options: rowOptions(r.cells) }),
        images: splitList(r.cells['Variant Image']),
        video: r.cells['Variant Video'] ?? '',
      })),
    [group],
  );
  const optionName = useMemo(() => photoOptionName(variantRows), [variantRows]);
  const [openKey, setOpenKey] = useState<string | null>(null);

  // One card per colour (or per variant when there is no shared option).
  const cards = useMemo(() => {
    const seen = new Map<string, VariantRow[]>();
    for (const r of variantRows) {
      const label = groupValue(r, optionName) ?? rowName(r);
      seen.set(label, [...(seen.get(label) ?? []), r]);
    }
    return [...seen.entries()].map(([label, list]) => ({ label, list }));
  }, [variantRows, optionName]);

  const onRowsChange = (next: VariantRow[]) => {
    const updates: Record<string, Record<string, string>> = {};
    for (const n of next) {
      const before = variantRows.find(v => v.key === n.key);
      if (!before) continue;
      const patch: Record<string, string> = {};
      if (JSON.stringify(before.images) !== JSON.stringify(n.images)) patch['Variant Image'] = n.images.join('; ');
      if ((before.video ?? '') !== (n.video ?? '')) patch['Variant Video'] = n.video ?? '';
      if (Object.keys(patch).length) updates[n.key] = patch;
    }
    if (Object.keys(updates).length) onPatch(updates);
  };
  const onProductImagesChange = (next: string[]) => {
    if (!first) return;
    onPatch({ [first.id]: { 'Image Src': next.join('; ') } });
  };

  return (
    <Modal onClose={onClose} title={`Variant photos${first?.cells['Title'] ? ` — ${first.cells['Title']}` : ''}`} width={1000}
      footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      {variantRows.length === 0 ? (
        <p className="text-[13px] text-slate leading-[1.5]">
          This product has no variants yet. Click <b>Variants</b> on its row first (for example Color: Red, Blue), then come back here to give each colour its own photos.
        </p>
      ) : openKey ? (
        <VariantPhotosScreen
          rows={variantRows}
          onRowsChange={onRowsChange}
          rowKey={openKey}
          optionName={optionName}
          productImages={productImages}
          onProductImagesChange={onProductImagesChange}
          storeId={storeId}
          onBack={() => setOpenKey(null)}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[12.5px] text-slate leading-[1.5]">
            Choose a {optionName?.toLowerCase() ?? 'variant'} and add its photos — upload, pick from your library or from this product's photos. Photos set on a {optionName?.toLowerCase() ?? 'variant'} apply to all its sizes. Shared photos stay in the product's <b>Photos</b>.
          </p>
          {cards.map(({ label, list }) => {
            const urls = [...new Set(list.flatMap(v => v.images))];
            return (
              <div key={label} className="flex items-center gap-3 rounded-lg border border-bone bg-white p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-charcoal">{label}</p>
                  <p className="text-[11.5px] text-slate">{list.length} variant{list.length === 1 ? '' : 's'} · {urls.length} photo{urls.length === 1 ? '' : 's'}</p>
                </div>
                <div className="flex gap-1">
                  {urls.slice(0, 5).map(u => <img key={u} src={u} alt="" className="size-10 rounded-md border border-bone object-cover" />)}
                  {urls.length > 5 && <span className="flex size-10 items-center justify-center rounded-md border border-bone text-[11px] text-slate">+{urls.length - 5}</span>}
                </div>
                <Button variant="outline" size="sm" icon={<ImagePlus size={14} />} onClick={() => setOpenKey(list[0].key)}>Add photos</Button>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
