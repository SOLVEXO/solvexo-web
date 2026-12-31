import { describe, expect, it } from 'vitest';
import type { BulkSeoRow } from '@/api/services/seo/seller/bulk.service';
import { applyTemplate, changedFields, exportCsv, importCsv, toItem, undoItem, type BulkEdits } from './bulkSeo';

const row = (over: Partial<BulkSeoRow> = {}): BulkSeoRow => ({
  type: 'product', id: '1', name: 'Brown Eggs', path: '/product/brown-eggs', fallbackDescription: '',
  metaTitle: '', metaDescription: 'Written by me', keywords: [], noindex: false, ...over,
});

describe('bulk SEO editing', () => {
  it('fills only empty fields unless replace is chosen', () => {
    const rows = [row()];
    const filled = applyTemplate(rows, {}, { title: 'Buy {{name}} | {{storeName}}', description: 'New', replace: false, storeName: 'Alpha' });
    expect(toItem(rows[0], filled)).toEqual({ type: 'product', id: '1', metaTitle: 'Buy Brown Eggs | Alpha' });
    const replaced = applyTemplate(rows, {}, { title: '', description: 'New', replace: true, storeName: 'Alpha' });
    expect(changedFields(rows[0], replaced)).toEqual(['metaDescription']);
  });

  it('undo sends back exactly what was there', () => {
    const rows = [row()];
    const item = toItem(rows[0], { 'product:1': { metaDescription: 'x', noindex: true } })!;
    expect(undoItem(rows[0], item)).toEqual({ type: 'product', id: '1', metaDescription: 'Written by me', noindex: false });
  });

  it('a downloaded file uploads back with no changes, and an edited cell is picked up', () => {
    const rows = [row({ metaTitle: '-50% eggs', keywords: ['eggs', 'brown'] })];
    const csv = exportCsv(rows, {});
    const same = importCsv(csv, rows, {});
    expect(same.matched).toBe(1);
    expect(toItem(rows[0], same.edits)).toBeNull();
    const edited: BulkEdits = importCsv('Path,Meta Title\n/product/brown-eggs,Fresh eggs\n/product/gone,x', rows, {}).edits;
    expect(toItem(rows[0], edited)).toEqual({ type: 'product', id: '1', metaTitle: 'Fresh eggs' });
  });
});
