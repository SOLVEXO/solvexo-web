import { inStoreZone } from '@/utils/storeTimeZone';
import { useState, useRef, useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNotification } from '@/contexts/NotificationContext';
import { TokenStorage } from '@/api/services/auth';
import {
  Bell, Check, X, ChevronLeft
} from 'lucide-react';
import { clsx } from 'clsx';
import { getNotificationIcon } from './notificationIcon';
import { AnimatedBellIcon } from './AnimatedBellIcon';
import { useDropdownPosition } from '@/hooks/useDropdownPosition';
import { notificationTarget } from '@/utils/notificationTarget';

function formatRelativeTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;

    return date.toLocaleDateString('en-US', inStoreZone(date, { month: 'short', day: 'numeric' }));
  } catch {
    return '';
  }
}

/** Phone: drag a row left to dismiss it, like a native list. Desktop/mouse is untouched. */
function SwipeDismiss({ enabled, onDismiss, children }: { enabled: boolean; onDismiss: () => void; children: ReactNode }) {
  const [dx, setDx] = useState(0);
  const [gone, setGone] = useState(false);
  const start = useRef<{ x: number; y: number; axis: 'h' | 'v' | null } | null>(null);
  if (!enabled) return <>{children}</>;
  return (
    <div className="relative overflow-hidden" style={gone ? { maxHeight: 0, opacity: 0, transition: 'max-height 200ms ease-out, opacity 200ms' } : undefined}>
      <div aria-hidden className="absolute inset-0 flex items-center justify-end pr-5 bg-error text-white text-[13px] font-semibold">Remove</div>
      <div
        className="relative bg-white"
        style={{ transform: `translateX(${dx}px)`, transition: start.current ? 'none' : 'transform 200ms var(--ease-out)' }}
        onTouchStart={e => { const t = e.touches[0]; start.current = { x: t.clientX, y: t.clientY, axis: null }; }}
        onTouchMove={e => {
          const s = start.current; if (!s) return;
          const t = e.touches[0]; const mx = t.clientX - s.x; const my = t.clientY - s.y;
          if (!s.axis && (Math.abs(mx) > 10 || Math.abs(my) > 10)) s.axis = Math.abs(mx) > Math.abs(my) ? 'h' : 'v';
          if (s.axis === 'h') setDx(Math.min(0, mx));
        }}
        onTouchEnd={() => {
          const swiped = start.current?.axis === 'h' && dx < -90;
          start.current = null;
          if (swiped) { setDx(-480); setGone(true); window.setTimeout(onDismiss, 200); } else setDx(0);
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function NotificationBell() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    toast,
    clearToast,
    fetchNotifications,
  } = useNotification();

  const [isOpen, setIsOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pos = useDropdownPosition(containerRef, isOpen && !sheet, 'right', 10, 370);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (containerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  // Load initial notifications on mount
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Auto-dismiss toast after 5 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        clearToast();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [toast, clearToast]);

  const handleBellClick = () => {
    const opening = !isOpen;
    // Below `sm` a 330px floating panel reads as desktop chrome — a phone app
    // pushes a full screen and pops back, so the same list gets that shape.
    if (opening) setSheet(window.matchMedia('(max-width: 639px)').matches);
    setIsOpen(opening);
    if (opening) fetchNotifications();
  };

  const handleViewAll = () => {
    setIsOpen(false);
    // Inside a store's own dashboard, stay there — Notifications is its own
    // real Settings tab (SettingsHub.tsx), not buried inside the seller's
    // personal Account/profile page.
    const storeMatch = pathname.match(/^\/store\/([^/]+)/);
    if (storeMatch) {
      navigate(`/store/${storeMatch[1]}/settings?tab=notifications`);
      return;
    }
    const user = TokenStorage.getUser<{ role?: 'user' | 'seller' | 'admin' }>();
    const role = user?.role;
    if (role === 'seller') {
      navigate('/seller/settings?tab=notifications');
    } else if (role === 'admin') {
      navigate('/admin/settings?tab=notifications');
    } else {
      // `role === 'user'` (a buyer) on the apex domain — `/account/notifications`
      // no longer exists (see `ProfileAvatar.tsx`'s own `SHOW_BUYER_FEATURES`
      // comment: the whole apex-domain Account/Marketplace/Cart/Checkout flow
      // was removed outright, since a real buyer always shops a store's own
      // themed subdomain now — the branch above already handles that case).
      // Nothing meaningful to land a bare apex-domain buyer on any more.
      navigate('/');
    }
  };

  const storeFromPath = pathname.match(/^\/store\/([^/]+)/)?.[1] ?? null;
  const openNotification = (notif: (typeof notifications)[number]) => {
    if (!notif.isRead) markAsRead(notif._id);
    const to = notificationTarget(notif, storeFromPath);
    if (to) { setIsOpen(false); navigate(to); }
  };

  const matching = unreadOnly ? notifications.filter(n => !n.isRead) : notifications;
  const listed = sheet ? matching : matching.slice(0, 5);

  return (
    <div ref={containerRef} className="relative z-[900]">
      {/* Dynamic Bell Icon Button */}
      <button
        onClick={handleBellClick}
        aria-label="Notifications"
        className={clsx(
          'group relative w-11 h-11 rounded-full border flex items-center justify-center cursor-pointer shrink-0 transition-all duration-200 hover:border-brand-orange active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40 focus-visible:ring-offset-1',
          isOpen ? 'bg-brand-pale-orange border-brand-orange' : 'bg-brand-pale-orange/30 border-brand-pale-orange'
        )}
      >
        <AnimatedBellIcon size={19} className="text-brand-orange" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key={unreadCount}
              initial={{ scale: 0.4 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 14 }}
              className="absolute -top-[3px] -right-[3px] min-w-[18px] h-[18px] bg-[#c0392b] text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1 border-2 border-white leading-none"
            >
              <span aria-hidden className="badge-pulse absolute -inset-0.5 rounded-full border-2 border-[#c0392b]" />
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Bell Dropdown Popup */}
      {typeof document !== 'undefined' && createPortal(
        <MotionConfig reducedMotion="user">
        <AnimatePresence>
        {isOpen && (
        <motion.div
          key="notifications"
          ref={panelRef}
          style={{ ...(sheet ? { top: 0, left: 0, right: 0, bottom: 0 } : pos), transformOrigin: '100% 0%' }}
          initial={false}
          exit={sheet ? { x: '100%', transition: { duration: 0.22 } } : { opacity: 0, scale: 0.92, y: -10, filter: 'blur(8px)', transition: { duration: 0.18 } }}
          className={clsx(
            'fixed z-[9999] bg-white overflow-hidden flex flex-col',
            sheet ? 'drawer-enter-right' : 'pop-spring',
            sheet
              ? ''
              : 'border border-[#D8D5C9] rounded-2xl w-[370px] max-w-[calc(100vw-2rem)]',
          )}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-bone flex items-center justify-between gap-2">
            {sheet && (
              <button
                onClick={() => setIsOpen(false)}
                aria-label="Back"
                className="size-8 pointer-coarse:size-11 -ml-2 rounded-md flex items-center justify-center border-0 bg-transparent text-charcoal cursor-pointer hover:bg-cream transition-colors shrink-0"
              >
                <ChevronLeft size={19} />
              </button>
            )}
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-[15px] pointer-coarse:text-[16px] font-bold text-carbon">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-[2px] rounded-full text-[9.5px] font-bold bg-brand-pale-orange text-brand-deep-orange leading-none">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] pointer-coarse:text-[12.5px] font-semibold text-brand-orange hover:text-brand-deep-orange border-none bg-transparent cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Check size={12} /> Mark all read
              </button>
            )}
          </div>

          {/* All / Unread */}
          <div className="px-3.5 py-2 border-b border-fog">
            <div className="relative flex rounded-[10px] border border-bone bg-cream p-[3px]">
              <span
                aria-hidden
                className={clsx(
                  'absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-lg bg-carbon transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                  unreadOnly && 'translate-x-full',
                )}
              />
              {([['All', false], ['Unread', true]] as const).map(([label, value]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={unreadOnly === value}
                  onClick={() => setUnreadOnly(value)}
                  className={clsx(
                    'relative flex-1 h-7 border-none bg-transparent text-[12px] font-semibold cursor-pointer transition-colors duration-300',
                    unreadOnly === value ? 'text-cream' : 'text-slate',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* List content */}
          <div className={clsx('overflow-y-auto overflow-x-hidden overscroll-contain divide-y divide-fog', sheet ? 'flex-1' : 'max-h-[360px]')}>
            <AnimatePresence initial={false}>
              {listed.map((notif, index) => (
                <motion.div
                  key={notif._id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                <div className="pop-row" style={{ animationDelay: `${0.05 + Math.min(index, 6) * 0.05}s` }}>
                <SwipeDismiss enabled={sheet} onDismiss={() => deleteNotification(notif._id)}>
                <div
                  onClick={() => openNotification(notif)}
                  className="group relative flex gap-3 px-3.5 py-3 cursor-pointer transition-colors duration-150 hover:bg-cream/50"
                >
                  {/* Unread reads as an edge bar on the row, not a loose dot
                      floating in the corner of the card. */}
                  <span
                    aria-hidden
                    className={clsx('absolute inset-y-0 left-0 w-[3px] bg-brand-orange transition-transform duration-300', notif.isRead && 'scale-y-0')}
                  />

                  {/* The icon already carries its own type colour, so the
                      tinted chip behind it was only adding a second shape. */}
                  <span
                    aria-hidden
                    className={clsx(
                      'shrink-0 size-[34px] rounded-[10px] flex items-center justify-center transition-colors duration-300',
                      notif.isRead ? 'bg-fog' : 'bg-brand-pale-orange',
                    )}
                  >
                    {getNotificationIcon(notif.type, 16)}
                  </span>

                  {/* Body text */}
                  <div className="flex-1 min-w-0 pr-6 pointer-coarse:pr-11">
                    <p className={clsx(
                      'text-[12.5px] leading-snug pointer-coarse:text-[15px]',
                      notif.isRead ? 'font-semibold text-charcoal' : 'font-bold text-carbon',
                    )}>
                      {notif.title}
                    </p>
                    <p className="text-[11.5px] text-slate mt-1 leading-normal break-words line-clamp-2 pointer-coarse:text-[13.5px]">
                      {notif.body}
                    </p>
                    <p className="text-[10.5px] text-slate/80 mt-1.5 pointer-coarse:text-[12px]">{formatRelativeTime(notif.createdAt)}</p>
                  </div>

                  {/* One action instead of two — opening the row already marks
                      it read, so a separate "mark read" button was redundant,
                      and a bare trash glyph read as a bigger threat than
                      removing one line from a list. */}
                  <button
                    title="Dismiss"
                    aria-label="Dismiss notification"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(notif._id);
                    }}
                    className="absolute right-2 top-2 size-6 rounded-md flex items-center justify-center cursor-pointer border-0 bg-transparent text-slate opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:size-11 pointer-coarse:opacity-100 hover:bg-cream hover:text-carbon outline-none transition-[opacity,background-color,color] duration-150"
                  >
                    <X size={13} />
                  </button>
                </div>
                </SwipeDismiss>
                </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {listed.length === 0 && (
              <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="py-9 px-4 text-center">
                <Bell size={22} className="text-slate/35 mx-auto mb-2" />
                <p className="text-[12.5px] font-semibold text-charcoal">All caught up</p>
                <p className="text-[11px] text-slate mt-0.5">{unreadOnly ? 'No unread notifications.' : 'No new notifications.'}</p>
              </motion.div>
            )}
          </div>

          {/* Footer */}
          <button
            onClick={handleViewAll}
            className={clsx(
              'w-full py-2.5 border-t border-bone bg-cream/40 text-center text-[12px] font-semibold text-brand-orange hover:text-brand-deep-orange hover:bg-cream cursor-pointer',
              sheet && 'pb-[calc(10px+env(safe-area-inset-bottom))]',
            )}
          >
            View all notification settings
          </button>
        </motion.div>
        )}
        </AnimatePresence>
        </MotionConfig>,
        document.body,
      )}

      {/* Slide-in real-time push toast overlay */}
      {toast && (
        <div
          onClick={() => { const to = notificationTarget(toast, storeFromPath); if (to) { clearToast(); navigate(to); } }}
          className={clsx('fixed bottom-6 right-6 z-[9999] bg-carbon text-white rounded-xl border border-charcoal p-3.5 flex gap-3.5 max-w-[340px] animate-slide-in duration-300', notificationTarget(toast, storeFromPath) && 'cursor-pointer')}>
          <div className="size-9 rounded-lg bg-dark-active flex items-center justify-center shrink-0 border border-charcoal">
            {getNotificationIcon(toast.type)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12.5px] font-bold leading-tight">{toast.title}</p>
            <p className="text-[11.5px] text-slate mt-1 leading-normal">{toast.body}</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); clearToast(); }}
            className="text-slate hover:text-white bg-transparent border-0 cursor-pointer p-0 shrink-0 self-start mt-0.5"
            aria-label="Dismiss toast"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
