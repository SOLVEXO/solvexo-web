import { buildCsv, parseCsv } from '@/utils/csvFile';

/**
 * Grid row model + CSV serialisation for the Visual Bulk Product Editor.
 *
 * IMPORTANT: the column KEYS below mirror the backend `PRODUCT_IMPORT_COLUMNS`
 * (solvexo-api/src/products/product-bulk-import.ts) exactly — the grid is a
 * friendly editor over that same CSV, so persistence + validation both go
 * through the existing import engine. If a backend column key changes, change
 * it here too.
 */

// ── Columns ────────────────────────────────────────────────────────────────────

export type ColumnKind = 'text' | 'number' | 'select' | 'longtext';

export interface EditorColumn {
  key: string;
  label: string;
  kind: ColumnKind;
  /** Required on the first row of a product / new variant. */
  required?: boolean;
  /** Short hint shown in the column header tooltip. */
  hint?: string;
  /** Options for a `select` column. */
  options?: { value: string; label: string }[];
  /** Grid column width in px. */
  width: number;
  /** Hidden by default under progressive disclosure (shown in "Advanced"). */
  advanced?: boolean;
  /** The cell is a dropdown over one of the store's real lists (the same lists the product form offers). */
  source?: 'category' | 'subcategory' | 'collections' | 'supplier' | 'shippingProfile';
}

// The beginner set — exactly SIMPLE_PRODUCT_IMPORT_COLUMNS.
export const SIMPLE_COLUMNS: EditorColumn[] = [
  { key: 'Handle',            label: 'Handle',      kind: 'text',   width: 180, hint: 'Rows with the same Handle are variants of one product. Blank = a single product with no variants.' },
  { key: 'Title',             label: 'Title',       kind: 'text',   required: true, width: 220, hint: 'Product name (required).' },
  { key: 'Body (HTML)',       label: 'Description', kind: 'longtext', width: 240, hint: 'Product description. Defaults to the name when blank.' },
  { key: 'Product Category',  label: 'Category',    kind: 'select', source: 'category', width: 160, hint: "Pick one of your store's categories." },
  { key: 'Subcategory',       label: 'Subcategory', kind: 'select', source: 'subcategory', width: 150, hint: 'Pick a subcategory of the chosen category (optional).' },
  { key: 'Collections',       label: 'Collections', kind: 'select', source: 'collections', width: 170, hint: 'Tick one or more of your manual collections.' },
  { key: 'Tags',              label: 'Tags',        kind: 'text',   width: 160, hint: 'Separate tags with a semicolon (;).' },
  { key: 'Vendor',                   label: 'Vendor',      kind: 'text',   width: 140, hint: 'Brand / vendor name (max 100 characters).' },
  { key: 'Supplier',                 label: 'Supplier',    kind: 'select', source: 'supplier', width: 150, hint: 'Pick one of your suppliers.' },
  { key: 'Shipping Profile',         label: 'Shipping profile', kind: 'select', source: 'shippingProfile', width: 150, hint: 'Pick one of your shipping profiles.' },
  { key: 'Status',            label: 'Status',      kind: 'select', width: 120, options: [
    { value: '', label: '—' }, { value: 'active', label: 'active' }, { value: 'draft', label: 'draft' }, { value: 'archived', label: 'archived' },
  ], hint: 'active, draft or archived. Blank = draft.' },
  { key: 'Option1 Name',      label: 'Option 1',    kind: 'text',   width: 130, hint: 'First option name, e.g. Size.' },
  { key: 'Option1 Value',     label: 'Value 1',     kind: 'text',   width: 120, hint: 'First option value, e.g. S.' },
  { key: 'Option2 Name',      label: 'Option 2',    kind: 'text',   width: 130, hint: 'Second option name (optional).' },
  { key: 'Option2 Value',     label: 'Value 2',     kind: 'text',   width: 120, hint: 'Second option value (optional).' },
  { key: 'Variant SKU',       label: 'SKU',         kind: 'text',   width: 150, hint: 'Unique per store. Existing SKU is updated; blank = generated.' },
  { key: 'Variant Price',     label: 'Price',       kind: 'number', required: true, width: 110, hint: 'Selling price (required for a new variant).' },
  { key: 'Variant Inventory Qty', label: 'Stock',   kind: 'number', width: 100, hint: 'Opening stock for NEW variants. Change stock later in Inventory.' },
  { key: 'Image Src',         label: 'Images',      kind: 'text',   width: 200, hint: 'https photo link(s), separated by a semicolon (;). Managed by the Image panel.' },
];

// The full set — mirrors PRODUCT_IMPORT_COLUMNS (only the editable grid subset;
// the rest stay in the "Advanced" template download).
export const ADVANCED_COLUMNS: EditorColumn[] = [
  ...SIMPLE_COLUMNS,
  { key: 'Variant Compare At Price', label: 'Compare At',  kind: 'number', width: 120, advanced: true },
  { key: 'Variant Inventory Policy', label: 'Policy',      kind: 'select', width: 120, advanced: true, options: [
    { value: '', label: '—' }, { value: 'deny', label: 'deny' }, { value: 'continue', label: 'continue' },
  ] },
  { key: 'Variant Weight',           label: 'Weight',      kind: 'text',   width: 110, advanced: true, hint: 'e.g. "0.5 kg".' },
  { key: 'Variant Length (cm)',      label: 'Length',      kind: 'number', width: 90,  advanced: true },
  { key: 'Variant Width (cm)',       label: 'Width',       kind: 'number', width: 90,  advanced: true },
  { key: 'Variant Height (cm)',      label: 'Height',      kind: 'number', width: 90,  advanced: true },
  { key: 'Variant Taxable',          label: 'Taxable',     kind: 'select', width: 100, advanced: true, options: [
    { value: '', label: '—' }, { value: 'yes', label: 'yes' }, { value: 'no', label: 'no' },
  ] },
  { key: 'Variant Video',            label: 'Variant Video', kind: 'text', width: 180, advanced: true, hint: 'Video shown when this variant is chosen (YouTube, Vimeo or https link). Use the "Variant photos" button to upload one.' },
  { key: 'Variant Image',            label: 'Variant Image', kind: 'text', width: 180, advanced: true, hint: 'Photos for this variant, separated by a semicolon (;). Use the "Variant photos" button to upload or pick them.' },
  { key: 'Short Description',        label: 'Short Desc',  kind: 'text',   width: 200, advanced: true },
  { key: 'Video URL',                label: 'Video',       kind: 'text',   width: 180, advanced: true },
];

export const ALL_COLUMN_KEYS = [...new Set([...SIMPLE_COLUMNS, ...ADVANCED_COLUMNS].map(c => c.key))];

export function columnsFor(advanced: boolean): EditorColumn[] {
  return advanced ? ADVANCED_COLUMNS : SIMPLE_COLUMNS;
}

// ── Rows ─────────────────────────────────────────────────────────────────────

export interface EditorRow {
  /** Client-only stable id (not part of the CSV). */
  id: string;
  cells: Record<string, string>;
}

let rowSeq = 0;
export function newRowId(): string {
  rowSeq += 1;
  return `r${Date.now().toString(36)}_${rowSeq}`;
}

export function emptyRow(columns: EditorColumn[]): EditorRow {
  const cells: Record<string, string> = {};
  for (const c of columns) cells[c.key] = '';
  return { id: newRowId(), cells };
}

/** Serialise rows to the product CSV the import engine expects. */
export function rowsToCsv(rows: EditorRow[], columns: EditorColumn[]): string {
  const headers = columns.map(c => c.key);
  const body = rows.map(r => columns.map(c => r.cells[c.key] ?? ''));
  return buildCsv(headers, body);
}

/** Parse product CSV text back into rows (used when resuming a draft). */
export function csvToRows(csv: string, columns: EditorColumn[]): EditorRow[] {
  const parsed = parseCsv(csv);
  if (parsed.length === 0) return [];
  const header = parsed[0].map(h => h.trim());
  const idx = new Map<string, number>();
  columns.forEach(c => { const i = header.indexOf(c.key); if (i >= 0) idx.set(c.key, i); });
  const rows: EditorRow[] = [];
  for (let i = 1; i < parsed.length; i++) {
    const line = parsed[i];
    if (!line.some(c => c.trim() !== '')) continue;
    const cells: Record<string, string> = {};
    for (const c of columns) cells[c.key] = '';
    for (const [key, ci] of idx) cells[key] = line[ci] ?? '';
    rows.push({ id: newRowId(), cells });
  }
  return rows;
}

// ── Variant helpers ────────────────────────────────────────────────────────────

export const OPTION_PAIRS = [1, 2, 3, 4, 5, 6] as const;

export interface ComboOption { name: string; value: string }

/** The option list a row declares (OptionN Name/Value pairs, in order). */
export function rowOptions(cells: Record<string, string>): ComboOption[] {
  const out: ComboOption[] = [];
  for (const n of OPTION_PAIRS) {
    const name = (cells[`Option${n} Name`] ?? '').trim();
    const value = (cells[`Option${n} Value`] ?? '').trim();
    if (!name && !value) continue;
    out.push({ name, value });
  }
  return out;
}

/** Order-independent key for a variant's option set (matches the backend). */
export function optionKey(opts: ComboOption[]): string {
  return opts.map(o => `${o.name.trim().toLowerCase()}=${o.value.trim().toLowerCase()}`).sort().join('|');
}

export function handleKey(cells: Record<string, string>): string {
  return (cells['Handle'] ?? '').trim().toLowerCase();
}

/** Rows grouped by handle (blank handle = each row its own group). */
export function groupByHandle(rows: EditorRow[]): Map<string, EditorRow[]> {
  const map = new Map<string, EditorRow[]>();
  rows.forEach((r) => {
    const h = handleKey(r.cells) || `__row_${r.id}`;
    if (!map.has(h)) map.set(h, []);
    map.get(h)!.push(r);
  });
  return map;
}

/** Duplicate variant combos: same handle + same option key appearing on 2+ rows. */
export function findDuplicateCombos(rows: EditorRow[]): { handle: string; key: string; rowIds: string[] }[] {
  const seen = new Map<string, { handle: string; key: string; rowIds: string[] }>();
  for (const r of rows) {
    const h = handleKey(r.cells);
    if (!h) continue;
    const k = optionKey(rowOptions(r.cells));
    const id = `${h}::${k}`;
    if (!seen.has(id)) seen.set(id, { handle: h, key: k, rowIds: [] });
    seen.get(id)!.rowIds.push(r.id);
  }
  return [...seen.values()].filter(v => v.rowIds.length > 1);
}

/** Expand a set of option names → values into the full cartesian product of combos. */
export function buildCombos(optionNames: string[], valueMap: Record<string, string[]>): ComboOption[][] {
  if (optionNames.length === 0) return [[]];
  let combos: ComboOption[][] = [[]];
  for (const name of optionNames) {
    const values = (valueMap[name] ?? []).filter(v => v.trim() !== '');
    if (values.length === 0) return [];
    const next: ComboOption[][] = [];
    for (const c of combos) for (const v of values) next.push([...c, { name, value: v }]);
    combos = next;
  }
  return combos;
}