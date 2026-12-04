import type { CSSProperties, ReactNode } from 'react';
import { gravityTheme as t } from '../theme.config';

/** Gravity content box: white with a hairline border (soft = plain #F5F5F5 panel), sharp corners, plain 20 px title. */
export function GravityPanel({ title, action, children, flush = false, tone = 'line', style }: {
  title?: ReactNode; action?: ReactNode; children: ReactNode; flush?: boolean; tone?: 'line' | 'soft'; style?: CSSProperties;
}) {
  return (
    <section className="overflow-hidden" style={{
      borderRadius: 0, background: tone === 'soft' ? '#F5F5F5' : '#fff', color: '#252525', fontFamily: t.fonts.body,
      border: tone === 'soft' ? 'none' : '1px solid #E6E6E6', ...style,
    }}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-2 px-6 pb-1 pt-5">
          {title && <h2 className="m-0 text-[20px] font-normal">{title}</h2>}
          {action}
        </header>
      )}
      <div className={flush ? '' : 'p-6'}>{children}</div>
    </section>
  );
}

/** Row of labelled facts (order number, date, status...) in one white card, divided by hairlines. */
export function GravityFactStrip({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="m-0 grid overflow-hidden" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', borderRadius: 0, background: '#F5F5F5' }}>
      {items.map((it, i) => (
        <div key={it.label} className="px-6 py-5" style={{ borderInlineStart: i === 0 ? 'none' : '1px solid #E6E6E6' }}>
          <dt className="text-[13px] font-normal" style={{ color: '#6B7280' }}>{it.label}</dt>
          <dd className="m-0 mt-1 text-[16px] font-medium" style={{ color: '#1F2937' }}>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** List-item box: white, 20 px corners, soft shadow (soft = plain tinted panel). Used for rows in the account lists. */
export function GravityCard({ children, tone = 'line', className = '', style }: { children: ReactNode; tone?: 'line' | 'soft'; className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={{
      padding: 'clamp(16px, 2vw, 22px)', borderRadius: 0, color: '#252525',
      background: tone === 'soft' ? '#F5F5F5' : '#fff',
      border: tone === 'soft' ? 'none' : '1px solid #E6E6E6', ...style,
    }}>{children}</div>
  );
}
