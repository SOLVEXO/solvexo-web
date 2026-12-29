import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, Bell, BookOpen, CalendarClock, CreditCard, Gift, GraduationCap, Heart, LogOut, MapPin, Menu, MessageSquare, RotateCcw, Settings, ShoppingBag, Star, Ticket, Wallet, X } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { useLogout } from '@/hooks/auth/useLogout';
import { useLogoutAll } from '@/hooks/auth/useLogoutAll';
import { useRequireRealAccount } from '@/hooks/auth/useRequireRealAccount';
import { useStorefront } from '@/features/storefront/StorefrontContext';
import type { BadgeTone, OrderBadgeInfo } from '../../orderUi';
import { freshcartTheme as t } from '../theme.config';
import { PillButton } from './freshcartForm';

interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean }

/** The account menu in the design's groups (the design's own five items first, then the rest), each group closed by a hairline. */
function buildGroups(digital: boolean, bookings = false): NavItem[][] {
  const ico = (C: typeof ShoppingBag) => <C size={18} aria-hidden />;
  return [
    [
      { to: '/orders', label: ts('fc.acct.yourOrders', 'Your Orders'), icon: ico(ShoppingBag) },
      ...(bookings ? [{ to: '/book', label: ts('bk.your_bookings', 'My bookings'), icon: ico(CalendarClock) }] : []),
      { to: '/account', label: ts('fc.acct.settings', 'Settings'), icon: ico(Settings), end: true },
      { to: '/addresses', label: ts('fc.acct.address', 'Address'), icon: ico(MapPin) },
      { to: '/notifications', label: ts('fc.acct.notification', 'Notification'), icon: ico(Bell) },
    ],
    [
      { to: '/wishlist', label: ts('nav.wishlist', 'My wish list'), icon: ico(Heart) },
      { to: '/returns', label: ts('account.returns', 'Returns'), icon: ico(RotateCcw) },
      { to: '/reviews', label: ts('account.reviews', 'My product reviews'), icon: ico(Star) },
      { to: '/messages', label: ts('account.messages', 'Messages'), icon: ico(MessageSquare) },
      { to: '/gift-cards', label: ts('pg.gift_cards', 'Gift cards'), icon: ico(Gift) },
      { to: '/store-credit', label: ts('checkout.storeCredit', 'Store credit'), icon: ico(Wallet) },
      ...(digital ? [
        { to: '/library', label: ts('dg.nav_library', 'My library'), icon: ico(BookOpen) },
        { to: '/learn', label: ts('dg.nav_courses', 'Courses'), icon: ico(GraduationCap) },
        { to: '/memberships', label: ts('dg.nav_memberships', 'Memberships'), icon: ico(Ticket) },
        { to: '/licenses', label: ts('dg.nav_licenses', 'Licenses'), icon: ico(CreditCard) },
      ] : []),
    ],
  ];
}

/** The design's sidebar pill: dark filled pill on the active item, soft grey on hover. */
const PILL_BASE = 'mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-base font-medium no-underline transition-colors';
const PILL_OFF = ' text-gray-700 hover:bg-gray-100';
const PILL_ON = ' bg-[#21313C] text-white';

/** Shell for every signed-in account page: the design's 12-column grid — a dark-pill menu on the left, the page in the right column. */
export function FreshcartAccountLayout({ title, crumb, subtitle, actions, children }: { title: string; crumb?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { store } = useStorefront();
  const logout = useLogout();
  const everywhere = useLogoutAll();
  const groups = buildGroups(!!store.sellsDigital, !!store.sellsBookings);
  const [open, setOpen] = useState(false);
  const heading = crumb ?? title;
  return (
    <div style={{ background: '#fff', color: '#21313C', fontFamily: t.fonts.body }}>
      <main>
        <section>
          <div className="mx-auto w-full" style={{ maxWidth: t.layout.maxWidth, paddingInline: t.layout.containerPadX }}>
            <div className="grid grid-cols-12">
              {/* mobile: heading + menu button */}
              <div className="col-span-12 flex items-center justify-between py-4 md:hidden">
                <h3 className="m-0 text-base font-semibold">{heading}</h3>
                <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="fc-acct-menu"
                  className="lb-btn lb-btn-sm inline-flex items-center gap-x-2 border-gray-300 bg-transparent text-gray-600">
                  {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
                  {open ? ts('pg.close', 'Close') : ts('pg.menu', 'Menu')}
                </button>
              </div>
              {/* sidebar */}
              <div id="fc-acct-menu" className={`${open ? 'block' : 'hidden'} col-span-12 border-r md:col-span-4 md:block lg:col-span-2`}>
                <div className="pt-10 md:pr-10">
                  <ul className="m-0 flex list-none flex-col p-0">
                    {groups.map((g, gi) => (
                      <li key={gi} className="list-none">
                        {gi > 0 && <hr className="mt-5 pt-3" />}
                        <ul className="m-0 flex list-none flex-col p-0">
                          {g.map(i => (
                            <li key={i.to} className="nav-item">
                              <NavLink to={i.to} end={i.end} onClick={() => setOpen(false)}
                                className={({ isActive }) => `${PILL_BASE}${isActive ? PILL_ON : PILL_OFF}`}>
                                {i.icon}{i.label}
                              </NavLink>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                    <li className="nav-item"><hr className="mt-5 pt-3" /></li>
                    <li className="nav-item">
                      <button type="button" onClick={() => void logout('/')} className={`${PILL_BASE} w-full cursor-pointer border-0 bg-transparent text-start${PILL_OFF}`}>
                        <LogOut size={18} aria-hidden />{ts('account.logout', 'Log out')}
                      </button>
                      <button type="button" disabled={everywhere.busy} onClick={() => void everywhere.press('/')} className={`${PILL_BASE} w-full cursor-pointer border-0 bg-transparent text-start${PILL_OFF}`}>
                        {everywhere.armed ? ts('account.logoutAllConfirm', 'Press again to log out everywhere') : ts('account.logoutAll', 'Log out of all devices')}
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
              {/* page */}
              <div className="col-span-12 md:col-span-8">
                <div className="py-6 md:p-6 lg:p-10">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="m-0 text-lg font-semibold">{title}</h2>
                    {actions}
                  </div>
                  {subtitle && <p className="mb-6 mt-0 text-base text-gray-500">{subtitle}</p>}
                  {children}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/** A sub-section with the design's hairline heading ("Account details", "Password"). */
export function FreshcartSection({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border-b border-gray-300 pb-3">
        <h5 className="m-0 text-base font-semibold">{title}</h5>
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

/** The design's status badge: soft 100 background, 800 text, hairline 200 border. */
const TONE_CLASS: Record<BadgeTone, string> = {
  success: 'bg-green-100 text-green-800 border-green-200',
  warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  info: 'bg-blue-100 text-blue-800 border-blue-200',
  danger: 'bg-red-100 text-red-800 border-red-200',
  neutral: 'bg-gray-100 text-gray-800 border-gray-200',
};
export function FreshcartStatusChip({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`inline-block rounded border p-1 text-sm font-semibold leading-none align-baseline ${TONE_CLASS[tone]}`}>{children}</span>;
}
export function FreshcartOrderChip({ badge }: { badge: OrderBadgeInfo }) {
  return <FreshcartStatusChip tone={badge.tone}>{badge.label}</FreshcartStatusChip>;
}

export function FreshcartBackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium no-underline" style={{ color: t.colors.accent }}><ArrowLeft size={15} className="lb-flip-rtl" aria-hidden />{children}</Link>;
}

/** Previous / Next pager with a live "Page x of y" label. Renders nothing for a single page. */
export function FreshcartPager({ page, totalPages, onChange, busy }: { page: number; totalPages: number; onChange: (p: number) => void; busy?: boolean }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={ts('pg.pagination', 'Pagination')} className="mt-6 flex items-center justify-between gap-3">
      <PillButton variant="outline" disabled={page <= 1 || busy} onClick={() => onChange(page - 1)}>{ts('orders.previous', 'Previous')}</PillButton>
      <span aria-live="polite" className="text-sm" style={{ color: t.colors.inkMuted }}>{ts('pg.page_page_of_total', 'Page {{page}} of {{total}}', { page, total: totalPages })}</span>
      <PillButton variant="outline" disabled={page >= totalPages || busy} onClick={() => onChange(page + 1)}>{ts('orders.next', 'Next')}</PillButton>
    </nav>
  );
}

/** Same call shape the customer pages use: `*accent*` markers in the title are only an accent in other themes, Freshcart prints plain text. */
export function AccountLayout({ title, subtitle, actions, children }: { title: string; accent?: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const plain = title.replace(/\*/g, '');
  return <FreshcartAccountLayout title={plain} crumb={plain} subtitle={subtitle} actions={actions}>{children}</FreshcartAccountLayout>;
}