import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ClipboardEvent } from 'react';
import { Copy, Plus, Search, Trash2, X } from 'lucide-react';
import type { EditorRow, EditorColumn } from './types';
import type { ProductLists } from './useProductLists';
import { CollectionsCell, SelectCell } from './ListCells';
import { optionsFor } from './bulkListUtils';

interface Props {
  rows: EditorRow[];
  columns: EditorColumn[];
  selected: Set<string>;
  errorRows: Map<number, string>;
  onCell: (id: string, key: string, value: string) => void;
  onPasteBlock: (rowId: string, colKey: string, matrix: string[][]) => void;
  onSelectRow: (id: string, additive: boolean) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onAddRow: (afterId?: string) => string;
  onDuplicateRow: (id: string) => void;
  onDeleteRow: (id: string) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onBulkEdit: (patch: Record<string, string>) => void;
  onOpenVariants: (handle: string) => void;
  onOpenImages: (handle: string) => void;
  onOpenVariantPhotos: (handle: string) => void;
  /** The store's real lists behind the dropdown cells (category, collections, supplier, shipping profile). */
  lists: ProductLists;
  /** Creates a category (or a subcategory of the row's category) from inside the grid. */
  onCreateCategory: (name: string, kind: 'category' | 'subcategory', rowId: string) => void;
}

const ROW_H = 38;
const HEADER_H = 34;
const OVERSCAN = 6;

/**
 * Virtualised spreadsheet grid. Only the visible window of rows is rendered, so
 * 500+ rows stay smooth. Cells are plain inputs; arrow/Tab/Enter move the focus,
 * paste fills a block from the focused cell, and the toolbar does bulk ops.
 */
export function ProductGrid(props: Props) {
  const { rows, columns, selected, errorRows } = props;
  const [scrollTop, setScrollTop] = useState(0);
  const [viewH, setViewH] = useState(400);
  const [q, setQ] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRefs = useRef<Map<string, HTMLElement>>(new Map());

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setViewH(el.clientHeight));
    ro.observe(el);
    setViewH(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  // Filter by any cell containing the query.
  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const s = q.toLowerCase();
    return rows.filter(r => columns.some(c => (r.cells[c.key] ?? '').toLowerCase().includes(s)));
  }, [rows, columns, q]);

  const total = filtered.length;
  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const end = Math.min(total, Math.ceil((scrollTop + viewH) / ROW_H) + OVERSCAN);
  const visible = filtered.slice(start, end);

  const focusCell = useCallback((id: string, key: string) => {
    const el = inputRefs.current.get(`${id}::${key}`);
    el?.focus();
    if (el instanceof HTMLInputElement) el.select();
  }, []);

  const moveFocus = useCallback((id: string, key: string, dRow: number, dCol: number) => {
    const ri = filtered.findIndex(r => r.id === id);
    const ci = columns.findIndex(c => c.key === key);
    if (ri < 0 || ci < 0) return;
    let nr = ri + dRow, nc = ci + dCol;
    if (dCol > 0 && nc >= columns.length) { nc = 0; nr++; }
    if (dCol < 0 && nc < 0) { nc = columns.length - 1; nr--; }
    nr = Math.max(0, Math.min(total - 1, nr));
    nc = Math.max(0, Math.min(columns.length - 1, nc));
    const target = filtered[nr];
    if (!target) return;
    // Scroll the target into view.
    const el = scrollRef.current;
    if (el) {
      const rowTop = nr * ROW_H;
      if (rowTop < el.scrollTop) el.scrollTop = rowTop;
      else if (rowTop + ROW_H > el.scrollTop + el.clientHeight) el.scrollTop = rowTop + ROW_H - el.clientHeight;
    }
    requestAnimationFrame(() => focusCell(target.id, columns[nc].key));
  }, [filtered, columns, total, focusCell]);

  const onKeyDown = (e: KeyboardEvent, id: string, key: string) => {
    const map: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (map[e.key]) { e.preventDefault(); moveFocus(id, key, ...map[e.key]); }
    else if (e.key === 'Tab') { e.preventDefault(); moveFocus(id, key, 0, e.shiftKey ? -1 : 1); }
    else if (e.key === 'Enter') { e.preventDefault(); moveFocus(id, key, e.shiftKey ? -1 : 1, 0); }
  };

  const onKeyDownDropdown = (e: KeyboardEvent, id: string, key: string) => {
    if (e.key === 'Tab') { e.preventDefault(); moveFocus(id, key, 0, e.shiftKey ? -1 : 1); }
  };

  const onPaste = (e: ClipboardEvent, id: string, key: string) => {
    const text = e.clipboardData.getData('text');
    if (!text) return;
    e.preventDefault();
    const grid = text.replace(/\r/g, '').split('\n').filter((l, i, a) => !(i === a.length - 1 && l === '')).map(l => l.split('\t'));
    props.onPasteBlock(id, key, grid);
  };

  const setInputRef = (id: string, key: string, el: HTMLElement | null) => {
    const k = `${id}::${key}`;
    if (el) inputRefs.current.set(k, el); else inputRefs.current.delete(k);
  };

  // Fixed total width: columns never shrink to fit the screen; the grid scrolls sideways instead.
  const totalWidth = 40 + columns.reduce((n, c) => n + c.width, 0) + 200;
  const allSelected = total > 0 && filtered.every(r => selected.has(r.id));

  return (
    <div className="border border-bone rounded-[10px] overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-cream border-b border-bone">
        <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
          <Search size={14} className="text-slate" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products…" className="flex-1 min-w-0 text-[13px] outline-none bg-transparent" />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="text-slate hover:text-charcoal bg-transparent border-0 cursor-pointer"><X size={13} /></button>}
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => props.onAddRow()} className="flex items-center gap-1 text-[12px] font-medium bg-white border border-bone rounded-md px-2.5 py-[6px] hover:bg-cream cursor-pointer"><Plus size={13} /> Add row</button>
          <button type="button" onClick={props.onDuplicateSelected} disabled={selected.size === 0} className="flex items-center gap-1 text-[12px] bg-white border border-bone rounded-md px-2.5 py-[6px] hover:bg-cream cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"><Copy size={13} /> Duplicate</button>
          <button type="button" onClick={props.onDeleteSelected} disabled={selected.size === 0} className="flex items-center gap-1 text-[12px] bg-white border border-bone rounded-md px-2.5 py-[6px] text-error hover:bg-error-bg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"><Trash2 size={13} /> Delete</button>
        </div>
      </div>

      {/* Grid */}
      <div ref={scrollRef} onScroll={e => setScrollTop(e.currentTarget.scrollTop)} className="relative overflow-auto" style={{ height: 420 }}>
        <div style={{ height: HEADER_H + total * ROW_H, position: 'relative', minWidth: totalWidth }}>
          {/* Header */}
          <div className="sticky top-0 z-10 flex bg-cream border-b border-bone" style={{ height: HEADER_H }}>
            <div className="flex shrink-0 items-center justify-center border-r border-bone" style={{ width: 64 }}>
              <input type="checkbox" checked={allSelected} onChange={props.onSelectAll} aria-label="Select all rows" />
            </div>
            {columns.map(c => (
              <div key={c.key} title={c.hint} className="flex shrink-0 items-center px-2 border-r border-bone text-[11px] font-semibold text-charcoal truncate" style={{ width: c.width }}>
                {c.label}{c.required && <span className="text-error ml-0.5">*</span>}
              </div>
            ))}
            <div className="flex shrink-0 items-center justify-center border-r border-bone text-[11px] text-slate" style={{ width: 200 }}>Actions</div>
          </div>

          {/* Visible rows */}
          <div style={{ transform: `translateY(${HEADER_H + start * ROW_H}px)` }}>
            {visible.map(r => {
              const err = errorRows.get(rows.indexOf(r) + 2); // file line: line 1 is the header, the first row is line 2
              return (
                <div key={r.id} className={`flex border-b border-bone ${selected.has(r.id) ? 'bg-brand-pale-orange' : err ? 'bg-error-bg' : 'bg-white'}`} style={{ height: ROW_H }}>
                  <div className="flex shrink-0 items-center justify-center border-r border-bone" style={{ width: 64 }}>
                    <span className="mr-1 w-6 text-right text-[10px] text-slate tabular-nums" aria-hidden="true">{rows.indexOf(r) + 1}</span><input type="checkbox" checked={selected.has(r.id)} onChange={() => props.onSelectRow(r.id, true)} aria-label="Select row" />
                  </div>
                  {columns.map(c => (
                    <div key={c.key} className="border-r border-bone flex shrink-0 items-center px-1" style={{ width: c.width }}>
                      {c.source === 'collections' ? (
                        <CollectionsCell
                          value={r.cells[c.key] ?? ''}
                          options={props.lists.collections}
                          onChange={v => props.onCell(r.id, c.key, v)}
                          inputRef={el => setInputRef(r.id, c.key, el)}
                          onKeyDown={e => onKeyDownDropdown(e, r.id, c.key)}
                        />
                      ) : c.kind === 'select' ? (
                        <SelectCell
                          value={r.cells[c.key] ?? ''}
                          options={optionsFor(c, r.cells, props.lists) ?? []}
                          labels={c.options ? Object.fromEntries(c.options.map(o => [o.value, o.label])) : undefined}
                          onCreate={c.source === 'category' || c.source === 'subcategory' ? name => props.onCreateCategory(name, c.source as 'category' | 'subcategory', r.id) : undefined}
                          createLabel={c.source === 'subcategory' ? 'Create subcategory' : 'Create category'}
                          onChange={v => props.onCell(r.id, c.key, v)}
                          inputRef={el => setInputRef(r.id, c.key, el)}
                          onKeyDown={e => onKeyDownDropdown(e, r.id, c.key)}
                        />
                      ) : (
                      <input
                        ref={el => setInputRef(r.id, c.key, el)}
                        value={r.cells[c.key] ?? ''}
                        onChange={e => props.onCell(r.id, c.key, e.target.value)}
                        onKeyDown={e => onKeyDown(e, r.id, c.key)}
                        onPaste={e => onPaste(e, r.id, c.key)}
                        inputMode={c.kind === 'number' ? 'decimal' : undefined}
                        placeholder={c.required ? 'Required' : ''}
                        className="w-full text-[13px] outline-none bg-transparent text-charcoal px-1 py-1"
                      />
                      )}
                    </div>
                  ))}
                  <div className="flex shrink-0 items-center justify-center gap-2 border-r border-bone" style={{ width: 200 }}>
                    {r.cells['Handle']?.trim() ? <>
                      <button type="button" title="Variants" onClick={() => props.onOpenVariants(r.cells['Handle'].trim())} className="text-[11px] text-brand-orange bg-transparent border-0 cursor-pointer">Variants</button>
                      <button type="button" title="Product photos" onClick={() => props.onOpenImages(r.cells['Handle'].trim())} className="text-[11px] text-brand-orange bg-transparent border-0 cursor-pointer">Photos</button>
                      <button type="button" title="Photos for each variant / colour" onClick={() => props.onOpenVariantPhotos(r.cells['Handle'].trim())} className="text-[11px] text-brand-orange bg-transparent border-0 cursor-pointer">Variant photos</button>
                    </> : <button type="button" title="Add variant options" onClick={() => props.onOpenVariants('')} className="text-[11px] text-brand-orange bg-transparent border-0 cursor-pointer">Variants</button>}
                    <button type="button" title="Duplicate row" onClick={() => props.onDuplicateRow(r.id)} className="text-slate hover:text-charcoal bg-transparent border-0 cursor-pointer"><Copy size={12} /></button>
                    <button type="button" title="Delete row" onClick={() => props.onDeleteRow(r.id)} className="text-slate hover:text-error bg-transparent border-0 cursor-pointer"><Trash2 size={12} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="px-3 py-1.5 bg-cream border-t border-bone text-[11px] text-slate flex items-center justify-between">
        <span>{total} row{total !== 1 ? 's' : ''}{q ? ` (filtered from ${rows.length})` : ''} · {selected.size} selected</span>
        <span>Arrow keys / Tab to move · paste a block from Excel</span>
      </div>
    </div>
  );
}