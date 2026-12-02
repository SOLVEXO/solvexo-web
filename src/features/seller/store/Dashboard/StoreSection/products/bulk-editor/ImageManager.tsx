import { ImageIcon } from 'lucide-react';
import { ImageUpload } from '@/components/comman/ui/Upload';

interface Props {
  storeId: string;
  /** Current image URLs (the `Image Src` cell split on `;`). */
  urls: string[];
  onChange: (urls: string[]) => void;
  maxFiles?: number;
}

/**
 * Visual image manager for one product (a handle group). Wraps the shared
 * `ImageUpload` (drag-drop multi upload, reorder, cover, library, URL) and maps
 * the result to the `Image Src` CSV cell (semicolon-separated). The seller never
 * needs to touch a URL — files are uploaded through /api/upload/file.
 */
export function ImageManager({ storeId, urls, onChange, maxFiles = 20 }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[12px] text-slate flex items-center gap-1.5">
        <ImageIcon size={13} /> Drop photos here. The first photo is the cover — drag to reorder.
      </p>
      <ImageUpload
        storeId={storeId}
        value={urls}
        onChange={onChange}
        maxFiles={maxFiles}
        showCover
      />
    </div>
  );
}