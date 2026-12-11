import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, Loader2 } from 'lucide-react';
import { useStoreWorkspace } from '@/components/layouts/StoreLayout';
import { useToast } from '@/contexts/ToastContext';
import { apiCreatePreviewLink } from '@/api/services/storeTheme';

/**
 * The slim top bar for the dedicated fullscreen theme editor (Customize /
 * Header & Footer / Edit Code — see `ThemeEditorLayout.tsx`). Replaces each
 * page's previous use of the dashboard's `StorePageHeader` — same title/
 * subtitle/actions shape, but with an explicit "← Themes" exit control and
 * none of `StorePageHeader`'s dashboard-specific chrome (store switcher,
 * notification bell, mobile drill-back-to-dashboard button).
 *
 * Deliberately a pure shell: every button/handler a page passes as
 * `children` is that page's own existing, untouched logic — this component
 * only supplies the exit link, title/subtitle, and the sticky slim-bar
 * layout, so no editor behavior is duplicated or reimplemented here.
 */
export function EditorTopBar({ exitTo, title, subtitle, children, exitInRail }: {
  exitTo: string;
  /** The editor shows its own exit button in a side rail on large screens: hide this one there. */
  exitInRail?: boolean;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  const { store } = useStoreWorkspace();

  // Same real per-store browser-tab title `StorePageHeader` set — restores
  // "Solvexo" on unmount, identical convention.
  useEffect(() => {
    document.title = `${store?.name || 'Solvexo'} - ${title}`;
    return () => { document.title = 'Solvexo'; };
  }, [store?.name, title]);

  return (
    <div className="bg-white border-b border-bone px-4 md:px-5 py-1.5 flex items-center gap-3 flex-wrap justify-between sticky top-0 z-10 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          to={exitTo}
          className={`shrink-0 flex items-center gap-1.5 text-[12.5px] font-semibold text-charcoal no-underline px-2.5 py-[7px] rounded-lg border border-bone bg-white hover:bg-cream ${exitInRail ? 'lg:hidden' : ''}`}
          title="Exit editor — back to Themes"
        >
          <ArrowLeft size={14} /> Themes
        </Link>
        <img src="/brand/solvexo-logo.png" alt="Solvexo" className="hidden lg:block h-6 w-auto shrink-0 object-contain" />
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-charcoal truncate leading-tight">{title}</p>
          {subtitle && <p className="text-[10px] text-slate truncate leading-tight">{subtitle}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap justify-end min-w-0">
        {children}
      </div>
    </div>
  );
}

/**
 * Opens the store's real, already-built "Share Preview" link (see
 * `ThemeLibraryPage.tsx`'s `SharePreviewModal`, which mints the identical
 * token) directly in a new tab — reused here, not duplicated, as the
 * editor top bar's "Preview" action. Disclosed, real scope limit (same one
 * `SharePreviewModal` already discloses): this shows the draft's theme
 * colors/header/footer over sample content, not the seller's live product
 * catalog — there is no broader "preview this exact draft page" session
 * mechanism yet for Home/Product/Collection/etc. section content, and
 * building one is out of scope for this pass (shell/chrome only).
 */
export const PAGE_PREVIEW_KEY = (storeId: string) => `solvexo:page-preview:${storeId}`;

export function PreviewButton({ storeId, installedThemeId, page }: { storeId: string; installedThemeId?: string; page?: { label: string; sections: unknown[] } | null }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await apiCreatePreviewLink(storeId, installedThemeId);
      // Hand the page being edited (with unsaved changes) to the new tab, so it shows THAT page and not always Home.
      let withPage = false;
      if (page && page.sections.length > 0) {
        try { localStorage.setItem(PAGE_PREVIEW_KEY(storeId), JSON.stringify({ label: page.label, sections: page.sections, at: Date.now() })); withPage = true; } catch { /* storage blocked: falls back to Home */ }
      }
      window.open(`${window.location.origin}/theme-preview/${storeId}/${res.data.token}${withPage ? '?page=1' : ''}`, '_blank');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to open preview.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      title="Preview this page with your draft changes in a new tab"
      className="shrink-0 flex items-center gap-1.5 px-3.5 py-[9px] rounded-[10px] text-[12.5px] font-semibold border border-bone bg-white text-charcoal disabled:opacity-60 cursor-pointer"
    >
      {loading ? <Loader2 size={13} className="animate-spin" /> : <Eye size={13} />} Preview
    </button>
  );
}
