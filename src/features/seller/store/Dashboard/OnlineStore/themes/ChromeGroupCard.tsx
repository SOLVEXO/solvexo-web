import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

/** One row in the Customize sidebar's Header / Footer groups (announcement bar, header, footer).
 *  Closed it is a flat row; open it becomes the whole screen of that part (same compact look as an
 *  opened section). Opening it selects that part in the preview; selecting the part in the preview opens it here. */
export function ChromeGroupCard({ title, subtitle, icon, open, onToggle, children }: {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={`group/row rounded-lg transition-colors ${open ? 'sx-drilled' : 'hover:bg-[#F3EFE6]'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} title={subtitle}
        className="w-full flex items-center gap-2 px-2 py-1 bg-transparent border-none cursor-pointer text-left">
        <span className="shrink-0 w-6 h-6 flex items-center justify-center text-black">{icon}</span>
        <span className="flex-1 min-w-0">
          <span className="block text-[12px] font-medium text-charcoal">{title}</span>
        </span>
        {!open && <ChevronRight size={15} className="text-slate shrink-0 transition-opacity lg:opacity-0 lg:group-hover/row:opacity-100" />}
      </button>
      {open && <div className="px-2 pb-3 pt-1 border-t border-bone">{children}</div>}
    </div>
  );
}
