import type { EditorColumn } from './types';
import type { ProductLists } from './useProductLists';

/** The options a column offers for one row. `null` = the column is plain text. */
export function optionsFor(col: EditorColumn, cells: Record<string, string>, lists: ProductLists): string[] | null {
  switch (col.source) {
    case 'category': return lists.categories.map(c => c.name);
    case 'subcategory': {
      const cat = (cells['Product Category'] ?? '').trim().toLowerCase();
      return lists.categories.find(c => c.name.trim().toLowerCase() === cat)?.children ?? [];
    }
    case 'supplier': return lists.suppliers;
    case 'shippingProfile': return lists.shippingProfiles;
    default:
      return col.options ? col.options.map(o => o.value) : null;
  }
}

/** "red-tee_front.JPG" -> "Red tee front": a readable starting title the seller can edit. */
export function titleFromFileName(name: string): string {
  const t = name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
}
