import type { ReactNode } from 'react';

export function SectionTitle({ title, hint, action }: { title: string; hint: string; action?: ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
      <div><h3 className="m-0 text-[14px] font-semibold text-carbon">{title}</h3><p className="m-0 text-[12px] text-slate">{hint}</p></div>
      {action}
    </div>
  );
}
