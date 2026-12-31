import { buildCsv, parseCsv } from '@/utils/csvFile';
import { SEO_LIMITS } from '@/utils/seoLimits';
import type { BulkSeoItem, BulkSeoRow } from '@/api/services/seo/seller/bulk.service';

/** The editable fields of one row; keywords are the text the seller types ("a, b, c"). */
export interface BulkDraft {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  noindex: boolean;
}

export type BulkEdits = Record<string, Partial<BulkDraft>>;

export const rowKey = (row: { type: string; id: string }) => `${row.type}:${row.id}`;

export const savedDraft = (row: BulkSeoRow): BulkDraft => ({
  metaTitle: row.metaTitle,
  metaDescription: row.metaDescription,
  keywords: row.keywords.join(', '),
  noindex: row.noindex,
});

export const draftOf = (row: BulkSeoRow, edits: BulkEdits): BulkDraft => ({ ...savedDraft(row), ...edits[rowKey(row)] });

const splitKeywords = (text: string) => text.split(/[,;]/).map(k => k.trim()).filter(Boolean).slice(0, 20).map(k => k.slice(0, 80));

export function changedFields(row: BulkSeoRow, edits: BulkEdits): (keyof BulkDraft)[] {
  const before = savedDraft(row);
  const after = draftOf(row, edits);
  return (Object.keys(before) as (keyof BulkDraft)[]).filter(k => before[k] !== after[k]);
}

/** Only what changed is sent. */
export function toItem(row: BulkSeoRow, edits: BulkEdits): BulkSeoItem | null {
  const fields = changedFields(row, edits);
  if (!fields.length) return null;
  const draft = draftOf(row, edits);
  const item: BulkSeoItem = { type: row.type, id: row.id };
  if (fields.includes('metaTitle')) item.metaTitle = draft.metaTitle;
  if (fields.includes('metaDescription')) item.metaDescription = draft.metaDescription;
  if (fields.includes('keywords') && row.type !== 'page') item.keywords = splitKeywords(draft.keywords);
  if (fields.includes('noindex')) item.noindex = draft.noindex;
  return item;
}

/** The item that puts a saved row back exactly as it was. */
export function undoItem(row: BulkSeoRow, item: BulkSeoItem): BulkSeoItem {
  const back: BulkSeoItem = { type: row.type, id: row.id };
  if (item.metaTitle !== undefined) back.metaTitle = row.metaTitle;
  if (item.metaDescription !== undefined) back.metaDescription = row.metaDescription;
  if (item.keywords !== undefined) back.keywords = row.keywords;
  if (item.noindex !== undefined) back.noindex = row.noindex;
  return back;
}

export const TEMPLATE_HINT = '{{name}}, {{storeName}}';

function render(template: string, row: BulkSeoRow, storeName: string, max: number): string {
  return template
    .replace(/\{\{name\}\}/g, () => row.name)
    .replace(/\{\{storeName\}\}/g, () => storeName)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Fills title / description from templates. `replace: false` keeps everything the seller already wrote. Nothing is saved here. */
export function applyTemplate(
  rows: BulkSeoRow[],
  edits: BulkEdits,
  options: { title: string; description: string; replace: boolean; storeName: string },
): BulkEdits {
  const next: BulkEdits = { ...edits };
  for (const row of rows) {
    const draft = draftOf(row, edits);
    const patch: Partial<BulkDraft> = {};
    if (options.title.trim() && (options.replace || !draft.metaTitle.trim())) patch.metaTitle = render(options.title, row, options.storeName, SEO_LIMITS.title.max);
    if (options.description.trim() && (options.replace || !draft.metaDescription.trim())) patch.metaDescription = render(options.description, row, options.storeName, SEO_LIMITS.description.max);
    if (Object.keys(patch).length) next[rowKey(row)] = { ...next[rowKey(row)], ...patch };
  }
  return next;
}

const HEADERS = ['Path', 'Name', 'Meta Title', 'Meta Description', 'Keywords', 'Hide from search'];

export const exportCsv = (rows: BulkSeoRow[], edits: BulkEdits): string =>
  buildCsv(HEADERS, rows.map(row => {
    const d = draftOf(row, edits);
    return [row.path, row.name, d.metaTitle, d.metaDescription, d.keywords, d.noindex ? 'yes' : 'no'];
  }));

/** Rows are matched by Path. An empty cell leaves that field as it is. Nothing is saved here. */
export function importCsv(text: string, rows: BulkSeoRow[], edits: BulkEdits): { edits: BulkEdits; matched: number; unknown: string[] } {
  const [header, ...lines] = parseCsv(text);
  const col = (name: string) => (header ?? []).findIndex(h => h.trim().toLowerCase() === name.toLowerCase());
  const path = col('Path');
  if (path < 0) throw new Error('The file needs a "Path" column. Use "Download CSV" to get the right layout.');
  const byPath = new Map(rows.map(r => [r.path, r]));
  const next: BulkEdits = { ...edits };
  const unknown: string[] = [];
  let matched = 0;
  // A cell starting with = + - @ was saved with a leading apostrophe so a spreadsheet does not run it as a formula.
  const cell = (line: string[], name: string) => (col(name) < 0 ? '' : (line[col(name)] ?? '').trim().replace(/^'(?=[=+\-@])/, ''));
  for (const line of lines) {
    const row = byPath.get((line[path] ?? '').trim());
    if (!row) { unknown.push((line[path] ?? '').trim()); continue; }
    matched++;
    const patch: Partial<BulkDraft> = {};
    const title = cell(line, 'Meta Title');
    const description = cell(line, 'Meta Description');
    const keywords = cell(line, 'Keywords');
    const hide = cell(line, 'Hide from search').toLowerCase();
    if (title) patch.metaTitle = title.slice(0, SEO_LIMITS.title.max);
    if (description) patch.metaDescription = description.slice(0, SEO_LIMITS.description.max);
    if (keywords) patch.keywords = splitKeywords(keywords).join(', ');
    if (hide === 'yes' || hide === 'no') patch.noindex = hide === 'yes';
    next[rowKey(row)] = { ...next[rowKey(row)], ...patch };
  }
  return { edits: next, matched, unknown };
}
