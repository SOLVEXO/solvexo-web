import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useLogout } from '@/hooks/auth/useLogout';
import { useLogoutAll } from '@/hooks/auth/useLogoutAll';
import { useRequireRealAccount } from '@/hooks/auth/useRequireRealAccount';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { BadgeTone, OrderBadgeInfo } from '../../orderUi';
import { svcTheme as t } from '../theme.config';
import { PillButton } from './svcForm';
import { SvcBox } from './svcUi';

interface NavItem { to: string; label: string; end?: boolean }

/** The account menu in the design's groups (dashboard / shopping / reviews / digital / money & messages), each group closed by a hairline. */
function buildGroups(digital: boolean, bookings = false): NavItem[][] {
  return [
    [
      { to: '/account', label: ts('tx.account.dashboard', 'Account dashboard'), end: true },
      { to: '/addresses', label: ts('account.addresses', 'Address book') },
      { to: '/orders', label: ts('account.orders', 'My orders') },
      ...(bookings ? [{ to: '/book', label: ts('bk.your_bookings', 'My bookings') }] : []),
      { to: '/returns', label: ts('account.returns', 'Returns') },
    ],
    [
      { to: '/wishlist', label: ts('nav.wishlist', 'My wish list') },
      { to: '/reviews', label: ts('account.reviews', 'My product reviews') },
    ],
    ...(digital ? [[
      { to: '/library', label: ts('dg.nav_library', 'My library') },
      { to: '/learn', label: ts('dg.nav_courses', 'Courses') },
      { to: '/memberships', label: ts('dg.nav_memberships', 'Memberships') },
      { to: '/licenses', label: ts('dg.nav_licenses', 'Licenses') },
    ]] : []),
    [
      { to: '/gift-cards', label: ts('pg.gift_cards', 'Gift cards') },
      { to: '/store-credit', label: ts('checkout.storeCredit', 'Store credit') },
      { to: '/messages', label: ts('account.messages', 'Messages') },
      { to: '/notifications', label: ts('account.notifications', 'Notifications') },
    ],
  ];
}

/** Shell for every signed-in account page: a soft panel menu with a blue bar on the active item (a scrolling tab strip on phones). */
export function SvcAccountLayout({ title, crumb, subtitle, actions, children }: { title: string; crumb?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { store } = useStorefront();
  const logout = useLogout();
  const everywhere = useLogoutAll();
  const groups = buildGroups(!!store.sellsDigital, !!store.sellsBookings);
  const flat = groups.flat();
  const linkBase = 'sv-acc-link block whitespace-nowrap px-4 py-2.5 text-sm no-underline';
  return (
    <SvcBox>
      <p className="sv-chip mb-4 w-fit"><span aria-hidden className="sv-chip-dot" /><bdi>{crumb ?? title}</bdi></p>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="sv-page-title m-0" style={{ fontFamily: t.fonts.display }}>{title}</h1>
          {subtitle && <p className="m-0 mt-2 max-w-[620px] text-sm" style={{ color: t.colors.inkMuted }}>{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr] lg:gap-10">
        <nav aria-label={ts('nav.account', 'Account')} className="lg:sticky lg:top-24">
          <ul className="sv-hide-scroll m-0 flex list-none gap-1 overflow-x-auto p-0 lg:hidden">
            {flat.map(i => (
              <li key={i.to} className="shrink-0"><NavLink to={i.to} end={i.end} className={`${linkBase}`} style={({ isActive }) => ({ borderRadius: 9999, background: isActive ? t.colors.ink : t.colors.bgAlt, color: isActive ? '#fff' : t.colors.ink })}>{i.label}</NavLink></li>
            ))}
          </ul>
          <div className="sv-acc-nav hidden p-3 lg:block">
            {groups.map((g, gi) => (
              <ul key={gi} className="m-0 list-none p-0" style={gi > 0 ? { borderTop: `1px solid ${t.colors.border}`, marginTop: 8, paddingTop: 8 } : undefined}>
                {g.map(i => (
                  <li key={i.to}>
                    <NavLink to={i.to} end={i.end} className={linkBase} style={({ isActive }) => ({ color: isActive ? '#fff' : t.colors.ink, background: isActive ? t.colors.ink : undefined, fontWeight: isActive ? 700 : 500, borderRadius: 9999 })}>{i.label}</NavLink>
                  </li>
                ))}
              </ul>
            ))}
            <div className="mt-3 pt-3" style={{ borderTop: `1px solid ${t.colors.border}` }}>
              <button type="button" onClick={() => void logout('/')} className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-4 py-2.5 text-start text-sm" style={{ color: t.colors.inkMuted }}><LogOut size={15} aria-hidden />{ts('account.logout', 'Log out')}</button>
              <button type="button" onClick={() => void everywhere.press('/')} disabled={everywhere.busy} className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-4 py-2.5 text-start text-sm" style={{ color: t.colors.inkMuted }}>{everywhere.armed ? ts('account.logoutAllConfirm', 'Press again to log out everywhere') : ts('account.logoutAll', 'Log out of all devices')}</button>
            </div>
          </div>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </SvcBox>
  );
}

/** A section with an underlined heading, like "Account information" in the design. */
export function SvcSection({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-9">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="sv-panel-title m-0" style={{ fontFamily: t.fonts.display }}><span aria-hidden className="sv-panel-dot" />{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Account pages need a real (non-guest) account; a guest is sent to /login and sees a message meanwhile. */
export function RequireAccount({ children }: { children: ReactNode }) {
  const guest = useRequireRealAccount();
  return guest ? <p role="status" className="m-0 p-10 text-center text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.redirecting_to_sign_in', 'Redirecting to sign in')}</p> : <>{children}</>;
}

/** Square status chip; the colour follows the tone, read each render so the seller's colours apply. */
export function SvcStatusChip({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const c = { success: t.colors.success, warning: t.colors.warning, info: t.colors.accent, danger: t.colors.danger, neutral: t.colors.inkMuted }[tone];
  return <span className="inline-block px-3 py-1 text-xs font-bold" style={{ background: `color-mix(in srgb, ${c} 14%, transparent)`, color: c, borderRadius: 9999 }}>{children}</span>;
}
export function SvcOrderChip({ badge }: { badge: OrderBadgeInfo }) {
  return <SvcStatusChip tone={badge.tone}>{badge.label}</SvcStatusChip>;
}

export function SvcBackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium no-underline" style={{ color: t.colors.ink }}><ArrowLeft size={15} className="sv-flip-rtl" aria-hidden />{children}</Link>;
}

/** Previous / Next pager with a live "Page x of y" label. Renders nothing for a single page. */
export function SvcPager({ page, totalPages, onChange, busy }: { page: number; totalPages: number; onChange: (p: number) => void; busy?: boolean }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={ts('pg.pagination', 'Pagination')} className="mt-6 flex items-center justify-between gap-3">
      <PillButton variant="outline" disabled={page <= 1 || busy} onClick={() => onChange(page - 1)}>{ts('orders.previous', 'Previous')}</PillButton>
      <span aria-live="polite" className="text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.page_page_of_total', 'Page {{page}} of {{total}}', { page, total: totalPages })}</span>
      <PillButton variant="outline" disabled={page >= totalPages || busy} onClick={() => onChange(page + 1)}>{ts('orders.next', 'Next')}</PillButton>
    </nav>
  );
}

/** Same call shape the customer pages use: `*accent*` markers in the title are only an accent in other themes, Svc prints plain text. */
export function AccountLayout({ title, subtitle, actions, children }: { title: string; accent?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const plain = title.replace(/\*/g, '');
  return <SvcAccountLayout title={plain} crumb={plain} subtitle={subtitle} actions={actions}>{children}</SvcAccountLayout>;
}
