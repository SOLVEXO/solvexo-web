import { ServicePhotos } from '../../core/booking/ServicePhotos';
import { CalendarClock, Check } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { AddToCalendar, ManageBookingPanel } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { techTheme as t } from '../theme.config';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useBookingFlow } from '../../core/booking/useBookingFlow';
import { money } from '../../core/booking/bookingUi';
import { activeLocale } from '../../core/locale';
import { EmptyState, ErrorState, Notice, Page, PageTitle, PillButton, SkeletonBlock, StatusPill } from '../ui/techForm';
import { TechPanel } from '../ui/techPanels';
import { MONO, TechBookingForm, locLabel } from './techBookingForm';

const muted = { color: t.colors.inkMuted } as const;

/**
 * Tech "Book an appointment" page: a two-pane booking console. Left, a spec table of the services (pick one row);
 * right, a sticky panel that configures the slot step by step and ends in a summary table. Bookings sit below as a table.
 */
export function TechBookingsPage() {
  useStorefrontSeo({ title: ts('bk.seo', 'Book an appointment') });
  const flow = useBookingFlow();
  const { services, loadError, picked, choose, manageToken, message, booked, signedIn, mine, moving, setMoving, movePick, setMovePick, storeId, doMove, cancel } = flow;

  return (
    <Page wide>
      <PageTitle subtitle={ts('bk.intro', 'Choose a service, a day and a free time.')}>{ts('bk.title', 'Book an appointment')}</PageTitle>

      <div className="mb-6 flex flex-col gap-3" aria-live="polite">
        <RentalsSection flow={flow} />
        {manageToken && <TechPanel title={ts('bk.manage', 'Manage your booking')}><ManageBookingPanel token={manageToken} /></TechPanel>}
        {message && <Notice tone={message.ok ? 'success' : 'error'}>{message.text}</Notice>}
        {booked && (
          <TechPanel title={ts('bk.add_cal', 'Add it to your calendar')} tone="soft"><AddToCalendar event={booked.event} uid={booked.id} /></TechPanel>
        )}
      </div>

      {services === null && <SkeletonBlock h={64} rows={4} />}
      {loadError && <ErrorState message={loadError} onRetry={() => window.location.reload()} />}
      {services?.length === 0 && !loadError && <EmptyState icon={<CalendarClock size={24} />} title={ts('bk.none', 'There are no services to book right now.')} />}

      {services && services.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)]">
          <TechPanel title={ts('bk.services', 'Services')} flush>
            <div role="radiogroup" aria-label={ts('bk.services', 'Services')}>
              <div className="hidden grid-cols-[minmax(0,1fr)_90px_110px] gap-3 px-5 py-2 text-[11px] font-bold uppercase sm:grid" style={{ ...muted, letterSpacing: '.07em', borderBottom: `1px solid ${t.colors.border}` }}>
                <span>{ts('bk.col_service', 'Service')}</span><span>{ts('bk.col_duration', 'Duration')}</span><span className="text-end">{ts('bk.col_price', 'Price')}</span>
              </div>
              {services.map((s, i) => {
                const on = picked?._id === s._id;
                return (
                  <button key={s._id} type="button" role="radio" aria-checked={on} onClick={() => choose(s)}
                    className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-5 py-4 text-start sm:grid-cols-[minmax(0,1fr)_90px_110px]"
                    style={{ minHeight: 56, background: on ? `color-mix(in srgb, ${t.colors.accent} 8%, ${t.colors.bg})` : 'transparent', color: t.colors.ink, border: 0, borderBottom: i < services.length - 1 ? `1px solid ${t.colors.border}` : 0, borderInlineStart: `3px solid ${on ? t.colors.accent : 'transparent'}`, fontFamily: t.fonts.body }}>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-[15px] font-semibold">{on && <Check size={15} aria-hidden style={{ color: t.colors.accent }} />}<bdi>{s.name}</bdi></span>
                      <span className="mt-1 block text-[12px]" style={muted}>{s.locationTypes.map(locLabel).join(' · ')}</span>
                      {s.description && <span className="mt-1 line-clamp-2 block text-[13px]" style={muted}><bdi>{s.description}</bdi></span>}
                    </span>
                    <span className="hidden self-center text-[13px] sm:block" style={MONO}>{s.durationMinutes} {ts('bk.min', 'min')}</span>
                    <span className="self-center text-end text-[14px] font-semibold" style={MONO}>{money(s.price, s.currency)}<span className="block text-[11px] font-normal sm:hidden" style={muted}>{s.durationMinutes} {ts('bk.min', 'min')}</span></span>
                  </button>
                );
              })}
            </div>
          </TechPanel>

          <div className="lg:sticky lg:top-24">
            <TechPanel title={picked ? ts('bk.configure', 'Configure your slot') : ts('bk.your_slot', 'Your slot')}>
              {picked ? <><ServicePhotos images={picked.images} name={picked.name} radius={10} className="mb-4" /><TechBookingForm flow={flow} s={picked} /></>
                : <p className="m-0 py-8 text-center text-sm" style={muted}>{ts('bk.pick_first', 'Select a service from the table to see its free times.')}</p>}
            </TechPanel>
          </div>
        </div>
      )}

      {signedIn && mine.length > 0 && (
        <section className="mt-10" aria-label={ts('bk.mine', 'Your bookings')}>
          <TechPanel title={ts('bk.mine', 'Your bookings')} flush>
            <ul className="m-0 list-none p-0">
              {mine.map((b, i) => {
                const live = ['confirmed', 'pending_payment'].includes(b.status);
                return (
                  <li key={b._id} className="px-5 py-4" style={{ borderTop: i ? `1px solid ${t.colors.border}` : 0 }}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="m-0 text-[15px] font-semibold"><bdi>{b.service?.name ?? ts('bk.service_fallback', 'Service')}</bdi></p>
                        <p className="m-0 mt-1 text-[13px]" style={{ ...MONO, ...muted }}>{new Date(b.date).toLocaleDateString(activeLocale())} · {b.startTime}
                          {b.meetingLink && b.status === 'confirmed' && <> · <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow" style={{ color: t.colors.accent }}>{ts('bk.join', 'Join call')}</a></>}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={b.status === 'confirmed' ? 'good' : b.status.startsWith('cancel') ? 'bad' : 'neutral'}>{b.status.replace(/_/g, ' ')}</StatusPill>
                        {live && b.serviceId && !b.departureId && <PillButton variant="outline" onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>{ts('bk.change', 'Change time')}</PillButton>}
                        {live && <PillButton variant="ghost" onClick={() => void cancel(b._id)}>{ts('bk.cancel', 'Cancel')}</PillButton>}
                      </div>
                    </div>
                    {moving?._id === b._id && b.serviceId && (
                      <div className="mt-4 p-4" style={{ background: t.colors.bgAlt, border: `1px solid ${t.colors.border}`, borderRadius: t.cardRadiusPx }}>
                        <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                        <div className="mt-3"><PillButton disabled={!movePick} onClick={() => void doMove(b)}>{ts('bk.move', 'Move my appointment')}</PillButton></div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </TechPanel>
        </section>
      )}
    </Page>
  );
}
