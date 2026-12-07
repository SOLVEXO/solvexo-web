import type { ReactNode } from 'react';
import { gravityTheme as t } from '../theme.config';
import { gxbGlass, gxbMicro, gxbMuted } from './gravityBookingStyle';

/** A labelled form row: micro-label above, control below, label tied to the control. */
export function GxbField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5" style={{ fontSize: 13 }}>
      <span style={{ ...gxbMicro, ...gxbMuted }}>{label}</span>
      {children}
    </label>
  );
}

/** Numbered step panel: big numeral, micro title, glass body. */
export function GxbStep({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="gxb-step flex flex-col gap-4 p-5 sm:p-7" style={gxbGlass} aria-label={title}>
      <header className="flex items-baseline gap-4">
        <span aria-hidden style={{ fontSize: 44, lineHeight: 1, fontWeight: 300, color: 'transparent', WebkitTextStroke: `1px ${t.colors.borderStrong}` }}>{n}</span>
        <h2 className="m-0" style={{ ...gxbMicro, fontSize: 13 }}>{title}</h2>
      </header>
      {children}
    </section>
  );
}
