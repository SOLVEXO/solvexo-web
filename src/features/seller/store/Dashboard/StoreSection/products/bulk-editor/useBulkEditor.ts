import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  columnsFor, emptyRow, newRowId, rowsToCsv,
  findDuplicateCombos, type EditorRow, type EditorColumn,
} from './types';

/**
 * State for the Visual Bulk Product Editor: rows, undo/redo, dirty tracking,
 * selection, and a localStorage draft so a seller can resume after a reload.
 *
 * Rows are the single source of truth; the CSV is derived on demand and is what
 * gets previewed / queued. Nothing here talks to the network.
 */

const DRAFT_KEY = (storeId: string) => `solvexo:bulk-editor-draft:${storeId}`;
const MAX_HISTORY = 100;

interface Draft {
  advanced: boolean;
  rows: EditorRow[];
  savedAt: number;
}

export interface BulkEditorState {
  storeId: string;
  rows: EditorRow[];
  columns: EditorColumn[];
  advanced: boolean;
  setAdvanced: (v: boolean) => void;

  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  selectRow: (id: string, additive: boolean) => void;
  selectAll: () => void;
  clearSelection: () => void;

  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;

  setCell: (id: string, key: string, value: string) => void;
  setCells: (id: string, patch: Record<string, string>) => void;
  /** Several cell changes in ONE undo step: { rowId: { column: value } }. */
  patchRows: (updates: Record<string, Record<string, string>>) => void;
  /** Paste a TSV block starting at (rowId, colKey); appends rows as needed. Atomic. */
  pasteBlock: (rowId: string, colKey: string, matrix: string[][]) => void;
  addRow: (afterId?: string) => string;
  addRows: (rows: EditorRow[]) => void;
  duplicateRow: (id: string) => void;
  duplicateSelected: () => void;
  deleteRow: (id: string) => void;
  deleteSelected: () => void;
  replaceRows: (rows: EditorRow[]) => void;
  bulkEdit: (patch: Record<string, string>) => void;
  undo: () => void;
  redo: () => void;

  csv: string;
  duplicateCombos: ReturnType<typeof findDuplicateCombos>;
  rowCount: number;

  saveDraft: () => void;
  clearDraft: () => void;
  hasDraft: boolean;
  draftSavedAt: number | null;
}

export function useBulkEditor(storeId: string): BulkEditorState {
  const [advanced, setAdvancedState] = useState(false);
  const columns = useMemo(() => columnsFor(advanced), [advanced]);

  const [rows, setRows] = useState<EditorRow[]>(() => [emptyRow(columnsFor(false))]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [past, setPast] = useState<EditorRow[][]>([]);
  const [future, setFuture] = useState<EditorRow[][]>([]);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);

  // Keep a ref of rows for the history push without stale closures.
  const rowsRef = useRef(rows);
  useEffect(() => { rowsRef.current = rows; }, [rows]);

  // Load a saved draft on mount / store change.
  useEffect(() => {
    let cancelled = false;
    try {
      const raw = localStorage.getItem(DRAFT_KEY(storeId));
      if (raw) {
        const d = JSON.parse(raw) as Draft;
        if (!cancelled && d && Array.isArray(d.rows) && d.rows.length > 0) {
          setAdvancedState(!!d.advanced);
          setRows(d.rows.map(r => ({ id: r.id || newRowId(), cells: { ...r.cells } })));
          setDirty(true);
          setDraftSavedAt(d.savedAt ?? null);
        }
      }
    } catch { /* ignore a corrupt draft */ }
    return () => { cancelled = true; };
  }, [storeId]);

  const pushHistory = useCallback((snapshot: EditorRow[]) => {
    setPast(p => [...p, snapshot].slice(-MAX_HISTORY));
    setFuture([]);
  }, []);

  const commit = useCallback((next: EditorRow[]) => {
    pushHistory(rowsRef.current);
    rowsRef.current = next; // sync so a second edit in the same tick isn't stale
    setRows(next);
    setDirty(true);
  }, [pushHistory]);

  const setCell = useCallback((id: string, key: string, value: string) => {
    const cur = rowsRef.current;
    const idx = cur.findIndex(r => r.id === id);
    if (idx < 0 || (cur[idx].cells[key] ?? '') === value) return;
    const next = cur.slice();
    next[idx] = { ...next[idx], cells: { ...next[idx].cells, [key]: value } };
    commit(next);
  }, [commit]);

  const setCells = useCallback((id: string, patch: Record<string, string>) => {
    const cur = rowsRef.current;
    const idx = cur.findIndex(r => r.id === id);
    if (idx < 0) return;
    const next = cur.slice();
    next[idx] = { ...next[idx], cells: { ...next[idx].cells, ...patch } };
    commit(next);
  }, [commit]);

  /** Several cell changes in ONE undo step: { rowId: { column: value } }. */
  const patchRows = useCallback((updates: Record<string, Record<string, string>>) => {
    const cur = rowsRef.current;
    let changed = false;
    const next = cur.map(r => {
      const p = updates[r.id];
      if (!p) return r;
      const differs = Object.entries(p).some(([k, v]) => (r.cells[k] ?? '') !== v);
      if (!differs) return r;
      changed = true;
      return { ...r, cells: { ...r.cells, ...p } };
    });
    if (changed) commit(next);
  }, [commit]);

  const pasteBlock = useCallback((rowId: string, colKey: string, matrix: string[][]) => {
    if (!matrix.length) return;
    const cur = rowsRef.current;
    const ri = cur.findIndex(r => r.id === rowId);
    const ci = columns.findIndex(c => c.key === colKey);
    if (ri < 0 || ci < 0) return;
    // Build the full next row list: existing rows, plus empty rows appended when
    // the paste is taller than what is on screen (so a 500-row Excel block works).
    const next = cur.slice();
    const needed = ri + matrix.length - next.length;
    for (let i = 0; i < needed; i++) next.push(emptyRow(columns));
    // Fill each pasted cell into its target row (one atomic commit below).
    matrix.forEach((line, dr) => {
      const row = next[ri + dr];
      if (!row) return;
      const cells = { ...row.cells };
      line.forEach((val, dc) => {
        const col = columns[ci + dc];
        if (col) cells[col.key] = val;
      });
      next[ri + dr] = { ...row, cells };
    });
    commit(next);
  }, [columns, commit]);

  const addRow = useCallback((afterId?: string) => {
    const row = emptyRow(columns);
    const cur = rowsRef.current;
    const next = cur.slice();
    const at = afterId ? next.findIndex(r => r.id === afterId) : -1;
    if (at >= 0) next.splice(at + 1, 0, row); else next.push(row);
    commit(next);
    return row.id;
  }, [columns, commit]);

  const addRows = useCallback((newRows: EditorRow[]) => {
    commit([...rowsRef.current, ...newRows]);
  }, [commit]);

  const duplicateRow = useCallback((id: string) => {
    const cur = rowsRef.current;
    const idx = cur.findIndex(r => r.id === id);
    if (idx < 0) return;
    const copy: EditorRow = { id: newRowId(), cells: { ...cur[idx].cells } };
    const next = cur.slice();
    next.splice(idx + 1, 0, copy);
    commit(next);
  }, [commit]);

  const deleteRow = useCallback((id: string) => {
    const cur = rowsRef.current;
    if (cur.length <= 1) {
      // Always keep at least one row.
      commit([emptyRow(columns)]);
      return;
    }
    commit(cur.filter(r => r.id !== id));
    setSelected(s => { const n = new Set(s); n.delete(id); return n; });
  }, [columns, commit]);

  const setAdvanced = useCallback((v: boolean) => {
    setAdvancedState(v);
    // Newly-revealed advanced columns get blank cells on existing rows.
    if (v) {
      const cols = columnsFor(true);
      setRows(cur => cur.map(r => {
        const cells = { ...r.cells };
        for (const c of cols) if (cells[c.key] === undefined) cells[c.key] = '';
        return { ...r, cells };
      }));
    }
  }, []);

  const selectRow = useCallback((id: string, additive: boolean) => {
    setSelected(s => {
      if (!additive) return new Set([id]);
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }, []);

  const selectAll = useCallback(() => setSelected(new Set(rowsRef.current.map(r => r.id))), []);
  const clearSelection = useCallback(() => setSelected(new Set()), []);

  const duplicateSelected = useCallback(() => {
    const cur = rowsRef.current;
    const next: EditorRow[] = [];
    for (const r of cur) {
      next.push(r);
      if (selected.has(r.id)) next.push({ id: newRowId(), cells: { ...r.cells } });
    }
    commit(next);
  }, [selected, commit]);

  const deleteSelected = useCallback(() => {
    if (selected.size === 0) return;
    let next = rowsRef.current.filter(r => !selected.has(r.id));
    if (next.length === 0) next = [emptyRow(columns)];
    commit(next);
    setSelected(new Set());
  }, [selected, columns, commit]);

  const replaceRows = useCallback((next: EditorRow[]) => {
    commit(next.length ? next : [emptyRow(columns)]);
    setSelected(new Set());
  }, [columns, commit]);

  const bulkEdit = useCallback((patch: Record<string, string>) => {
    if (selected.size === 0) return;
    const cur = rowsRef.current;
    const next = cur.map(r => selected.has(r.id) ? { ...r, cells: { ...r.cells, ...patch } } : r);
    commit(next);
  }, [selected, commit]);

  const undo = useCallback(() => {
    setPast(p => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      setFuture(f => [rowsRef.current, ...f]);
      setRows(prev);
      setDirty(true);
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture(f => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast(p => [...p, rowsRef.current]);
      setRows(next);
      setDirty(true);
      return f.slice(1);
    });
  }, []);

  const csv = useMemo(() => rowsToCsv(rows, columns), [rows, columns]);
  const duplicateCombos = useMemo(() => findDuplicateCombos(rows), [rows]);

  const saveDraft = useCallback(() => {
    try {
      const d: Draft = { advanced, rows: rowsRef.current, savedAt: Date.now() };
      localStorage.setItem(DRAFT_KEY(storeId), JSON.stringify(d));
      setDraftSavedAt(d.savedAt);
    } catch { /* storage full / unavailable */ }
  }, [advanced, storeId]);

  const clearDraft = useCallback(() => {
    try { localStorage.removeItem(DRAFT_KEY(storeId)); } catch { /* ignore */ }
    setDraftSavedAt(null);
  }, [storeId]);

  // Ctrl/Cmd+Z / Shift+Z while not typing in a field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  return {
    storeId, rows, columns, advanced, setAdvanced,
    selected, setSelected, selectRow, selectAll, clearSelection,
    dirty, canUndo: past.length > 0, canRedo: future.length > 0,
    setCell, setCells, patchRows, pasteBlock, addRow, addRows, duplicateRow, duplicateSelected,
    deleteRow, deleteSelected, replaceRows, bulkEdit, undo, redo,
    csv, duplicateCombos, rowCount: rows.length,
    saveDraft, clearDraft, hasDraft: draftSavedAt !== null, draftSavedAt,
  };
}