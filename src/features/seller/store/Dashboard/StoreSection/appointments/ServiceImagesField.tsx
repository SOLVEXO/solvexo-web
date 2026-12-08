import { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { Button } from '@/components/comman/ui';
import { MediaLibraryPickerModal } from '../../OnlineStore/builder/MediaLibraryPickerModal';

const MAX_IMAGES = 10;

/** Photos of one service (shown on the booking page). Picked from, or uploaded to, the Files Library. */
export function ServiceImagesField({ storeId, value, onChange }: { storeId: string; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const room = MAX_IMAGES - value.length;
  return (
    <div className="flex flex-col gap-2 text-[12px]">
      <span>Photos <span className="text-slate">(the first one is the cover)</span></span>
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div key={url} className="relative size-16 overflow-hidden rounded-lg border border-bone">
            <img src={url} alt={`Service photo ${i + 1}`} className="size-full object-cover" />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"><X size={12} /></button>
          </div>
        ))}
        {room > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}><ImagePlus size={14} /> Add photos</Button>
        )}
      </div>
      <MediaLibraryPickerModal open={open} onClose={() => setOpen(false)} storeId={storeId} maxSelect={Math.max(2, room)}
        onSelect={(url) => { onChange([...value, url].slice(0, MAX_IMAGES)); setOpen(false); }}
        onSelectMany={(urls) => { onChange([...value, ...urls.filter((u) => !value.includes(u))].slice(0, MAX_IMAGES)); setOpen(false); }} />
    </div>
  );
}
