import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { Select } from '@/components/comman/ui';

const cellBase = 'w-full text-[13px] outline-none bg-transparent text-charcoal px-1 py-1';

/** A dropdown cell: a blank choice, the real list, and the typed value kept visible (marked) when it is not in the list. */
export function SelectCell({
  value, options, labels, onChange, inputRef, onKeyDown, disabled, onCreate, createLabel,
}: {
  value: string;
  options: string[];
  /** Optional display text per option value (static columns such as Status). */
  labels?: Record<string, string>;
  onChange: (v: string) => void;
  inputRef: (el: HTMLElement | null) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  disabled?: boolean;
  /** Adds a "create" row to the dropdown; receives the name the person typed. */
  onCreate?: (name: string) => void;
  createLabel?: string;
}) {
  const known = !value || options.some(o => o.toLowerCase() === value.toLowerCase());
  // Match case-insensitively so "clothing" from an old file still shows "Clothing" selected.
  const selected = known ? (options.find(o => o.toLowerCase() === value.toLowerCase()) ?? '') : value;
  return (
    <Select
      ref={inputRef as Ref<HTMLButtonElement>}
      value={selected}
      disabled={disabled}
      onValueChange={onChange}
      onKeyDown={onKeyDown as unknown as React.KeyboardEventHandler<HTMLSelectElement>}
      aria-invalid={!known || undefined}
      variant="filter"
      onCreate={onCreate}
      createLabel={createLabel}
      wrapperClassName="w-full"
      className={`!min-h-0 !border-transparent !bg-transparent !px-1 !py-1 !text-[13px] ${known ? '' : '!text-error'}`}
      options={[
        { value: '', label: '—' },
        ...(!known ? [{ value, label: `${value} (not in your list)` }] : []),
        ...options.filter(o => o !== '').map(o => ({ value: o, label: labels?.[o] ?? o })),
      ]}
    />
  );
}

const splitList = (v: string) => v.split(';').map(s => s.trim()).filter(Boolean);

/** Collections cell: tick any number of the store's manual collections (a product can be in many). */
export function CollectionsCell({
  value, options, onChange, inputRef, onKeyDown,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  inputRef: (el: HTMLElement | null) => void;
  onKeyDown: (e: KeyboardEvent) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const chosen = splitList(value);
  const lower = new Set(chosen.map(c => c.toLowerCase()));
  const unknown = chosen.filter(c => !options.some(o => o.toLowerCase() === c.toLowerCase()));

  const toggleOpen = () => {
    if (!open && btn.current) {
      const r = btn.current.getBoundingClientRect();
      setPos({ left: r.left, top: r.bottom + 2, width: Math.max(r.width, 220) });
    }
    setOpen(o => !o);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || btn.current?.contains(t)) return;
      setOpen(false);
    };
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    // Scrolling the grid would leave the panel floating: close it instead.
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  const toggle = (name: string) => {
    const next = lower.has(name.toLowerCase())
      ? chosen.filter(c => c.toLowerCase() !== name.toLowerCase())
      : [...chosen, name];
    onChange(next.join('; '));
  };

  const label = chosen.length === 0 ? '—' : chosen.length === 1 ? chosen[0] : `${chosen.length} collections`;

  return (
    <>
      <button
        ref={el => { btn.current = el; inputRef(el); }}
        type="button"
        onClick={toggleOpen}
        onKeyDown={onKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={chosen.join(', ')}
        className={`${cellBase} flex items-center justify-between gap-1 text-left cursor-pointer ${unknown.length ? 'text-error' : ''}`}
      >
        <span className="truncate">{label}</span>
        <ChevronDown size={12} className="shrink-0 text-slate" />
      </button>
      {open && pos && createPortal(
        <div
          ref={panel}
          role="listbox"
          aria-multiselectable="true"
          style={{ position: 'fixed', left: pos.left, top: pos.top, minWidth: pos.width, zIndex: 1000 }}
          className="max-h-[260px] overflow-auto bg-white border border-bone rounded-md shadow-lg py-1"
        >
          {options.length === 0 && <p className="px-3 py-2 text-[12px] text-slate">No manual collections yet. Create one in Collections first.</p>}
          {options.map(o => {
            const on = lower.has(o.toLowerCase());
            return (
              <button key={o} type="button" role="option" aria-selected={on} onClick={() => toggle(o)}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-cream bg-transparent border-0 cursor-pointer">
                <Check size={13} className={on ? 'text-brand-orange' : 'invisible'} />
                <span className="truncate">{o}</span>
              </button>
            );
          })}
          {unknown.map(u => (
            <button key={u} type="button" onClick={() => toggle(u)} className="w-full px-3 py-1.5 text-left text-[12px] text-error hover:bg-cream bg-transparent border-0 cursor-pointer">
              {u} (not in your list) — click to remove
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
