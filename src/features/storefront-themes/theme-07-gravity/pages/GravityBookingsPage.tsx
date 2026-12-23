import { ServicePhotos } from '../../core/booking/ServicePhotos';
import { slotText } from '@/api/services/bookings';
import { IntakeFileField } from '@/components/comman/bookings/IntakeFileField';
import { Link } from 'react-router-dom';
import type { LocationType } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';
import { ExtraServicesPicker } from '@/components/comman/bookings/ExtraServicesPicker';
import { ServiceReviews } from '@/components/comman/bookings/ServiceReviews';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { AddToCalendar, ManageBookingPanel } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { useBookingFlow } from '../../core/booking/useBookingFlow';
import { DepartureList } from '../../core/booking/DepartureList';
import { LOCATION_LABEL, money, todayIso, pkgBuyLabel } from '../../core/booking/bookingUi';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { activeLocale } from '../../core/locale';
import { useGravityPageTitle } from '../ui/gravityPageTitle';
import { GxbField, GxbStep } from '../ui/gravityBooking';
import { gxbBtn, gxbField, gxbGlass, gxbMicro, gxbMuted } from '../ui/gravityBookingStyle';
import { gravityTheme as t } from '../theme.config';

/** Gravity "Book an appointment": a glass console of numbered steps with a sticky summary, sharp-edged time cells. */
export function GravityBookingsPage() {
  const ttl = ts('bk.title', 'Book an appointment');
  useGravityPageTitle(ttl);
  useStorefrontSeo({ title: ttl });
  const f = useBookingFlow();
  const {
    guest, signedIn, guestForm, setGuestForm, pkgs, myPkgs, usePkg, setUsePkg, moving, setMoving, setMovePick, movePick, services, loadError, picked,
    date, setDate, slots, setSlots, manageToken, providers, providerId, setProviderId, booked, slotError, startTime, setStartTime, locationType,
    setLocationType, address, setAddress, note, setNote, answers, setAnswers, accept, setAccept, party, setParty, addonIds, setAddonIds, phone, setPhone,
    repeatWeeks, setRepeatWeeks, waitMsg, busy, message, mine, choose, buyPackage, doMove, joinWaitlist, book, cancel, totalFor, storeId,
  } = f;
  const s = picked;
  const idx = (i: number) => String(i + 1).padStart(2, '0');
  const myOwn = s ? myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active') : [];
  const setAns = (id: string, v: string) => setAnswers({ ...answers, [id]: v });
  const needSignIn = (guest || !signedIn) && !!s && f.mustSignIn(s);

  const priceLine = !s ? '' : usePkg ? ts('bk.uses_package', 'This uses one session from your package. Nothing more to pay.')
    : s.paymentMode === 'pay_later' ? ts('bk.pay_at', 'You pay {{amount}} at the appointment.', { amount: money(totalFor(s), s.currency) })
    : (s.depositPercent ?? 0) > 0 ? ts('bk.pay_deposit', 'You pay {{amount}} ({{pct}}% deposit now, the rest at the appointment).', { amount: money(totalFor(s), s.currency), pct: s.depositPercent })
    : ts('bk.pay_card', 'You pay {{amount}} by card now.', { amount: money(totalFor(s), s.currency) });

  return (
    <main className="gxb-page mx-auto w-full max-w-[1320px] px-4 py-10 sm:px-8">
      <p className="m-0 mb-8 max-w-xl text-sm" style={gxbMuted}>{ts('bk.intro', 'Choose a service, a day and a free time.')}</p>

      <RentalsSection flow={f} />
      {manageToken && <div className="mb-6 p-5" style={gxbGlass}><ManageBookingPanel token={manageToken} /></div>}
      <div aria-live="polite">
        {message && <p role={message.ok ? 'status' : 'alert'} className="m-0 mb-6 p-4 text-sm" style={{ ...gxbGlass, borderColor: message.ok ? t.colors.borderStrong : t.colors.danger }}>{message.text}</p>}
      </div>
      {booked && <div className="mb-6 flex flex-col gap-2 p-5 text-sm" style={gxbGlass}><span style={gxbMicro}>{ts('bk.add_calendar', 'Add it to your calendar')}</span><AddToCalendar event={booked.event} uid={booked.id} /></div>}
      {loadError && <p role="alert" className="mb-6 text-sm" style={{ color: t.colors.danger }}>{loadError}</p>}

      <form onSubmit={book} className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <GxbStep n="01" title={ts('bk.step_service', 'Service')}>
            {services === null && <div className="h-24 animate-pulse" style={{ background: `color-mix(in srgb, ${t.colors.ink} 8%, transparent)` }} aria-busy="true" />}
            {services?.length === 0 && !loadError && <p className="m-0 text-sm" style={gxbMuted}>{ts('bk.none', 'There are no services to book right now.')}</p>}
            <ul className="m-0 flex list-none flex-col p-0">
              {services?.map((sv, i) => {
                const on = s?._id === sv._id;
                return (
                  <li key={sv._id} className="flex flex-wrap items-center gap-4 py-4" style={{ borderTop: `1px solid ${t.colors.border}` }}>
                    <span aria-hidden className="w-10 text-xl font-light" style={gxbMuted}>{idx(i)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 text-base font-semibold"><bdi>{sv.name}</bdi></p>
                      <p className="m-0 mt-1 text-[13px]" style={gxbMuted}>{sv.durationMinutes} {ts('bk.min', 'min')} · {money(sv.price, sv.currency)} · {sv.locationTypes.map((l) => LOCATION_LABEL[l]).join(', ')}</p>
                      {sv.description && <p className="m-0 mt-2 text-sm" style={gxbMuted}><bdi>{sv.description}</bdi></p>}
                    </div>
                    <button type="button" style={gxbBtn(!on)} onClick={() => choose(sv)} aria-pressed={on}>{on ? ts('bk.selected', 'Selected') : ts('bk.choose', 'Choose')}</button>
                  </li>
                );
              })}
            </ul>
          </GxbStep>

          {s && (
            <GxbStep n="02" title={ts('bk.step_time', 'Day and time')}>
              <ServicePhotos images={s.images} name={s.name} radius={0} className="mb-6" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {providers.length > 0 && (
                  <GxbField label={ts('bk.with', 'With')}>
                    <select style={gxbField} value={providerId} onChange={(e) => { setProviderId(e.target.value); setStartTime(''); setSlots(null); }}>
                      <option value="">{ts('bk.anyone', 'Anyone who is free')}</option>
                      {providers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                    </select>
                  </GxbField>
                )}
                {picked.bookingMode === 'departures' && <DepartureList flow={f} optionStyle={(on) => ({ borderRadius: 0, border: `1px solid ${t.colors.borderStrong}`, background: on ? t.colors.accent : 'transparent', color: on ? t.colors.accentInk : 'inherit', fontFamily: 'inherit' })} />}
                {picked.bookingMode !== 'departures' && (
                <GxbField label={ts('bk.day', 'Day')}>
                  <input type="date" style={gxbField} min={todayIso()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(''); setSlots(null); }} />
                </GxbField>
                )}
              </div>
              {picked.bookingMode !== 'departures' && (
              <div>
                <p className="m-0 mb-2" style={{ ...gxbMicro, ...gxbMuted }}>{ts('bk.free_times', 'Free times')}</p>
                {slots === null && !slotError && <div className="h-12 animate-pulse" style={{ background: `color-mix(in srgb, ${t.colors.ink} 8%, transparent)` }} aria-busy="true" />}
                {slotError && <p role="alert" className="m-0 text-sm" style={{ color: t.colors.danger }}>{slotError}</p>}
                {slots?.length === 0 && !slotError && (
                  <div className="flex flex-col items-start gap-3">
                    <p className="m-0 text-sm" style={gxbMuted}>{ts('bk.no_slots', 'No free times on this day. Try another day, or ask us to tell you when one opens.')}</p>
                    <button type="button" style={gxbBtn(false)} onClick={() => void joinWaitlist()}>{ts('bk.waitlist', 'Notify me if a time opens')}</button>
                    {waitMsg && <p role="status" className="m-0 text-sm">{waitMsg}</p>}
                  </div>
                )}
                <div className="grid grid-cols-3 gap-0 sm:grid-cols-4 md:grid-cols-6" role="radiogroup" aria-label={ts('bk.free_times', 'Free times')}>
                  {slots?.map((sl) => {
                    const on = startTime === sl.startTime;
                    return (
                      <button key={sl.startTime} type="button" role="radio" aria-checked={on} onClick={() => setStartTime(sl.startTime)}
                        style={{ minHeight: 44, borderRadius: 0, fontFamily: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer', margin: '0 -1px -1px 0', background: on ? t.colors.accent : 'transparent', color: on ? t.colors.accentInk : 'inherit', border: `1px solid ${t.colors.borderStrong}` }}>
                        {slotText(sl, (n) => ts('bkx.seats_left', '{{n}} left', { n }))}
                      </button>
                    );
                  })}
                </div>
              </div>
              )}
              {s.locationTypes.length > 1 && (
                <GxbField label={ts('bk.where', 'Where')}>
                  <select style={gxbField} value={locationType} onChange={(e) => setLocationType(e.target.value as LocationType)}>
                    {s.locationTypes.map((l) => <option key={l} value={l}>{LOCATION_LABEL[l]}</option>)}
                  </select>
                </GxbField>
              )}
              {locationType === 'in_person' && s.inPersonAddress && <p className="m-0 text-sm" style={gxbMuted}><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
              {locationType === 'customer_address' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <GxbField label={ts('bk.address', 'Address')}><input style={gxbField} value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} /></GxbField>
                  <GxbField label={ts('bk.city', 'City')}><input style={gxbField} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} /></GxbField>
                  <GxbField label={ts('bk.phone', 'Phone')}><input style={gxbField} type="tel" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} /></GxbField>
                </div>
              )}
            </GxbStep>
          )}

          {s && (
            <GxbStep n="03" title={ts('bk.step_details', 'Your details')}>
              {(s.priceOptions?.length ?? 0) > 0 && (
<div className="flex flex-col gap-2 md:col-span-2">
{(s.priceOptions ?? []).map((o) => (
<GxbField key={o.id} label={`${o.name} (${s.currency} ${o.price})`}><input type="number" style={gxbField} min={o.min} max={o.max} value={f.qtyOf(s, o)} onChange={(e) => f.setOptionQty(s, o.id ?? '', Number(e.target.value))} /></GxbField>
))}
</div>
)}
{!(s.priceOptions?.length) && (s.maxPartySize ?? 1) > 1 && (
                <GxbField label={ts('bk.party', 'How many people (up to {{n}})', { n: s.maxPartySize })}>
                  <input type="number" style={gxbField} min={1} max={s.maxPartySize} value={party} onChange={(e) => setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} />
                </GxbField>
              )}
              {(s.addons?.length ?? 0) > 0 && (
                <fieldset className="m-0 flex flex-col gap-2 border-0 p-0 text-sm">
                  <legend className="mb-2 p-0" style={{ ...gxbMicro, ...gxbMuted }}>{ts('bk.extras', 'Extras')}</legend>
                  {s.addons?.map((a) => {
                    const id = a.id ?? '';
                    return (
                      <label key={id} className="flex min-h-[44px] items-center gap-3 px-3" style={{ border: `1px solid ${t.colors.border}` }}>
                        <input type="checkbox" checked={addonIds.includes(id)} onChange={() => setAddonIds(addonIds.includes(id) ? addonIds.filter((x) => x !== id) : [...addonIds, id])} />
                        <span className="flex-1"><bdi>{a.name}</bdi></span><span style={gxbMuted}>+{money(a.price, s.currency)}</span>
                      </label>
                    );
                  })}
                </fieldset>
              )}
              {(s.personQuestions?.length ?? 0) > 0 && Array.from({ length: f.peopleFor(s) }, (_, pi) => (
<fieldset key={pi} className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
<legend className="mb-1 p-0 text-[13px] font-semibold">{ts('bk.person', 'Person {{n}}', { n: pi + 1 })}</legend>
{(s.personQuestions ?? []).map((q) => (
<GxbField key={q.id} label={q.label + (q.required ? ' *' : '')}>{q.type === 'longtext' ? <textarea rows={2} style={gxbField} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)} /> : q.type === 'choice' ? <select style={gxbField} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</select> : q.type === 'yesno' ? <select style={gxbField} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></select> : <input style={gxbField} maxLength={300} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)} />}</GxbField>
))}
</fieldset>
))}
{s.questions?.map((q) => {
                const id = q.id ?? '';
                const val = answers[id] ?? '';
                return (
                  <GxbField key={id} label={`${q.label}${q.required ? ' *' : ''}`}>
                    {q.type === 'longtext' ? <textarea rows={2} style={gxbField} value={val} onChange={(e) => setAns(id, e.target.value)} />
                      : q.type === 'choice' ? <select style={gxbField} value={val} onChange={(e) => setAns(id, e.target.value)}><option value="">{ts('bk.choose_ellipsis', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                      : q.type === 'file' ? <IntakeFileField storeId={f.storeId} value={val} onChange={(v) => setAns(id, v)} />
                      : q.type === 'yesno' ? <select style={gxbField} value={val} onChange={(e) => setAns(id, e.target.value)}><option value="">{ts('bk.choose_ellipsis', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></select>
                      : <input style={gxbField} maxLength={300} value={val} onChange={(e) => setAns(id, e.target.value)} />}
                  </GxbField>
                );
              })}
              {!f.guestPhoneRequired(s) && (
              <GxbField label={ts('bk.phone_optional', 'Phone (optional, for reminders)')}>
                <input type="tel" style={gxbField} value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
              </GxbField>
              )}
              {s.paymentMode === 'pay_later' && !usePkg && s.bookingMode !== 'departures' && (
                <GxbField label={ts('bk.repeat', 'Repeat')}>
                  <select style={gxbField} value={repeatWeeks} onChange={(e) => setRepeatWeeks(Number(e.target.value))}>
                    <option value={0}>{ts('bk.once', 'Just this once')}</option>
                    {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{ts('bk.every_week', 'Same time every week for {{n}} weeks', { n })}</option>)}
                  </select>
                </GxbField>
              )}
              <GxbField label={ts('bk.note', 'Note (optional)')}>
                <textarea rows={2} style={gxbField} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              </GxbField>
              {!guest && signedIn && myOwn.length > 0 && (
                <GxbField label={ts('bk.pay_package', 'Pay with a package')}>
                  <select style={gxbField} value={usePkg} onChange={(e) => setUsePkg(e.target.value)}>
                    <option value="">{ts('bk.no_package', 'No, pay normally')}</option>
                    {myOwn.map((p) => <option key={p._id} value={p._id}>{ts('bk.use_session', 'Use a session ({{n}} left)', { n: p.sessionsRemaining })}</option>)}
                  </select>
                </GxbField>
              )}
              <ExtraServicesPicker flow={f} s={s} />
<ServiceReviews storeId={f.storeId} serviceId={s._id} />
{f.showGuestForm(s) && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {f.guestNameRule !== 'hidden' && <GxbField label={ts('bk.your_name', 'Your name')}><input style={gxbField} value={guestForm.name} onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} /></GxbField>}
                  {f.guestPhoneRequired(s) && <GxbField label={ts('bk.phone', 'Phone')}><input type="tel" style={gxbField} maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} /></GxbField>}
                  <GxbField label={ts('bk.your_email', 'Your email')}><input type="email" style={gxbField} value={guestForm.email} onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })} /></GxbField>
                </div>
              )}
              {pkgs.length > 0 && (
                <div className="pt-4" style={{ borderTop: `1px solid ${t.colors.border}` }}>
                  <p className="m-0 mb-3" style={{ ...gxbMicro, ...gxbMuted }}>{ts('bk.save_package', 'Save with a package')}</p>
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {pkgs.map((p) => (
                      <li key={p._id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm" style={{ border: `1px solid ${t.colors.border}` }}>
                        <span><bdi>{p.name}</bdi> · {ts('bk.sessions', '{{n}} sessions', { n: p.sessionsCount })} · {money(p.price, p.currency)} · {ts('bk.valid_days', 'valid {{n}} days', { n: p.validityDays })}</span>
                        {signedIn && !guest
                          ? <button type="button" style={gxbBtn(false)} disabled={busy} onClick={() => void buyPackage(p)}>{pkgBuyLabel(p, ts('bk.buy_card', 'Buy by card'))}</button>
                          : <Link to="/login" style={{ color: 'inherit' }}>{ts('bk.sign_in_buy', 'Sign in to buy')}</Link>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </GxbStep>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start" aria-label={ts('bk.summary', 'Summary')}>
          <div className="flex flex-col gap-4 p-5 sm:p-7" style={gxbGlass}>
            <p className="m-0" style={{ ...gxbMicro, ...gxbMuted }}>{ts('bk.summary', 'Summary')}</p>
            {!s ? <p className="m-0 text-sm" style={gxbMuted}>{ts('bk.pick_first', 'Pick a service to begin.')}</p> : (
              <>
                <p className="m-0 text-lg font-semibold"><bdi>{s.name}</bdi></p>
                <p className="m-0 text-sm" style={gxbMuted}>{date}{startTime ? ` · ${startTime}` : ''} · {s.durationMinutes} {ts('bk.min', 'min')}</p>
                <p className="m-0 text-4xl font-light leading-none">{usePkg ? ts('bk.package', 'Package') : money(totalFor(s), s.currency)}</p>
                <p className="m-0 text-[13px]" style={gxbMuted}>{priceLine}</p>
                {s.cancellationPolicy && (
                  <label className="flex items-start gap-2 text-[13px]">
                    <input type="checkbox" className="mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
                    <span>{ts('bk.accept', 'I accept the cancellation policy:')} <bdi>{s.cancellationPolicy}</bdi></span>
                  </label>
                )}
                {needSignIn
                  ? <p className="m-0 text-sm"><Link to="/login" style={{ color: 'inherit', textDecoration: 'underline' }}>{ts('bk.sign_in', 'Sign in')}</Link> {s.paymentMode === 'pay_later' ? ts('bk.sign_in_book', 'to book this time.') : ts('bk.sign_in_to_pay', 'to pay by card and book this time.')}</p>
                  : <button type="submit" style={{ ...gxbBtn(true), width: '100%', opacity: busy || !startTime ? 0.5 : 1 }} disabled={busy || !startTime}>{busy ? ts('bk.booking', 'Booking…') : ts('bk.book', 'Book this time')}</button>}
              </>
            )}
          </div>
        </aside>
      </form>

      {signedIn && mine.length > 0 && (
        <section className="mt-12" aria-label={ts('bk.your_bookings', 'Your bookings')}>
          <h2 className="m-0 mb-4" style={{ ...gxbMicro, fontSize: 13 }}>{ts('bk.your_bookings', 'Your bookings')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {mine.map((b, i) => (
              <li key={b._id} className="flex flex-wrap items-center gap-4 p-4 text-sm" style={gxbGlass}>
                <span aria-hidden className="text-xl font-light" style={gxbMuted}>{idx(i)}</span>
                <span className="min-w-0 flex-1"><bdi>{b.service?.name ?? ts('bk.service', 'Service')}</bdi> · {new Date(b.date).toLocaleDateString(activeLocale())} {b.startTime} · {b.status.replace(/_/g, ' ')}
                  {b.meetingLink && b.status === 'confirmed' && <> · <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'inherit', textDecoration: 'underline' }}>{ts('bk.join', 'Join call')}</a></>}
                </span>
                {['confirmed', 'pending_payment'].includes(b.status) && (
                  <span className="flex gap-2">
                    {b.serviceId && !b.departureId && <button type="button" style={gxbBtn(false)} onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>{ts('bk.change_time', 'Change time')}</button>}
                    <button type="button" style={gxbBtn(false)} onClick={() => void cancel(b._id)}>{ts('bk.cancel', 'Cancel')}</button>
                  </span>
                )}
                {moving?._id === b._id && b.serviceId && (
                  <div className="w-full pt-4" style={{ borderTop: `1px solid ${t.colors.border}` }}>
                    <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                    <button type="button" className="mt-3" style={{ ...gxbBtn(true), opacity: movePick ? 1 : 0.5 }} disabled={!movePick} onClick={() => void doMove(b)}>{ts('bk.move', 'Move my appointment')}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
