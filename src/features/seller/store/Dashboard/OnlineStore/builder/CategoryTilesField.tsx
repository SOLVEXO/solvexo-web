import { useEffect, useState } from 'react';
import { ImageUpload } from '@/components/comman/ui';
import { apiGetCategoryById } from '@/api/services/categories';
import { LinkTargetFields, type LinkTarget } from './LinkTargetFields';
import type { PageOption } from './BlockFields';

/** One seller choice per picked category of a Category Grid: its own title, its own photo, and where a click goes.
 *  Every part is optional; left empty the card uses the category's name, photo and page. Stored in `settings.tiles`. */
export interface CategoryTileSetting { categoryId: string; title?: string; imageUrl?: string; link?: LinkTarget }

const MAX_TITLE = 80;
const input = 'w-full px-3 py-2 text-[13px] border border-bone rounded-lg text-charcoal bg-white outline-none';

/** Keeps only rows that change something, so an untouched category adds nothing to the saved section. */
export function compactTiles(list: CategoryTileSetting[]): CategoryTileSetting[] {
  return list
    .map(t => ({ ...t, title: t.title?.trim() || undefined, imageUrl: t.imageUrl || undefined }))
    .filter(t => t.title || t.imageUrl || t.link);
}

export function CategoryTilesField({ categoryIds, tiles, onChange, storeId, pageOptions }: {
  categoryIds: string[];
  tiles: CategoryTileSetting[];
  onChange: (next: CategoryTileSetting[]) => void;
  storeId: string;
  pageOptions: PageOption[];
}) {
  const [names, setNames] = useState<Record<string, string>>({});
  const idsKey = categoryIds.join(',');

  useEffect(() => {
    let off = false;
    const missing = categoryIds.filter(id => !(id in names));
    if (!missing.length) return;
    Promise.allSettled(missing.map(async id => [id, (await apiGetCategoryById(id)).data.category.name] as const)).then(res => {
      if (off) return;
      const found: Record<string, string> = {};
      res.forEach((r, i) => { found[missing[i]] = r.status === 'fulfilled' ? r.value[1] : 'Deleted category'; });
      setNames(prev => ({ ...prev, ...found }));
    });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  if (categoryIds.length === 0) return null;

  const rowFor = (id: string): CategoryTileSetting => tiles.find(t => t.categoryId === id) ?? { categoryId: id };
  const update = (id: string, patch: Partial<CategoryTileSetting>) => {
    const next = categoryIds.map(c => (c === id ? { ...rowFor(c), ...patch } : rowFor(c)));
    onChange(compactTiles(next));
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-[12px] text-slate">Optional. Each card uses the category's own name, photo and page unless you change it here.</p>
      {categoryIds.map(id => {
        const t = rowFor(id);
        const customLink = !!t.link;
        return (
          <div key={id} className="flex flex-col gap-2 rounded-lg border border-bone bg-cream p-3">
            <p className="m-0 text-[13px] font-medium text-charcoal">{names[id] ?? 'Loading…'}</p>
            <label className="flex flex-col gap-1 text-[12px] text-slate">
              Card title (optional)
              <input className={input} maxLength={MAX_TITLE} placeholder={names[id] ?? ''} value={t.title ?? ''} onChange={e => update(id, { title: e.target.value })} />
            </label>
            <div className="flex flex-col gap-1 text-[12px] text-slate">
              Card photo (optional)
              <ImageUpload value={t.imageUrl ? [t.imageUrl] : []} onChange={urls => update(id, { imageUrl: urls[0] ?? '' })} maxFiles={1} storeId={storeId} />
            </div>
            <label className="flex items-center gap-2 text-[13px] text-charcoal">
              <input type="checkbox" checked={customLink} onChange={e => update(id, { link: e.target.checked ? { linkType: 'home' } : undefined })} />
              Send customers to a different page
            </label>
            {customLink && (
              <LinkTargetFields value={t.link ?? { linkType: 'home' }} onChange={link => update(id, { link })} pageOptions={pageOptions} storeId={storeId} />
            )}
            {!customLink && <p className="m-0 text-[12px] text-slate">A click opens this category's page.</p>}
          </div>
        );
      })}
    </div>
  );
}
