import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useLogout } from '@/hooks/auth/useLogout';
import { useLogoutAll } from '@/hooks/auth/useLogoutAll';
import { useRequireRealAccount } from '@/hooks/auth/useRequireRealAccount';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { BadgeTone, OrderBadgeInfo } from '../../orderUi';
import { gravityTheme as t } from '../theme.config';
import { PillButton } from './gravityForm';
import { GravityBox } from './gravityUiPort';
import { useGravityPageTitle } from './gravityPageTitle';
import '../gravity-content.css';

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

/** Shell for every signed-in account page: the page banner (title from the layout), a sharp tab strip, then the content. */
export function GravityAccountLayout({ title, subtitle, actions, children }: { title: string; crumb?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { store } = useStorefront();
  const logout = useLogout();
  const everywhere = useLogoutAll();
  const groups = buildGroups(!!store.sellsDigital, !!store.sellsBookings);
  const flat = groups.flat();
  useGravityPageTitle(title);
  return (
    <div className="gxl-wrap">
      <GravityBox>
        <h1 className="sr-only">{title}</h1>
        {(subtitle || actions) && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            {subtitle ? <p className="m-0 max-w-[620px] text-sm" style={{ color: t.colors.inkMuted }}>{subtitle}</p> : <span />}
            {actions}
          </div>
        )}
        <nav aria-label={ts('nav.account', 'Account')} className="mb-8">
          <ul className="lb-hide-scroll m-0 flex list-none gap-2 overflow-x-auto p-0">
            {flat.map(i => (
              <li key={i.to} className="shrink-0">
                <NavLink to={i.to} end={i.end} className="gxl-chip block whitespace-nowrap no-underline" style={({ isActive }) => (isActive ? { background: '#252525', color: '#fff' } : undefined)}>{i.label}</NavLink>
              </li>
            ))}
            <li className="ms-auto shrink-0">
              <button type="button" onClick={() => void logout('/')} className="gxl-chip flex cursor-pointer items-center gap-2 border-0"><LogOut size={14} aria-hidden />{ts('account.logout', 'Log out')}</button>
              <button type="button" onClick={() => void everywhere.press('/')} disabled={everywhere.busy} className="gxl-chip flex cursor-pointer items-center gap-2 border-0">{everywhere.armed ? ts('account.logoutAllConfirm', 'Press again to log out everywhere') : ts('account.logoutAll', 'Log out of all devices')}</button>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">{children}</div>
      </GravityBox>
    </div>
  );
}

/** A section with an underlined heading, like "Account information" in the design. */
export function GravitySection({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-9">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 pb-3" style={{ borderBottom: '1px solid #E6E6E6' }}>
        <h2 className="m-0 text-[22px] font-normal" style={{ fontFamily: t.fonts.display, color: '#252525' }}>{title}</h2>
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
export function GravityStatusChip({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  const c = { success: t.colors.success, warning: t.colors.warning, info: t.colors.accent, danger: t.colors.danger, neutral: t.colors.inkMuted }[tone];
  return <span className="inline-block px-2.5 py-0.5 text-xs font-semibold" style={{ background: `color-mix(in srgb, ${c} 14%, transparent)`, color: c, borderRadius: t.badgeRadiusPx }}>{children}</span>;
}
export function GravityOrderChip({ badge }: { badge: OrderBadgeInfo }) {
  return <GravityStatusChip tone={badge.tone}>{badge.label}</GravityStatusChip>;
}

export function GravityBackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium no-underline" style={{ color: t.colors.accent }}><ArrowLeft size={15} className="lb-flip-rtl" aria-hidden />{children}</Link>;
}

/** Previous / Next pager with a live "Page x of y" label. Renders nothing for a single page. */
export function GravityPager({ page, totalPages, onChange, busy }: { page: number; totalPages: number; onChange: (p: number) => void; busy?: boolean }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={ts('pg.pagination', 'Pagination')} className="mt-6 flex items-center justify-between gap-3">
      <PillButton variant="outline" disabled={page <= 1 || busy} onClick={() => onChange(page - 1)}>{ts('orders.previous', 'Previous')}</PillButton>
      <span aria-live="polite" className="text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.page_page_of_total', 'Page {{page}} of {{total}}', { page, total: totalPages })}</span>
      <PillButton variant="outline" disabled={page >= totalPages || busy} onClick={() => onChange(page + 1)}>{ts('orders.next', 'Next')}</PillButton>
    </nav>
  );
}

/** Same call shape the customer pages use: `*accent*` markers in the title are only an accent in other themes, Tech prints plain text. */
export function AccountLayout({ title, subtitle, actions, children }: { title: string; accent?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const plain = title.replace(/\*/g, '');
  return <GravityAccountLayout title={plain} crumb={plain} subtitle={subtitle} actions={actions}>{children}</GravityAccountLayout>;
}
