import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { scrollRootRef } from '@/utils/scrollRoot';
import { gravityTheme as t } from '../theme.config';
import '../gravity-chrome.css';

/**
 * Gravity's one drawer: a 460px white panel (full width on phones) over a blurred dark backdrop.
 * The backdrop fades in first, the panel follows .3s later. Esc and a backdrop click close it,
 * focus moves inside and is kept there, and page scrolling is locked once the panel is in view.
 */
export function GravityDrawer({ open, onClose, title, side = 'right', children, footer, label }: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  side?: 'right' | 'left';
  children: ReactNode;
  footer?: ReactNode;
  label?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    const lock = window.setTimeout(() => {
      const el = scrollRootRef.current;
      if (el) el.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    }, 300);
    const focus = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('input, button, a[href]')?.focus(), 360);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      const f = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(x => x.offsetParent !== null);
      if (f.length === 0) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(lock); window.clearTimeout(focus);
      document.removeEventListener('keydown', onKey);
      const el = scrollRootRef.current;
      if (el) el.style.overflow = '';
      document.body.style.overflow = '';
      lastFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      className={`gx-drawer-layer ${open ? 'is-open' : ''}`}
      style={{ ['--gv-font' as string]: t.fonts.body }}
      aria-hidden={!open}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div ref={panel} className={`gx-drawer ${side === 'left' ? 'is-left' : ''}`} role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)} inert={!open}>
        <div className="gx-drawer-head">
          <h2 className="gx-drawer-title">{title}</h2>
          <button type="button" className="gx-drawer-close" onClick={onClose} aria-label={ts('common.close', 'Close')}><X size={16} aria-hidden /></button>
        </div>
        <div className="gx-drawer-body">{children}</div>
        {footer && <div className="gx-drawer-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
