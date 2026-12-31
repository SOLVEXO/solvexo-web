import { useState, useId, type CSSProperties } from 'react';
import { Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useAdminPathname } from '@/utils/platformHost';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import {
  LayoutDashboard, Gauge, Users, DollarSign, Settings, UserCog,
  PanelLeftClose, PanelLeftOpen, Image as ImageIcon, RefreshCw,
  BarChart3, Search, LogOut, Percent, Coins, Activity,
  TrendingUp, ChevronRight, ChevronDown, Palette, Smartphone, Mail,
  Tag, Target, Handshake, Wallet, BookOpen, FileText,
  MousePointerClick, ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useGetProfile } from '@/hooks/auth/useGetProfile';
import { useLogout } from '@/hooks/auth/useLogout';
import { ErrorBoundary } from '@/components/comman/ErrorBoundary';
import { useCommandPalette } from '@/hooks/useCommandPalette';
import { TokenStorage, type AppRole } from '@/api/services/auth';
import { CommandPalette } from '@/components/comman/ui/CommandPalette';
import { Modal, Button, CopyIconButton } from '@/components/comman/ui';
import { can, isTeamAdminSession } from '@/hooks/auth/useCan';
import { useNavMotion } from './useNavMotion';
import { NavCollapse } from './NavCollapse';

interface AdminNavItem {
  id:    string;
  Icon:  LucideIcon;
  label: string;
  path:  string;
}

export const ADMIN_NAV: AdminNavItem[] = [
  { id: 'overview',      Icon: LayoutDashboard, label: 'Overview',        path: '/admin'               },
  { id: 'analytics',     Icon: BarChart3,       label: 'Analytics',       path: '/admin/analytics'     },
  { id: 'saas-metrics',  Icon: Gauge,           label: 'SaaS Metrics',    path: '/admin/saas-metrics'  },
  { id: 'visitors',      Icon: MousePointerClick, label: 'Website Visitors', path: '/admin/visitors'     },
  { id: 'sales',         Icon: Target,          label: 'Sales Ops',       path: '/admin/sales'         },
  { id: 'earnings',      Icon: Handshake,       label: 'My earnings',     path: '/admin/earnings'      },
  { id: 'payroll',       Icon: Wallet,          label: 'People & Payroll', path: '/admin/payroll'     },
  // Moderation is a tab inside this page now (AdminClients.tsx), not its
  // own nav destination — see that file's own comment.
  { id: 'clients',       Icon: Users,           label: 'Clients Manage',  path: '/admin/clients'       },
  { id: 'seller-trust',  Icon: ShieldCheck,     label: 'Seller trust',    path: '/admin/seller-trust'  },
  { id: 'activity-log',  Icon: Activity,        label: 'Activity Log',    path: '/admin/activity-log'  },
  // Subscriptions (seller's own customer billing) and Platform Plans
  // (seller-to-Solvexo SaaS billing) merged into one "Billing" page
  // (AdminBilling.tsx, two outer tabs) — same "disconnect, don't delete"
  // convention as commission-rules/fx-settings/config below: both old routes
  // still exist and redirect (see router/index.tsx), just no longer their
  // own nav entries.
  { id: 'billing',       Icon: RefreshCw,       label: 'Billing',         path: '/admin/billing'       },
  // Invoices for services beyond the plan (custom-invoices module), to stores and outside clients.
  { id: 'invoices',      Icon: FileText,        label: 'Invoices',        path: '/admin/invoices'      },
  { id: 'theme-catalog', Icon: Palette,         label: 'Theme Catalog',   path: '/admin/theme-catalog' },
  // Seller white-label branded-app requests — see MobileApp.tsx (seller
  // side) and StoreAppRequestsModule (backend) for the full flow. Distinct
  // from Solvexo's own POS app, which needs no admin review at all.
  { id: 'kyb', Icon: ShieldCheck, label: 'POS verification', path: '/admin/kyb' },
  { id: 'store-app-requests', Icon: Smartphone, label: 'Store App Requests', path: '/admin/store-app-requests' },
  { id: 'app-platform', Icon: Smartphone, label: 'App Platform', path: '/admin/app-platform' },
  { id: 'finance',       Icon: DollarSign,      label: 'Finance',         path: '/admin/finance'       },
  { id: 'books',         Icon: BookOpen,        label: 'Company books',   path: '/admin/books'         },
  { id: 'commission-rules', Icon: Percent,      label: 'Commission Rules', path: '/admin/commission-rules' },
  { id: 'fx-settings',   Icon: Coins,           label: 'FX Settings',     path: '/admin/fx-settings'   },
  { id: 'seo',           Icon: Search,          label: 'SEO',             path: '/admin/seo'           },
  // Announcements/FAQs/Testimonials/Contact Messages consolidated into one
  // tabbed page — see ADMIN_MODULES' doc comment below for why.
  { id: 'content',       Icon: ImageIcon,       label: 'Site Content',    path: '/admin/content'       },
  { id: 'platform-coupons', Icon: Tag,           label: 'Platform Coupons', path: '/admin/platform-coupons' },
  { id: 'newsletter',    Icon: Mail,            label: 'Newsletter',      path: '/admin/newsletter'    },
  { id: 'config',        Icon: Settings,        label: 'Platform Config', path: '/admin/config'        },
  { id: 'settings',      Icon: UserCog,         label: 'My Settings',     path: '/admin/settings'      },
];
// Note: 'marketing' (platform sale campaigns/coupons/promotion-request
// review) was removed from ADMIN_NAV outright — see the doc comment on
// ADMIN_MODULES below for why.

interface AdminModule {
  id:    string;
  label: string;
  Icon:  LucideIcon;
  ids:   AdminNavItem['id'][];
  collapsible?: boolean;
}

// Sidebar presentation only — every route/page listed in ADMIN_NAV above
// still exists and works exactly as before; this only controls what's
// actually navigable from the sidebar/mobile-menu/command-palette. 'settings'
// is deliberately excluded from every module here — "My Settings" moves to
// the account menu in the sidebar footer instead of taking up a primary
// navigation slot (see AdminSidebar's footer below). Flat groups only — no
// collapsible/expand-on-click accordion (see AdminSidebar), matching
// StoreLayout/SellerLayout's plain grouped-list sidebar pattern.
//
// 'marketplace' (central-listing curation), 'marketing' (cross-store platform
// sale campaigns/coupons/promotion-request review), 'messages' (real private
// buyer-seller chat content — a genuine privacy overreach once there's no
// admin-curated marketplace to justify it), 'leads' (the pending-store
// approval queue — dormant for any seller onboarded through the current
// self-serve flow, only a legacy fallback for a pre-self-serve-activation
// store), and 'banners' (verified: every real placement —
// marketplaceHero/categoryHero/educationHero — only ever renders on the now-
// disconnected Marketplace/EducationMarketplace pages; the remaining
// placement, homepageHero, is defined but wired to no page at all) — none of
// these fit a pure Shopify-style "host many independent, self-serve stores"
// platform, per an explicit product-scope decision (Solvexo stores now work
// like independent Shopify stores, not a curated central marketplace).
// Unlike the rest of this file's usual "disconnect, don't delete" convention,
// these 5 are fully removed: no ADMIN_NAV entry, no router route, no lazy
// import (see router/index.tsx's own comment on this). Their page files
// (`AdminMarketplace.tsx`, `AdminMessaging.tsx`, `AdminLeads.tsx`,
// `AdminBanners.tsx`, `AdminMarketing.tsx`) are left on disk, fully
// unreferenced, only because this session can't delete files directly —
// safe to delete outright. Removing 'marketing' also leaves the seller-
// facing Marketing.tsx's own "Promotion Requests" tab with no admin-side
// reviewer (it requested paid placement on these same now-gone marketplace-
// wide surfaces) — flagged to the user, not silently touched here.
// (`StoreBanner` — the seller's own per-store storefront hero, managed from
// that store's own Marketing tab — is a completely separate schema/system,
// unaffected by any of this.)
//
// 'categories' is different — actually DELETED, not disconnected (per
// explicit instruction, not this project's usual precedent): `AdminCategories.tsx`,
// its route, and its ADMIN_NAV entry are gone outright. Categories are now
// store-owned — every seller builds their own tree from their own store's
// Categories page, entirely at their own discretion — so there is no
// remaining admin curation task here at all, unlike the items above (which
// still have real, if presently-unwanted, functionality). The underlying
// legacy/global `Category` collection, its backend admin-only root-category
// creation path, and every consumer that still legitimately needs it
// (grandfathered legacy stores' `Store.categoryId`, the disconnected
// Marketplace/EducationMarketplace pages, SEO/sitemap) are all untouched —
// only the admin-facing management PAGE was removed.
// 'commission-rules'/'fx-settings'/'config'/'activity-log' are no longer
// their own module entries — all 4 are now tabs inside the consolidated
// Settings hub (AdminSettingsHub.tsx, mirrors the seller-side
// SettingsHub.tsx) reached via the single 'settings' item below. Their
// ADMIN_NAV entries/routes/pages stay fully intact and reachable by direct
// URL, same "disconnect, don't delete" convention as everywhere else in this
// file — only removed from module membership. Growth/Finance are collapsible
// (closed by default, see DEFAULT_COLLAPSED_GROUPS below) to keep the
// sidebar compact, matching the same accordion treatment StoreLayout's NAV
// already uses.
//
// 'commerce' (the old Subscriptions + Platform Plans collapsible group) is
// gone too — those two pages merged into one page (AdminBilling.tsx, two
// inner tabs), so there's now just one destination ('billing' below), same
// bare-link treatment as Clients Manage/Content just below it.
export const ADMIN_MODULES: AdminModule[] = [
  { id: 'overview',  label: 'Overview',             Icon: LayoutDashboard, ids: ['overview'] },
  { id: 'analytics', label: 'Analytics',             Icon: BarChart3,       ids: ['analytics'] },
  { id: 'saas-metrics', label: 'SaaS Metrics',       Icon: Gauge,           ids: ['saas-metrics'] },
  { id: 'visitors',  label: 'Website Visitors',      Icon: MousePointerClick, ids: ['visitors'] },
  // Leads, pipeline, follow-ups and email templates (SalesOpsModule). Reps
  // (sales.access) see only their own leads; managers see the whole team.
  { id: 'sales',     label: 'Sales Ops',             Icon: Target,          ids: ['sales', 'earnings'] },
  // Solvexo's own team: pay profiles, commission and incentive plans, claims and leave. Open to every admin
  // (their own pay); managers and finance (payroll.manage) see more inside the page.
  { id: 'payroll',   label: 'People & Payroll',      Icon: Wallet,         ids: ['payroll'] },
  { id: 'finance',   label: 'Finance',               Icon: DollarSign,     ids: ['finance'] },
  // Solvexo's own double-entry books (company-book module): finance.view reads, books.manage changes.
  { id: 'books',     label: 'Company books',         Icon: BookOpen,       ids: ['books'] },
  { id: 'billing',   label: 'Billing',               Icon: RefreshCw,      ids: ['billing'] },
  { id: 'invoices',  label: 'Invoices',              Icon: FileText,       ids: ['invoices'] },
  // Just one destination now (Moderation moved inside it as a tab — see
  // AdminClients.tsx), so this is a bare top-level link, same as
  // Content/Analytics below, not a group needing its own heading.
  { id: 'clients',   label: 'Clients Manage',        Icon: Users,          ids: ['clients'] },
  // Business verification: audit, review queue, payout holds, enforcement.
  { id: 'seller-trust', label: 'Seller trust',       Icon: ShieldCheck,    ids: ['seller-trust'] },
  { id: 'kyb',       label: 'POS verification',      Icon: ShieldCheck,    ids: ['kyb'] },
  // Standalone, not under Billing — this is a mobile-app-build request
  // queue (seller white-label branded apps), unrelated to buyer-subscribes-
  // to-seller-plan monitoring or Solvexo's own SaaS plan catalog, which is
  // what Billing actually is.
  { id: 'growth',    label: 'Growth',                Icon: TrendingUp,     ids: ['seo', 'newsletter', 'platform-coupons'], collapsible: true },
  // Manual bank-transfer verification moved to each seller's own Store
  // Workspace (money lands directly in the seller's own bank account now,
  // never Solvexo's — see ManualPaymentsService) — just one destination
  // here again, same treatment as Clients Manage above.
  { id: 'content',   label: 'Content',               Icon: ImageIcon,      ids: ['content'] },

  { id: 'store-app-requests', label: 'Store App Requests', Icon: Smartphone, ids: ['store-app-requests'] },
  { id: 'app-platform', label: 'App Platform', Icon: Smartphone, ids: ['app-platform'] },
  { id: 'settings',  label: 'Settings',              Icon: UserCog,        ids: ['settings'] },
];

// Which collapsible modules (Growth/Finance) start closed — same accordion
// convention as StoreLayout's NAV: every collapsible group starts collapsed,
// a group containing the current route force-expands itself regardless (see
// `groupHasActiveItem` in AdminSidebar), and the choice is remembered
// per-browser via localStorage.
const DEFAULT_COLLAPSED_ADMIN_GROUPS = ['Growth', 'Finance'];
const ADMIN_SIDEBAR_COLLAPSED_GROUPS_KEY = 'solvexo:admin-sidebar:collapsed-groups';

function loadCollapsedAdminGroups(): Set<string> {
  try {
    const raw = localStorage.getItem(ADMIN_SIDEBAR_COLLAPSED_GROUPS_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch { /* per-viewer convenience only — falls back to the default below */ }
  return new Set(DEFAULT_COLLAPSED_ADMIN_GROUPS);
}

function saveCollapsedAdminGroups(groups: Set<string>) {
  try { localStorage.setItem(ADMIN_SIDEBAR_COLLAPSED_GROUPS_KEY, JSON.stringify([...groups])); } catch { /* per-viewer convenience only */ }
}

// The subset of ADMIN_NAV actually reachable from the sidebar/mobile-menu/
// command-palette — everything ADMIN_MODULES references. Kept as its own
// derived list (rather than filtering ADMIN_NAV directly) so ADMIN_NAV stays
// the complete route registry the app can still use for `isNavItemActive`
// checks against a deep-linked legacy page.
const VISIBLE_NAV_IDS = new Set(ADMIN_MODULES.flatMap(m => m.ids));
const VISIBLE_ADMIN_NAV = ADMIN_NAV.filter(item => VISIBLE_NAV_IDS.has(item.id));

// Platform-team admins only see the pages their role allows (the owner / Super Admin sees all). The backend
// enforces the same permissions; this only hides what would answer 403. 'settings' (own account) is always open.
const NAV_PERMISSION: Record<string, string | string[]> = {
  sales: ['sales.access', 'sales.manage'],
  // Partners (resellers / agents) and reps see their own commissions; the owner sees it too (it explains how to set it up).
  earnings: ['partner.portal', 'sales.access', 'sales.manage'],
  overview: 'analytics.view', analytics: 'analytics.view', 'saas-metrics': 'analytics.view', visitors: 'analytics.view', clients: 'clients.view', 'seller-trust': 'clients.view', kyb: ['kyb.review', 'kyb.settings'], 'activity-log': 'activity.view',
  billing: 'billing.manage', 'theme-catalog': 'themes.manage', 'store-app-requests': 'apps.manage', finance: 'finance.view', books: ['finance.view', 'books.manage'], invoices: ['billing.manage', 'finance.view'],
  'commission-rules': 'commission.manage', 'fx-settings': 'commission.manage', seo: 'seo.manage',
  content: 'content.manage', newsletter: 'content.manage', 'platform-coupons': 'marketing.manage', config: 'config.manage', 'app-platform': 'config.manage',
};
const navAllowed = (id: string) => !NAV_PERMISSION[id] || can(NAV_PERMISSION[id]);
const findNav = (id: string) => { const n = ADMIN_NAV.find(x => x.id === id); return n && navAllowed(n.id) ? n : undefined; };
/** First page a restricted admin may open (landing + redirect target). */
export const firstAllowedAdminPath = () => ADMIN_NAV.find(n => navAllowed(n.id))?.path ?? '/admin/settings';
/** The nav item whose path owns this URL (longest match), if any. */
const navForPath = (pathname: string) => [...ADMIN_NAV].sort((a, b) => b.path.length - a.path.length).find(n => n.path === '/admin' ? pathname === '/admin' : pathname.startsWith(n.path));

function isNavItemActive(item: AdminNavItem, pathname: string) {
  return item.path === '/admin' ? pathname === '/admin' : pathname.startsWith(item.path);
}

// ── Shared grouped nav menu — the mobile "account hub" content for the admin
// panel, mirroring StoreLayout's StoreNavMenu/StoreSettings pattern: every
// module except 'overview' (its own bottom-nav tab) lives here, reached via
// the bottom nav's "Settings" tab rather than the dashboard — one source of
// truth for the full page list instead of a hamburger-triggered copy of the
// desktop sidebar. `excludeItemIds` lets a caller drop whatever it already
// covers itself (AdminSettings drops 'settings', the page it already is).
export function AdminNavMenu({ excludeItemIds = [] }: { excludeItemIds?: string[] }) {
  const navigate = useNavigate();
  const pathname = useAdminPathname();
  const hiddenItems = new Set(excludeItemIds);

  return (
    <div className="flex flex-col gap-4">
      {ADMIN_MODULES.filter(m => m.id !== 'overview')
        .map(module => ({ ...module, items: module.ids.map(id => findNav(id)).filter((n): n is AdminNavItem => !!n && !hiddenItems.has(n.id)) }))
        .filter(module => module.items.length > 0)
        .map(module => (
        <div key={module.id} className="bg-white border border-bone rounded-2xl overflow-hidden">
          <div className="px-5 pt-4 pb-2">
            <p className="text-[10.5px] font-bold text-slate uppercase tracking-[0.06em]">{module.label}</p>
          </div>
          <div className="divide-y divide-[#f3f2ec]">
            {module.items.map(item => {
              const active = isNavItemActive(item, pathname);
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.path)}
                  className="w-full flex items-center gap-3 px-5 py-[13px] bg-transparent border-0 cursor-pointer text-left hover:bg-cream transition-colors"
                >
                  <div className={clsx('w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0', active ? 'bg-brand-orange' : 'bg-brand-pale-orange')}>
                    <item.Icon size={15} className={active ? 'text-white' : 'text-brand-orange'} />
                  </div>
                  <span className={clsx('flex-1 text-[13px] font-medium', active ? 'text-brand-deep-orange' : 'text-charcoal')}>{item.label}</span>
                  <ChevronRight size={15} className="text-slate shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Mobile bottom tab bar — real navigation for the most frequent
// destinations, same icon-only pattern as SellerBottomNav/StoreBottomNav.
// The last tab ("Settings") is where every other module lives (via
// AdminSettings' own mobile menu) — the dashboard stays a pure glance page,
// it doesn't double as a menu of everything.
const ADMIN_TABS: { id: string; Icon: LucideIcon; label: string; path: string }[] = [
  { id: 'overview',   Icon: LayoutDashboard, label: 'Overview',    path: '/admin'            },
  { id: 'clients',    Icon: Users,           label: 'Clients',     path: '/admin/clients'    },
  { id: 'finance',    Icon: DollarSign,      label: 'Finance',     path: '/admin/finance'    },
  { id: 'settings',   Icon: Settings,        label: 'Settings',    path: '/admin/settings'   },
];

function AdminBottomNav() {
  const navigate = useNavigate();
  const pathname = useAdminPathname();
  const isActive = (path: string) => (path === '/admin' ? pathname === '/admin' : pathname.startsWith(path));

  // Same bar as the store workspace: a rounded-top bar with a round notch cut out of its top
  // edge (CSS mask) at the active tab, the orange bubble sitting in the notch; both slide
  // to the next tab (--notch-x is a registered property, see index.css).
  const activeIndex = ADMIN_TABS.findIndex(tab => isActive(tab.path));
  const activeTab = activeIndex >= 0 ? ADMIN_TABS[activeIndex] : null;
  const activeX = activeTab ? `calc(12px + ${(activeIndex + 0.5) / ADMIN_TABS.length} * (100% - 24px))` : null;
  const notchMask = 'radial-gradient(circle 27px at var(--notch-x) 6px, transparent 26.5px, #000 27.5px)';
  const notchStyle = (activeX ? { '--notch-x': activeX, WebkitMaskImage: notchMask, maskImage: notchMask, transition: '--notch-x 320ms cubic-bezier(0.4, 0, 0.2, 1)' } : undefined) as CSSProperties | undefined;

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-[env(safe-area-inset-bottom)] pointer-events-none">
      <div className="relative pointer-events-auto [filter:drop-shadow(0_-1px_2px_rgba(20,15,10,0.06))_drop-shadow(0_6px_16px_rgba(20,15,10,0.14))]">
        <div className="relative h-[62px] flex items-stretch px-3 bg-white rounded-t-[26px] rounded-b-[1px]" style={notchStyle}>
          {ADMIN_TABS.map(tab => {
            const active = isActive(tab.path);
            return (
              <button
                key={tab.id}
                onClick={() => navigate(tab.path)}
                aria-current={active ? 'page' : undefined}
                aria-label={tab.label}
                className="relative flex-1 min-w-0 flex flex-col items-center justify-center gap-[5px] cursor-pointer bg-transparent border-none rounded-[20px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-orange"
              >
                {/* the active tab's icon lives in the bubble above, this only holds the slot open */}
                {active
                  ? <span aria-hidden="true" className="size-[21px]" />
                  : <tab.Icon size={21} strokeWidth={1.7} className="text-slate transition-colors duration-150" />}
                <span className={clsx('text-[10px] leading-none truncate max-w-full transition-colors duration-150', active ? 'font-bold text-charcoal' : 'font-medium text-slate')}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {activeTab && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[-17px] size-[46px] -translate-x-1/2 transition-[left] duration-[320ms] ease-[cubic-bezier(0.4,0,0.2,1)] rounded-full bg-gradient-to-br from-[color-mix(in_srgb,var(--color-brand-orange),white_22%)] to-[color-mix(in_srgb,var(--color-brand-deep-orange),white_22%)] flex items-center justify-center shadow-[0_3px_8px_rgba(193,83,48,0.12)]"
            style={{ left: activeX ?? undefined }}
          >
            <activeTab.Icon size={20} strokeWidth={2} className="text-white" />
          </span>
        )}
      </div>
    </nav>
  );
}

interface AdminSidebarProps { open: boolean; onToggle: () => void; }

// Desktop only now — mobile navigation is AdminBottomNav below, a real
// bottom tab bar plus a "Settings" tab that hosts every other module's
// AdminNavMenu, instead of a hamburger-triggered copy of this same dark rail.
function AdminSidebar({ open, onToggle }: AdminSidebarProps) {
  const navigate     = useNavigate();
  const pathname = useAdminPathname();
  const { profile, loading: profileLoading } = useGetProfile();
  const { open: paletteOpen, setOpen: setPaletteOpen } = useCommandPalette();
  const logout = useLogout();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Single travelling-pill scope since there's only one list level.
  const navPillId = useId();
  const { navProps, glowRef: navGlowRef, scrolled: navScrolled, revealGroup } = useNavMotion();
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(loadCollapsedAdminGroups);
  const toggleGroup = (label: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label); else next.add(label);
      saveCollapsedAdminGroups(next);
      return next;
    });
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout('/admin/login');
  };

  const isActive = (path: string) =>
    path === '/admin' ? pathname === '/admin' : pathname.startsWith(path);

  const goTo = (path: string) => navigate(path);

  const paletteItems = VISIBLE_ADMIN_NAV.filter(item => navAllowed(item.id)).map(item => ({
    id:       item.id,
    label:    item.label,
    icon:     item.Icon,
    onSelect: () => navigate(item.path),
  }));

  const toggleBtn = (
    <button
      onClick={onToggle}
      title={open ? 'Collapse sidebar' : 'Expand sidebar'}
      className="size-8 rounded-md flex items-center justify-center shrink-0 text-pos-muted hover:text-white hover:bg-dark-active transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40"
    >
      {open ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
    </button>
  );

  const paletteHint = (
    <button
      type="button"
      onClick={() => setPaletteOpen(true)}
      title="Search (Ctrl+K)"
      className={clsx(
        'flex items-center gap-1 rounded-md border border-dark-active text-pos-muted hover:text-white hover:bg-dark-active transition-colors duration-150 cursor-pointer shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40',
        open ? 'px-[7px] py-[3px] text-[10px] font-semibold' : 'size-8 justify-center text-[9px] font-semibold',
      )}
    >
      {open ? '⌘K' : 'K'}
    </button>
  );

  return (
    <>
      <aside className={clsx(
        'hidden lg:flex bg-admin-bg flex-col shrink-0',
        'transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        'h-screen',
        open ? 'w-[220px]' : 'w-[60px]',
      )}>

        {/* Header: logo + toggle (mirrors StoreLayout/SellerLayout header) */}
        {open ? (
          <div className="sb-appear px-5 pt-5 pb-4 shrink-0 flex items-center gap-[9px]">
            <div className="flex items-center flex-1 min-w-0">
              <img src="/brand/solvexo-logo-light.png" alt="Solvexo" className="h-[32px] w-auto max-w-full object-contain object-left" />
            </div>
            {paletteHint}
            {toggleBtn}
          </div>
        ) : (
          <div className="sb-appear pt-5 pb-4 flex flex-col items-center gap-[6px] shrink-0">
            <img src="/brand/solvexo-icon.png" alt="Solvexo" className="size-[30px] shrink-0" />
            {paletteHint}
            {toggleBtn}
          </div>
        )}

        {/* Nav — Overview/Content/Analytics/Activity Log/Settings render as
            bare single-item links (no heading, matching StoreLayout's rule
            that a 1-item group skips its own label); Commerce/People/Growth/
            Finance are collapsible accordion groups, closed by default. */}
        <nav
          {...navProps}
          data-lenis-prevent
          className={clsx(
            'sb-scroll relative flex-1 overflow-y-auto overscroll-contain py-1 border-t transition-colors duration-300',
            navScrolled ? 'border-dark-active' : 'border-transparent',
            open ? 'px-3' : 'px-[10px] pt-1',
          )}
        >
          <span
            ref={navGlowRef}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 rounded-md bg-white/[0.06] opacity-0 transition-[transform,opacity,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
          {ADMIN_MODULES.map(module => {
            const children = module.ids
              .map(id => findNav(id))
              .filter((n): n is AdminNavItem => !!n);
            if (!children.length) return null;

            const groupHasActiveItem = children.some(item => isActive(item.path));
            const isCollapsed = !!module.collapsible && open && collapsedGroups.has(module.label) && !groupHasActiveItem;
            const ModuleIcon = module.Icon;

            return (
              <div
                key={module.id}
                className={clsx(
                  'mb-1',
                  module.label === 'Settings' && open && 'mt-2 pt-2 border-t border-dark-active',
                )}
              >
                {open
                  ? (module.collapsible ? (
                      <button
                        type="button"
                        onClick={e => { if (isCollapsed) revealGroup(e.currentTarget); toggleGroup(module.label); }}
                        aria-expanded={!isCollapsed}
                        data-nav-row
                        className="group/row relative w-full flex items-center gap-[10px] py-[9px] px-[10px] rounded-md mb-0.5 cursor-pointer border-0 bg-transparent active:scale-[0.98] transition-transform"
                      >
                        <ModuleIcon size={15} className="shrink-0 text-white/70 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/row:translate-x-0.5 group-hover/row:scale-110" />
                        <span className="sb-label text-[12.5px] flex-1 font-normal text-white/85 text-left">{module.label}</span>
                        <ChevronDown
                          size={14}
                          className={clsx('text-white/60 transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] shrink-0', !isCollapsed && 'rotate-180')}
                        />
                      </button>
                    ) : (
                      children.length > 1 && (
                        <p className="text-[10px] font-semibold text-white/50 px-2 py-1 uppercase tracking-[0.08em] mb-0.5">{module.label}</p>
                      )
                    ))
                  : <div className="h-px bg-dark-active mx-1 mb-2" />
                }
                <div className={clsx(open && module.collapsible && 'ml-[11px] pl-[10px] border-l border-dark-active')}>
                <NavCollapse open={!isCollapsed}>
                  {children.map((item, itemIndex) => {
                  const active = isActive(item.path);
                  return (
                    <motion.button
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1], delay: Math.min(itemIndex, 8) * 0.015 }}
                      data-nav-row
                      type="button"
                      onClick={() => goTo(item.path)}
                      title={!open ? item.label : undefined}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      className={clsx(
                        'group/row relative w-full flex items-center gap-[10px] py-[9px] px-[10px] rounded-md mb-0.5 border-none text-left bg-transparent',
                        'cursor-pointer outline-none',
                        'focus-visible:ring-2 focus-visible:ring-brand-orange/40',
                        'active:scale-[0.98] active:duration-micro active:ease-spring',
                        !open && 'lg:justify-center lg:px-0',
                      )}
                    >
                      {active && (
                        <motion.div
                          layoutId={`admin-nav-pill-${navPillId}`}
                          className="absolute inset-0 rounded-md bg-dark-active"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <item.Icon
                        size={15}
                        className={clsx('relative shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/row:translate-x-0.5 group-hover/row:scale-110', active ? 'text-brand-orange' : 'text-white/70')}
                      />
                      {open && (
                        <>
                          <span className={clsx('sb-label relative text-[12.5px] flex-1 truncate', active ? 'font-semibold text-white' : 'font-normal text-white/85')}>
                            {item.label}
                          </span>
                          {active && <div className="relative w-[3px] h-3 rounded-[2px] bg-brand-orange shrink-0" />}
                        </>
                      )}
                    </motion.button>
                  );
                  })}
                </NavCollapse>
                </div>
              </div>
            );
          })}
        </nav>

        {/* User footer — mirrors StoreLayout/SellerLayout's bottom profile
            card exactly (plain row, no dropdown): the row itself is a
            direct link to My Settings, plus a separate Logout button. */}
        <div className="sb-appear px-3 py-3 border-t border-dark-active shrink-0">
          <div className={clsx('flex items-center gap-1', !open && 'flex-col gap-2')}>
            <button
              type="button"
              onClick={() => goTo('/admin/settings')}
              title="My Settings"
              aria-label="My Settings"
              className={clsx(
                'flex items-center gap-2 rounded-md py-1.5 px-1 border-none text-left flex-1 min-w-0',
                'cursor-pointer transition-colors duration-150 outline-none',
                'hover:bg-dark-active focus-visible:ring-2 focus-visible:ring-brand-orange/40',
                !open && 'flex-col justify-center',
              )}
            >
              <div className="size-7 rounded-full shrink-0 bg-brand-orange flex items-center justify-center overflow-hidden text-[10px] font-bold text-white">
                {profileLoading
                  ? <div className="animate-pulse w-full h-full bg-charcoal" />
                  : profile?.profileImage
                    ? <img loading="lazy" decoding="async" src={profile.profileImage} alt={profile.name} className="w-full h-full object-cover" />
                    : (profile?.name?.slice(0, 2).toUpperCase() ?? 'AD')}
              </div>
              {open && (
                <div className="flex-1 min-w-0">
                  {profileLoading ? (
                    <>
                      <div className="animate-pulse w-20 h-[11px] rounded-[3px] bg-charcoal mb-1" />
                      <div className="animate-pulse w-[110px] h-[9px] rounded-[3px] bg-charcoal" />
                    </>
                  ) : (
                    <>
                      <p className="text-[12px] font-semibold text-white leading-[1.3] truncate">{profile?.name ?? 'Admin'}</p>
                      <p className="text-[10px] text-pos-muted leading-[1.3] truncate">{profile?.email ?? '—'}</p>
                    </>
                  )}
                </div>
              )}
            </button>
            {open && profile?.email && (
              <CopyIconButton value={profile.email} title="Copy email" size={13} className="text-pos-muted hover:text-white" />
            )}
            <button
              onClick={() => setShowLogoutConfirm(true)}
              title="Logout"
              aria-label="Logout"
              className="size-8 rounded-md flex items-center justify-center shrink-0 text-pos-muted hover:text-white hover:bg-dark-active transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <CommandPalette items={paletteItems} open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {showLogoutConfirm && (
        <Modal title="Log out?" onClose={() => setShowLogoutConfirm(false)} footer={
          <>
            <Button variant="ghost" onClick={() => setShowLogoutConfirm(false)} disabled={loggingOut}>Cancel</Button>
            <Button variant="primary" onClick={handleLogout} loading={loggingOut}>Logout</Button>
          </>
        }>
          <p className="text-[13px] text-slate">You'll need to sign in again to access the admin panel.</p>
        </Modal>
      )}
    </>
  );
}

export function AdminLayout() {
  const currentPath = useAdminPathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggle = () => setSidebarOpen(o => !o);

  const user = TokenStorage.getUser<{ role?: AppRole }>();
  if (!TokenStorage.isLoggedIn() || user?.role !== 'admin') {
    return <Navigate to={`/admin/login?redirect=${encodeURIComponent(currentPath)}`} replace />;
  }

  const blocked = isTeamAdminSession() ? navForPath(currentPath) : undefined;
  if (blocked && !navAllowed(blocked.id)) {
    const to = firstAllowedAdminPath();
    if (to !== currentPath) return <Navigate to={to} replace />;
  }

  return (
    // `relative` on each clipping/scrolling box: see StoreLayout (absolute children must not stretch the document).
    <div className={clsx('relative flex bg-cream overflow-hidden', 'h-screen')}>
      <AdminSidebar open={sidebarOpen} onToggle={toggle} />
      <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden">
        <div data-lenis-prevent className="relative flex-1 overflow-y-auto pb-[84px] lg:pb-0">
          <ErrorBoundary inline resetKey={currentPath}><Outlet /></ErrorBoundary>
        </div>
      </div>
      <AdminBottomNav />
    </div>
  );
}
