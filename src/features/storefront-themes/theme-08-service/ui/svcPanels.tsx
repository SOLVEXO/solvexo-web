import type { CSSProperties, ReactNode } from 'react';
import { svcTheme as t } from '../theme.config';

/** Svc's content box: a bordered panel with a blue top rule and a soft title bar (Svc pages use these instead of Maison's rounded cards). */
export function SvcPanel({ title, action, children, flush = false, tone = 'line', style }: {
  title?: ReactNode; action?: ReactNode; children: ReactNode; flush?: boolean; tone?: 'line' | 'soft'; style?: CSSProperties;
}) {
  return (
    <section className="sv-panel overflow-hidden" style={{
      border: `1px solid ${t.colors.border}`, borderRadius: 'var(--sv-r-lg)',
      background: tone === 'soft' ? t.colors.bgAlt : t.colors.bg, color: t.colors.ink, fontFamily: t.fonts.body, ...style,
    }}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-2 px-6 pt-5 pb-1">
          {title && <h2 className="sv-panel-title" style={{ fontFamily: t.fonts.display }}><span aria-hidden className="sv-panel-dot" />{title}</h2>}
          {action}
        </header>
      )}
      <div className={flush ? '' : 'p-6'}>{children}</div>
    </section>
  );
}

/** Row of labelled facts (order number, date, status...) divided by thin rules. */
export function SvcFactStrip({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="m-0 grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
      {items.map((it, i) => (
        <div key={it.label} className="px-5 py-4" style={{ background: i === 0 ? t.colors.highlight : t.colors.bgAlt, color: i === 0 ? t.colors.highlightInk : undefined, borderRadius: 'var(--sv-r-md)' }}>
          <dt className="text-xs font-medium" style={{ color: i === 0 ? t.colors.highlightInk : t.colors.inkMuted, opacity: i === 0 ? .75 : 1 }}>{it.label}</dt>
          <dd className="m-0 mt-1 text-[15px] font-semibold">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** List-item box: bordered, with a blue rule on the start edge (soft = plain tinted panel). Used for rows in Svc's account lists. */
export function SvcCard({ children, tone = 'line', className = '', style }: { children: ReactNode; tone?: 'line' | 'soft'; className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={{
      padding: 'clamp(16px, 2vw, 22px)', borderRadius: 'var(--sv-r-md)', color: t.colors.ink,
      background: tone === 'soft' ? t.colors.bgAlt : t.colors.bg,
      border: tone === 'soft' ? 'none' : `1px solid ${t.colors.border}`,
      ...style,
    }}>{children}</div>
  );
}
