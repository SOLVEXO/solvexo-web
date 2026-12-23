import { ServicePhotos } from '../../core/booking/ServicePhotos';
import { slotText } from '@/api/services/bookings';
import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { CalendarDays } from 'lucide-react';
import { AddToCalendar, ManageBookingPanel } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { useBookingFlow } from '../../core/booking/useBookingFlow';
import { DepartureList } from '../../core/booking/DepartureList';
import { LOCATION_LABEL, money, todayIso } from '../../core/booking/bookingUi';
import { activeLocale } from '../../core/locale';
import { fashionTheme as t } from '../theme.config';
import { Card, EmptyState, ErrorState, Notice, Page, PageTitle, PillButton, SelectInput, SkeletonBlock, TextInput } from '../ui/primitives';
import { DetailsFields, Lab, MyBookings, PackagesStrip, StepHeading } from './FashionBookingParts';

const muted = { color: t.colors.inkMuted } as const;

/** `/book` - Maison's editorial booking page: three numbered steps on the left, a sticky summary card on the right. */
export function FashionBookingsPage() {
  useStorefrontSeo({ title: ts('bk.seo_title', 'Book an appointment') });
  const flow = useBookingFlow();
  const { services, loadError, picked, choose, date, setDate, slots, setSlots, slotError, startTime, setStartTime, providers, providerId, setProviderId, waitMsg, joinWaitlist, message, booked, manageToken, signedIn, guest, busy, usePkg, locationType, totalFor, book } = flow;
  const canPay = signedIn && !guest;
  const needsLogin = !canPay && (!picked || flow.mustSignIn(picked));
  const slot = slots?.find((sl) => sl.startTime === startTime);
  const amount = picked ? money(totalFor(picked), picked.currency) : '';
  const payLine = !picked ? '' : usePkg ? ts('bk.pay_pkg', 'This uses one session from your package. Nothing more to pay.')
    : picked.paymentMode === 'pay_later' ? ts('bk.pay_later', 'You pay {{amount}} at the appointment.', { amount })
    : (picked.depositPercent ?? 0) > 0 ? ts('bk.pay_deposit', 'You pay {{amount}} ({{pct}}% deposit now, the rest at the appointment).', { amount, pct: picked.depositPercent })
    : ts('bk.pay_card', 'You pay {{amount}} by card now.', { amount });

  return (
    <Page wide>
      <PageTitle subtitle={ts('bk.subtitle', 'Choose a service, a day and a free time. It takes a minute.')}>{ts('bk.title', 'Book an appointment')}</PageTitle>

      <div aria-live="polite" className="mb-6 flex flex-col gap-3">
        <RentalsSection flow={flow} />
        {manageToken && <ManageBookingPanel token={manageToken} />}
        {message && <Notice tone={message.ok ? 'success' : 'error'}>{message.text}</Notice>}
        {booked && (
          <Card tone="soft"><div className="flex flex-col gap-3 text-sm"><span className="font-medium">{ts('bk.add_calendar', 'Add it to your calendar')}</span><AddToCalendar event={booked.event} uid={booked.id} /></div></Card>
        )}
      </div>

      {loadError && <ErrorState message={loadError} onRetry={() => window.location.reload()} />}
      {services === null && <SkeletonBlock h={96} rows={3} />}
      {services?.length === 0 && !loadError && <EmptyState icon={<CalendarDays size={24} aria-hidden />} title={ts('bk.none_title', 'Nothing to book yet')} text={ts('bk.none_text', 'There are no services to book right now. Please check back soon.')} />}

      {services && services.length > 0 && (
        <form onSubmit={book} className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <div className="min-w-0">
            <StepHeading n={1} title={ts('bk.step_service', 'Choose a service')} />
            <ul className="m-0 flex list-none flex-col p-0" role="radiogroup" aria-label={ts('bk.step_service', 'Choose a service')}>
              {services.map((s) => {
                const on = picked?._id === s._id;
                return (
                  <li key={s._id} style={{ borderBottom: `1px solid ${t.colors.border}` }}>
                    <button type="button" role="radio" aria-checked={on} onClick={() => choose(s)} className="flex min-h-[44px] w-full items-center gap-4 bg-transparent py-5 text-start" style={{ color: t.colors.ink, cursor: 'pointer', border: 'none', fontFamily: t.fonts.body }}>
                      {s.images?.[0] && <img src={s.images[0]} alt="" loading="lazy" className="size-16 shrink-0 object-cover" style={{ borderRadius: 14 }} />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[clamp(20px,2.2vw,26px)] leading-tight tracking-[-0.01em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight }}><bdi>{s.name}</bdi></span>
                        <span className="mt-1 block text-sm" style={muted}>{s.durationMinutes} {ts('bk.min', 'min')} · {s.locationTypes.map((l) => LOCATION_LABEL[l]).join(', ')}</span>
                        {s.description && <span className="mt-2 block max-w-[60ch] text-sm leading-relaxed" style={muted}><bdi>{s.description}</bdi></span>}
                      </span>
                      <span className="shrink-0 text-end">
                        <span className="block text-lg">{money(s.price, s.currency)}</span>
                        <span className="mt-1 inline-flex h-7 items-center rounded-full px-3 text-xs font-medium" style={{ background: on ? t.colors.accent : 'transparent', color: on ? t.colors.accentInk : t.colors.ink, border: `1px solid ${on ? t.colors.accent : t.colors.border}` }}>{on ? ts('bk.selected', 'Selected') : ts('bk.choose', 'Choose')}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {picked && (
              <>
                <ServicePhotos images={picked.images} name={picked.name} radius={16} className="mt-10" />
                <div className="mt-12"><StepHeading n={2} title={ts('bk.step_time', 'Pick a day and time')} /></div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {providers.length > 0 && (
                    <Lab label={ts('bk.with', 'With')}>{(id) => (
                      <SelectInput id={id} value={providerId} onChange={(e) => { setProviderId(e.target.value); setStartTime(''); setSlots(null); }}>
                        <option value="">{ts('bk.anyone', 'Anyone who is free')}</option>
                        {providers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                      </SelectInput>
                    )}</Lab>
                  )}
                  {picked.bookingMode === 'departures' && <DepartureList flow={flow} optionStyle={(on) => ({ borderRadius: t.buttonRadiusPx, border: `1px solid ${on ? t.colors.accent : t.colors.border}`, background: on ? t.colors.accent : 'transparent', color: on ? t.colors.accentInk : t.colors.ink, fontFamily: t.fonts.body })} />}
                  {picked.bookingMode !== 'departures' && (
                  <Lab label={ts('bk.day', 'Day')}>{(id) => <TextInput id={id} type="date" min={todayIso()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(''); setSlots(null); }} />}</Lab>
                  )}
                </div>
                {picked.bookingMode !== 'departures' && (
                <div className="mt-6">
                  <p className="m-0 mb-3 text-sm font-medium">{ts('bk.free_times', 'Free times')}</p>
                  {slots === null && !slotError && <SkeletonBlock h={48} />}
                  {slotError && <Notice tone="error">{slotError}</Notice>}
                  {slots?.length === 0 && !slotError && (
                    <div className="flex flex-col items-start gap-3 p-5" style={{ borderRadius: 20, background: t.colors.bgAlt }}>
                      <p className="m-0 text-sm" style={muted}>{ts('bk.no_times', 'No free times on this day. Try another day, or ask us to tell you when one opens.')}</p>
                      <PillButton variant="outline" onClick={() => void joinWaitlist()}>{ts('bk.notify', 'Notify me if a time opens')}</PillButton>
                      {waitMsg && <p role="status" className="m-0 text-sm">{waitMsg}</p>}
                    </div>
                  )}
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2" role="radiogroup" aria-label={ts('bk.free_times', 'Free times')}>
                    {slots?.map((sl) => {
                      const on = startTime === sl.startTime;
                      return (
                        <button key={sl.startTime} type="button" role="radio" aria-checked={on} onClick={() => setStartTime(sl.startTime)} dir="ltr" className="min-h-[44px] cursor-pointer text-sm" style={{ borderRadius: t.buttonRadiusPx, border: `1px solid ${on ? t.colors.accent : t.colors.border}`, background: on ? t.colors.accent : 'transparent', color: on ? t.colors.accentInk : t.colors.ink, fontFamily: t.fonts.body }}>{slotText(sl, (n) => ts('bkx.seats_left', '{{n}} left', { n }))}</button>
                      );
                    })}
                  </div>
                </div>
                )}

                <div className="mt-12"><StepHeading n={3} title={ts('bk.step_details', 'Your details')} hint={ts('bk.details_hint', 'A few things so we are ready for you.')} /></div>
                <DetailsFields flow={flow} s={picked} />
                <PackagesStrip flow={flow} />
              </>
            )}
          </div>

          <aside className="lg:sticky lg:top-28" aria-label={ts('bk.summary', 'Summary')}>
            <Card tone="soft" style={{ borderRadius: 28 }}>
              <p className="m-0 text-[12px] font-medium uppercase tracking-[0.22em]" style={muted}>{ts('bk.summary', 'Summary')}</p>
              {!picked ? <p className="m-0 mt-4 text-sm" style={muted}>{ts('bk.summary_empty', 'Pick a service to begin.')}</p> : (
                <>
                  <h3 className="m-0 mt-3 text-2xl leading-tight" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight }}><bdi>{picked.name}</bdi></h3>
                  <dl className="m-0 mt-5 flex flex-col gap-3 text-sm">
                    <div className="flex justify-between gap-4"><dt style={muted}>{ts('bk.day', 'Day')}</dt><dd className="m-0 text-end"><bdi>{date ? new Date(`${date}T00:00:00`).toLocaleDateString(activeLocale(), { weekday: 'short', day: 'numeric', month: 'short' }) : '-'}</bdi></dd></div>
                    <div className="flex justify-between gap-4"><dt style={muted}>{ts('bk.time', 'Time')}</dt><dd className="m-0" dir="ltr">{startTime ? `${startTime}${slot ? ` - ${slot.endTime}` : ''}` : '-'}</dd></div>
                    <div className="flex justify-between gap-4"><dt style={muted}>{ts('bk.where', 'Where')}</dt><dd className="m-0 text-end">{LOCATION_LABEL[locationType]}</dd></div>
                  </dl>
                  <div className="mt-5 flex items-baseline justify-between gap-4 pt-4" style={{ borderTop: `1px solid ${t.colors.border}` }}>
                    <span className="text-sm" style={muted}>{ts('bk.total', 'Total')}</span>
                    <span className="text-2xl" style={{ fontFamily: t.fonts.display }}>{usePkg ? money(0, picked.currency) : money(totalFor(picked), picked.currency)}</span>
                  </div>
                  <p className="m-0 mt-3 text-[13px] leading-relaxed" style={muted}>{payLine}</p>
                  <div className="mt-5">
                    {needsLogin
                      ? <p className="m-0 text-sm"><Link to="/login" className="underline">{ts('bk.sign_in', 'Sign in')}</Link> {picked?.paymentMode === 'pay_later' ? ts('bk.sign_in_book', 'to book this time.') : ts('bk.sign_in_card', 'to pay by card and book this time.')}</p>
                      : <PillButton type="submit" full loading={busy} disabled={!startTime}>{busy ? ts('bk.booking', 'Booking…') : ts('bk.book_this', 'Book this time')}</PillButton>}
                  </div>
                </>
              )}
            </Card>
          </aside>
        </form>
      )}

      <MyBookings flow={flow} />
    </Page>
  );
}
