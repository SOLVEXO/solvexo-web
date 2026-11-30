import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Palette, Check } from 'lucide-react';
import { clsx } from 'clsx';
import { apiGetBrandKit } from '@/api/services/storeTheme';
import {
  SIDEBAR_PRESETS, DEFAULT_SIDEBAR_PRESET, HEX6, customThemeWarning, resolveSidebarTheme,
  type SidebarThemeGroup, type StoredSidebarThemeValue,
} from './sidebarThemes';

interface Props {
  storeId: string;
  /** What is applied right now (null = default). */
  value: StoredSidebarThemeValue | null;
  /** Only owners / staff with `settings.general.manage` can change it; everyone else just sees it. */
  canEdit: boolean;
  /** Called on every pick; the caller applies it at once and saves it. */
  onPick: (next: StoredSidebarThemeValue) => void;
  saving?: boolean;
  error?: string;
  /** Icon-only button (collapsed rail). */
  compact?: boolean;
  buttonClassName?: string;
}

const GROUPS: SidebarThemeGroup[] = ['Dark', 'Light', 'Bold'];
const POPOVER_W = 308;

export function SidebarThemePicker({ storeId, value, canEdit, onPick, saving, error, compact, buttonClassName }: Props) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  const currentId = value?.preset ?? DEFAULT_SIDEBAR_PRESET;
  const [bg, setBg] = useState(value?.preset === 'custom' && value.bg ? value.bg : '#1F2937');
  const [accent, setAccent] = useState(value?.preset === 'custom' && value.accent ? value.accent : '#F59E0B');
  // Keep the custom fields equal to the applied custom theme (changed from elsewhere, e.g. "Use my brand colours").
  const customKey = value?.preset === 'custom' ? `${value.bg}|${value.accent}` : '';
  const [seenCustom, setSeenCustom] = useState(customKey);
  if (seenCustom !== customKey) {
    setSeenCustom(customKey);
    if (value?.bg) setBg(value.bg);
    if (value?.accent) setAccent(value.accent);
  }
  const [brandMsg, setBrandMsg] = useState('');
  const [brandBusy, setBrandBusy] = useState(false);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    // Anchor to the sidebar's right edge (the collapse button sits next to this one and must stay clickable).
    const edge = btnRef.current.closest('aside')?.getBoundingClientRect().right ?? r.right;
    const left = Math.min(edge + 10, window.innerWidth - POPOVER_W - 12);
    const top = Math.max(12, Math.min(r.top - 8, window.innerHeight - 560));
    setPos({ left: Math.max(12, left), top });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const customValid = HEX6.test(bg) && HEX6.test(accent);
  const warning = customThemeWarning(bg, accent);

  const useBrandColours = async () => {
    setBrandMsg(''); setBrandBusy(true);
    try {
      const res = await apiGetBrandKit(storeId);
      const kit = res.data;
      if (!kit || !HEX6.test(kit.primaryColor)) { setBrandMsg('No brand colour is set yet. Add it in Online Store → Brand Kit.'); return; }
      const nextBg = kit.primaryColor;
      const nextAccent = HEX6.test(kit.accentColor) ? kit.accentColor : '#FFFFFF';
      setBg(nextBg); setAccent(nextAccent);
      if (canEdit) onPick({ preset: 'custom', bg: nextBg, accent: nextAccent });
    } catch {
      setBrandMsg('Could not read your Brand Kit. Try again.');
    } finally {
      setBrandBusy(false);
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        title="Sidebar colours"
        aria-label="Sidebar colours"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={buttonClassName ?? 'size-7 rounded-md flex items-center justify-center shrink-0 cursor-pointer'}
      >
        <Palette size={compact ? 15 : 15} />
      </button>

      {open && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label="Sidebar colours"
          style={{ position: 'fixed', left: pos.left, top: pos.top, width: POPOVER_W, zIndex: 80 }}
          className="bg-white border border-bone rounded-2xl shadow-xl p-4 max-h-[calc(100vh-24px)] overflow-y-auto"
          data-lenis-prevent
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] font-semibold text-charcoal">Sidebar colours</p>
            {saving && <span className="text-[11px] text-slate">Saving…</span>}
          </div>
          {!canEdit && <p className="text-[11.5px] text-slate mb-3">Only the store owner (or staff who can manage store settings) can change this.</p>}
          {error && <p role="alert" className="text-[11.5px] text-[#c0392b] mb-3">{error}</p>}

          {GROUPS.map(group => (
            <div key={group} className="mb-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate mb-1.5">{group}</p>
              <div className="grid grid-cols-4 gap-2">
                {SIDEBAR_PRESETS.filter(p => p.group === group).map(p => {
                  const selected = currentId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => onPick({ preset: p.id })}
                      aria-pressed={selected}
                      title={p.label}
                      className={clsx(
                        'group flex flex-col items-center gap-1 rounded-lg p-1 border bg-transparent',
                        canEdit ? 'cursor-pointer hover:border-charcoal' : 'cursor-default opacity-80',
                        selected ? 'border-charcoal' : 'border-transparent',
                      )}
                    >
                      <span className="relative block w-full h-9 rounded-md overflow-hidden border border-black/10" style={{ backgroundColor: p.bg }}>
                        <span className="absolute left-1.5 top-1.5 h-1 w-6 rounded-full opacity-60" style={{ backgroundColor: resolveSidebarTheme({ preset: p.id }).isLight ? '#1F1D1B' : '#FFFFFF' }} />
                        <span className="absolute left-1.5 top-4 h-1 w-8 rounded-full" style={{ backgroundColor: p.accent }} />
                        {selected && (
                          <span className="absolute right-1 bottom-1 size-4 rounded-full bg-white flex items-center justify-center shadow">
                            <Check size={10} className="text-charcoal" />
                          </span>
                        )}
                      </span>
                      <span className="text-[10.5px] text-charcoal leading-none">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="border-t border-bone pt-3 mt-1">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate">Custom</p>
              {currentId === 'custom' && <span className="text-[10.5px] text-brand-deep-orange font-semibold">In use</span>}
            </div>
            <div className="grid grid-cols-2 gap-3 mb-2">
              {([['Background', bg, setBg], ['Accent', accent, setAccent]] as const).map(([label, val, set]) => (
                <label key={label} className="flex flex-col gap-1 text-[11px] text-slate">
                  {label}
                  <span className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={HEX6.test(val) ? val : '#000000'}
                      disabled={!canEdit}
                      onChange={e => set(e.target.value)}
                      aria-label={`${label} colour`}
                      className="size-8 p-0 border border-bone rounded-md bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={val}
                      disabled={!canEdit}
                      maxLength={7}
                      onChange={e => set(e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`)}
                      aria-label={`${label} hex`}
                      className="min-w-0 w-full h-8 px-2 rounded-md border border-bone text-[12px] text-charcoal uppercase"
                    />
                  </span>
                </label>
              ))}
            </div>
            {warning && <p className="text-[11px] text-[#b45309] mb-2">{warning}</p>}
            {brandMsg && <p className="text-[11px] text-slate mb-2">{brandMsg}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!canEdit || !customValid}
                onClick={() => onPick({ preset: 'custom', bg, accent })}
                className="flex-1 h-8 rounded-md bg-charcoal text-white text-[12px] font-semibold border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Use custom colours
              </button>
              <button
                type="button"
                disabled={!canEdit || brandBusy}
                onClick={useBrandColours}
                className="flex-1 h-8 rounded-md border border-bone bg-white text-charcoal text-[12px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {brandBusy ? 'Reading…' : 'Brand colours'}
              </button>
            </div>
          </div>

          {canEdit && currentId !== DEFAULT_SIDEBAR_PRESET && (
            <button
              type="button"
              onClick={() => onPick({ preset: DEFAULT_SIDEBAR_PRESET })}
              className="mt-3 w-full h-8 rounded-md bg-transparent border-0 text-[12px] text-slate underline cursor-pointer"
            >
              Reset to default (Carbon)
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
