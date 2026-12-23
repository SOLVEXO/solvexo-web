import { ServicePhotos } from '../../core/booking/ServicePhotos';
import { CalendarClock, Check } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { AddToCalendar, ManageBookingPanel } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { svcTheme as t } from '../theme.config';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useBookingFlow } from '../../core/booking/useBookingFlow';
import { money } from '../../core/booking/bookingUi';
import { activeLocale } from '../../core/locale';
import { EmptyState, ErrorState, Notice, Page, PageTitle, PillButton, SkeletonBlock, StatusPill } from '../ui/svcForm';
import { SvcPanel } from '../ui/svcPanels';
import { MONO, SvcBookingForm, locLabel } from './svcBookingForm';

const muted = { color: t.colors.inkMuted } as const;

/**
 * Svc "Book an appointment" page: a two-pane booking console. Left, a spec table of the services (pick one row);
 * right, a sticky panel that configures the slot step by step and ends in a summary table. Bookings sit below as a table.
 */
export function SvcBookingsPage() {
  useStorefrontSeo({ title: ts('bk.seo', 'Book an appointment') });
  const flow = useBookingFlow();
  const { services, loadError, picked, choose, manageToken, message, booked, signedIn, mine, moving, setMoving, movePick, setMovePick, storeId, doMove, cancel } = flow;

  return (
    <Page wide>
      <PageTitle subtitle={ts('bk.intro', 'Choose a service, a day and a free time.')}>{ts('bk.title', 'Book an appointment')}</PageTitle>

      <div className="mb-6 flex flex-col gap-3" aria-live="polite">
        <RentalsSection flow={flow} />
        {manageToken && <SvcPanel title={ts('bk.manage', 'Manage your booking')}><ManageBookingPanel token={manageToken} /></SvcPanel>}
        {message && <Notice tone={message.ok ? 'success' : 'error'}>{message.text}</Notice>}
        {booked && (
          <SvcPanel title={ts('bk.add_cal', 'Add it to your calendar')} tone="soft"><AddToCalendar event={booked.event} uid={booked.id} /></SvcPanel>
        )}
      </div>

      {services === null && <SkeletonBlock h={64} rows={4} />}
      {loadError && <ErrorState message={loadError} onRetry={() => window.location.reload()} />}
      {services?.length === 0 && !loadError && <EmptyState icon={<CalendarClock size={24} />} title={ts('bk.none', 'There are no services to book right now.')} />}

      {services && services.length > 0 && (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)]">
          <section aria-label={ts('bk.services', 'Services')}>
            <h2 className="sv-panel-title mb-4" style={{ fontFamily: t.fonts.display }}><span aria-hidden className="sv-panel-dot" />{ts('bk.services', 'Services')}</h2>
            <div role="radiogroup" aria-label={ts('bk.services', 'Services')} className="grid gap-3 sm:grid-cols-2">
              {services.map(s => {
                const on = picked?._id === s._id;
                return (
                  <button key={s._id} type="button" role="radio" aria-checked={on} onClick={() => choose(s)} className="sv-svc-card" data-on={on}>
                    <span className="flex items-start justify-between gap-3">
                      <span className="sv-svc-disc" aria-hidden>{on ? <Check size={18} /> : <CalendarClock size={18} />}</span>
                      <span className="sv-price-pill" style={MONO}>{money(s.price, s.currency)}</span>
                    </span>
                    <span className="mt-3 block text-[17px] font-bold leading-snug" style={{ fontFamily: t.fonts.display }}><bdi>{s.name}</bdi></span>
                    {s.description && <span className="mt-1 line-clamp-2 block text-sm" style={muted}><bdi>{s.description}</bdi></span>}
                    <span className="mt-3 flex flex-wrap gap-2 text-xs" style={muted}>
                      <span className="sv-mini-chip">{s.durationMinutes} {ts('bk.min', 'min')}</span>
                      {s.locationTypes.map(l => <span key={l} className="sv-mini-chip">{locLabel(l)}</span>)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="lg:sticky lg:top-24">
            <SvcPanel title={picked ? ts('bk.configure', 'Configure your slot') : ts('bk.your_slot', 'Your slot')}>
              {picked ? <><ServicePhotos images={picked.images} name={picked.name} radius={16} className="mb-5" />{picked.description &&<p className="m-0 mb-5 whitespace-pre-line text-sm leading-relaxed" style={muted}><bdi>{picked.description}</bdi></p>}<SvcBookingForm flow={flow} s={picked} /></>
                : <p className="m-0 py-8 text-center text-sm" style={muted}>{ts('bk.pick_first', 'Select a service from the table to see its free times.')}</p>}
            </SvcPanel>
          </div>
        </div>
      )}

      {signedIn && mine.length > 0 && (
        <section className="mt-10" aria-label={ts('bk.mine', 'Your bookings')}>
          <SvcPanel title={ts('bk.mine', 'Your bookings')} flush>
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
          </SvcPanel>
        </section>
      )}
    </Page>
  );
}
