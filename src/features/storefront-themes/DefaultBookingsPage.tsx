import { ServicePhotos } from './core/booking/ServicePhotos';
import { ts } from '@/utils/tStatic';
import { slotText } from '@/api/services/bookings';
import { IntakeFileField } from '@/components/comman/bookings/IntakeFileField';
import { Link } from 'react-router-dom';
import { ExtraServicesPicker } from '@/components/comman/bookings/ExtraServicesPicker';
import { ServiceReviews } from '@/components/comman/bookings/ServiceReviews';
import type { LocationType } from '@/api/services/bookings';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { AddToCalendar, ManageBookingPanel } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { useBookingFlow } from './core/booking/useBookingFlow';
import { DepartureList } from './core/booking/DepartureList';
import { LOCATION_LABEL, money, todayIso, pkgBuyLabel } from './core/booking/bookingUi';

/**
 * Theme-neutral "Book an appointment" page (route key `bookings`, address `/book`). Every theme renders this one, inheriting
 * the page fonts and colours. A visitor picks a service, a day and a free time slot. The price is paid at the appointment or by card,
 * as the seller chose for that service.
 */
export function DefaultBookingsPage() {
  const flow = useBookingFlow();
  const {
    storeId, guest, signedIn, guestForm, setGuestForm, pkgs, myPkgs, usePkg, setUsePkg, moving, setMoving, movePick, setMovePick, services, loadError, picked,
    date, setDate, slots, setSlots, manageToken, providers, providerId, setProviderId, booked, slotError, startTime, setStartTime, locationType,
    setLocationType, address, setAddress, note, setNote, answers, setAnswers, accept, setAccept, party, setParty, addonIds, setAddonIds, phone, setPhone,
    repeatWeeks, setRepeatWeeks, waitMsg, busy, message, mine, choose, buyPackage, doMove, joinWaitlist, book, cancel, totalFor,
    showGuestForm, mustSignIn, guestPhoneRequired, guestNameRule,
  } = flow;
  const border = { borderColor: 'color-mix(in srgb, currentColor 22%, transparent)' };
  const btn = 'rounded-lg border px-4 py-2 text-sm disabled:opacity-50';

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="m-0 mb-2 text-2xl font-semibold">{ts('bk.seo', 'Book an appointment')}</h1>
      <p className="m-0 mb-6 text-sm opacity-70">{ts('bk.intro', 'Choose a service, a day and a free time.')}</p>

      <RentalsSection flow={flow} />
      {manageToken && <ManageBookingPanel token={manageToken} />}
      {message && <p role={message.ok ? 'status' : 'alert'} className="mb-4 rounded-lg border px-4 py-3 text-sm" style={border}>{message.text}</p>}
      {booked && <div className="mb-4 flex flex-col gap-2 text-sm"><span>{ts('bk.add_calendar', 'Add it to your calendar')}:</span><AddToCalendar event={booked.event} uid={booked.id} /></div>}
      {loadError && <p role="alert" className="mb-4 text-sm">{loadError}</p>}
      {services === null && <p className="text-sm opacity-70">{ts('bkx.loading', 'Loading…')}</p>}
      {services?.length === 0 && !loadError && <p className="text-sm opacity-70">{ts('bk.none', 'There are no services to book right now.')}</p>}

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {services?.map((s) => (
          <li key={s._id} className="rounded-xl border p-4" style={border}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 font-medium"><bdi>{s.name}</bdi></p>
                <p className="m-0 mt-1 text-sm opacity-70">{s.durationMinutes} {ts('bk.min', 'min')} · {money(s.price, s.currency)} · {s.locationTypes.map((l) => LOCATION_LABEL[l]).join(', ')}</p>
                {s.description && <p className="m-0 mt-2 text-sm opacity-80"><bdi>{s.description}</bdi></p>}
              </div>
              <button type="button" className={btn} style={border} onClick={() => choose(s)} aria-expanded={picked?._id === s._id}>{picked?._id === s._id ? ts('bk.selected', 'Selected') : ts('bk.choose', 'Choose')}</button>
            </div>

            {picked?._id === s._id && (
              <form onSubmit={book} className="mt-4 flex flex-col gap-3 border-t pt-4" style={border}>
                <ServicePhotos images={s.images} name={s.name} radius={12} />
                {providers.length > 0 && (
                  <label className="flex flex-col gap-1 text-sm">{ts('bk.with', 'With')}
                    <select value={providerId} onChange={(e) => { setProviderId(e.target.value); setStartTime(''); setSlots(null); }} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      <option value="">{ts('bk.anyone', 'Anyone who is free')}</option>
                      {providers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                    </select>
                  </label>
                )}
                {picked.bookingMode === 'departures' && <DepartureList flow={flow} optionStyle={(on) => ({ ...border, ...(on ? { borderColor: 'currentColor', fontWeight: 600 } : {}) })} />}
                {picked.bookingMode !== 'departures' && (
                <label className="flex flex-col gap-1 text-sm">{ts('bk.day', 'Day')}
                  <input type="date" min={todayIso()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(''); setSlots(null); }} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                </label>
                )}
                {picked.bookingMode !== 'departures' && (
                <div>
                  <p className="m-0 mb-2 text-sm">{ts('bk.free_times', 'Free times')}</p>
                  {slots === null && <p className="m-0 text-sm opacity-70">{ts('bkx.loading', 'Loading…')}</p>}
                  {slotError && <p role="alert" className="m-0 text-sm">{slotError}</p>}
                  {slots?.length === 0 && !slotError && (
                    <div className="flex flex-col items-start gap-2">
                      <p className="m-0 text-sm opacity-70">{ts('bk.no_times', 'No free times on this day. Try another day, or ask us to tell you when one opens.')}</p>
                      <button type="button" className={btn} style={border} onClick={() => void joinWaitlist()}>{ts('bk.notify', 'Notify me if a time opens')}</button>
                      {waitMsg && <p role="status" className="m-0 text-sm">{waitMsg}</p>}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ts('bk.free_times', 'Free times')}>
                    {slots?.map((sl) => (
                      <button key={sl.startTime} type="button" role="radio" aria-checked={startTime === sl.startTime} onClick={() => setStartTime(sl.startTime)} className="rounded-lg border px-3 py-1.5 text-sm" style={{ ...border, ...(startTime === sl.startTime ? { borderColor: 'currentColor', fontWeight: 600 } : {}) }}><bdi>{slotText(sl, (n) => ts('bkx.seats_left', '{{n}} left', { n }))}</bdi></button>
                    ))}
                  </div>
                </div>
                )}
                {s.locationTypes.length > 1 && (
                  <label className="flex flex-col gap-1 text-sm">{ts('bk.where', 'Where')}
                    <select value={locationType} onChange={(e) => setLocationType(e.target.value as LocationType)} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      {s.locationTypes.map((l) => <option key={l} value={l}>{LOCATION_LABEL[l]}</option>)}
                    </select>
                  </label>
                )}
                {locationType === 'in_person' && s.inPersonAddress && <p className="m-0 text-sm opacity-80"><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
                {locationType === 'customer_address' && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input aria-label={ts('bk.address', 'Address')} placeholder={ts('bk.address', 'Address')} value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                    <input aria-label={ts('bk.city', 'City')} placeholder={ts('bk.city', 'City')} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                    <input aria-label={ts('bk.phone', 'Phone')} placeholder={ts('bk.phone', 'Phone')} value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                  </div>
                )}
                {(s.priceOptions?.length ?? 0) > 0 && (
<div className="flex flex-col gap-2 md:col-span-2">
{(s.priceOptions ?? []).map((o) => (
<label key={o.id} className="flex flex-col gap-1 text-sm">{`${o.name} (${s.currency} ${o.price})`}<input type="number" min={o.min} max={o.max} value={flow.qtyOf(s, o)} onChange={(e) => flow.setOptionQty(s, o.id ?? '', Number(e.target.value))} className="h-10 rounded-lg border bg-transparent px-3" style={border} /></label>
))}
</div>
)}
{!(s.priceOptions?.length) && (s.maxPartySize ?? 1) > 1 && (
                  <label className="flex flex-col gap-1 text-sm">{ts('bk.party', 'How many people (up to {{n}})', { n: s.maxPartySize })}
                    <input type="number" min={1} max={s.maxPartySize} value={party} onChange={(e) => setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                  </label>
                )}
                {(s.addons?.length ?? 0) > 0 && (
                  <fieldset className="flex flex-col gap-1 text-sm">
                    <legend className="mb-1">{ts('bk.extras', 'Extras')}</legend>
                    {s.addons?.map((a) => (
                      <label key={a.id} className="flex items-center gap-2"><input type="checkbox" checked={addonIds.includes(a.id ?? '')} onChange={() => setAddonIds(addonIds.includes(a.id ?? '') ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id ?? ''])} /> <bdi>{a.name}</bdi> (+{money(a.price, s.currency)})</label>
                    ))}
                  </fieldset>
                )}
                {(s.personQuestions?.length ?? 0) > 0 && Array.from({ length: flow.peopleFor(s) }, (_, pi) => (
<fieldset key={pi} className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
<legend className="mb-1 p-0 text-[13px] font-semibold">{ts('bk.person', 'Person {{n}}', { n: pi + 1 })}</legend>
{(s.personQuestions ?? []).map((q) => (
<label key={q.id} className="flex flex-col gap-1 text-sm"><bdi>{q.label}{q.required ? ' *' : ''}</bdi>{q.type === 'longtext' ? <textarea rows={2} value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)} className="rounded-lg border bg-transparent px-3 py-2" style={border} /> : q.type === 'choice' ? <select value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</select> : q.type === 'yesno' ? <select value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></select> : <input value={flow.people[pi]?.[q.id ?? ''] ?? ''} maxLength={300} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border} />}</label>
))}
</fieldset>
))}
{s.questions?.map((q) => (
                  <label key={q.id} className="flex flex-col gap-1 text-sm"><bdi>{q.label}{q.required ? ' *' : ''}</bdi>
                    {q.type === 'longtext' ? <textarea rows={2} value={answers[q.id ?? ''] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="rounded-lg border bg-transparent px-3 py-2" style={border} />
                      : q.type === 'choice' ? <select value={answers[q.id ?? ''] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3" style={border}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                      : q.type === 'file' ? <IntakeFileField storeId={storeId} value={answers[q.id ?? ''] ?? ''} onChange={(v) => setAnswers({ ...answers, [q.id ?? '']: v })} />
                      : q.type === 'yesno' ? <select value={answers[q.id ?? ''] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3" style={border}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></select>
                      : <input value={answers[q.id ?? ''] ?? ''} maxLength={300} onChange={(e) => setAnswers({ ...answers, [q.id ?? '']: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3" style={border} />}
                  </label>
                ))}
                {!guestPhoneRequired(s) && (
                <label className="flex flex-col gap-1 text-sm">{ts('bk.phone_reminders', 'Phone (optional, for reminders)')}
                  <input type="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border} />
                </label>
                )}
                {s.paymentMode === 'pay_later' && !usePkg && s.bookingMode !== 'departures' && (
                  <label className="flex flex-col gap-1 text-sm">{ts('bk.repeat', 'Repeat')}
                    <select value={repeatWeeks} onChange={(e) => setRepeatWeeks(Number(e.target.value))} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      <option value={0}>{ts('bk.once', 'Just this once')}</option>
                      {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{ts('bk.every_week', 'Same time every week for {{n}} weeks', { n })}</option>)}
                    </select>
                  </label>
                )}
                <label className="flex flex-col gap-1 text-sm">{ts('bk.note', 'Note (optional)')}
                  <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="rounded-lg border bg-transparent px-3 py-2" style={border} />
                </label>
                {!guest && signedIn && myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active').length > 0 && (
                  <label className="flex flex-col gap-1 text-sm">{ts('bk.pay_package', 'Pay with a package')}
                    <select value={usePkg} onChange={(e) => setUsePkg(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3" style={border}>
                      <option value="">{ts('bk.no_package', 'No, pay normally')}</option>
                      {myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active').map((p) => <option key={p._id} value={p._id}>{ts('bk.use_session', 'Use a session ({{n}} left)', { n: p.sessionsRemaining })}</option>)}
                    </select>
                  </label>
                )}
                <ExtraServicesPicker flow={flow} s={s} />
                <ServiceReviews storeId={storeId} serviceId={s._id} />
                {showGuestForm(s) && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {guestNameRule !== 'hidden' && <input aria-label={ts('bk.your_name', 'Your name')} placeholder={ts('bk.your_name', 'Your name')} value={guestForm.name} onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />}
                    {guestPhoneRequired(s) && <input aria-label={ts('bk.phone', 'Phone')} type="tel" placeholder={ts('bk.phone', 'Phone')} maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />}
                    <input aria-label={ts('bk.your_email', 'Your email')} type="email" placeholder={ts('bk.your_email', 'Your email')} value={guestForm.email} onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })} className="h-10 rounded-lg border bg-transparent px-3 text-sm" style={border} />
                  </div>
                )}
                {s.cancellationPolicy && (
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} /> <span>{ts('bk.accept_policy', 'I accept the cancellation policy:')} <bdi>{s.cancellationPolicy}</bdi></span></label>
                )}
                <p className="m-0 text-sm opacity-80">{usePkg ? ts('bk.pay_pkg', 'This uses one session from your package. Nothing more to pay.') : s.paymentMode === 'pay_later' ? ts('bk.pay_at', 'You pay {{amount}} at the appointment.', { amount: money(totalFor(s), s.currency) }) : (s.depositPercent ?? 0) > 0 ? ts('bk.pay_deposit', 'You pay {{amount}} ({{pct}}% deposit now, the rest at the appointment).', { amount: money(totalFor(s), s.currency), pct: s.depositPercent }) : ts('bk.pay_card', 'You pay {{amount}} by card now.', { amount: money(totalFor(s), s.currency) })}</p>
                {(guest || !signedIn) && mustSignIn(s)
                  ? <p className="m-0 text-sm"><Link to="/login">{ts('bk.sign_in', 'Sign in')}</Link> {s.paymentMode === 'pay_later' ? ts('bk.sign_in_book', 'to book this time.') : ts('bk.sign_in_card', 'to pay by card and book this time.')}</p>
                  : <button type="submit" className={btn} style={{ ...border, borderColor: 'currentColor' }} disabled={busy || !startTime}>{busy ? ts('bk.booking', 'Booking…') : ts('bk.book_this', 'Book this time')}</button>}
                {pkgs.length > 0 && (
                  <div className="mt-2 border-t pt-3" style={border}>
                    <p className="m-0 mb-2 text-sm font-medium">{ts('bk.save_package', 'Save with a package')}</p>
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {pkgs.map((p) => (
                        <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span><bdi>{p.name}</bdi> · {ts('bk.pkg_spec', '{{n}} sessions · {{days}} days', { n: p.sessionsCount, days: p.validityDays })} · {money(p.price, p.currency)}</span>
                          {signedIn && !guest
                            ? <button type="button" className={btn} style={border} disabled={busy} onClick={() => void buyPackage(p)}>{pkgBuyLabel(p, ts('bk.buy_card', 'Buy by card'))}</button>
                            : <Link to="/login">{ts('bk.sign_in_buy', 'Sign in to buy')}</Link>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </form>
            )}
          </li>
        ))}
      </ul>

      {signedIn && mine.length > 0 && (
        <section className="mt-10" aria-label={ts('bk.mine', 'Your bookings')}>
          <h2 className="m-0 mb-3 text-lg font-semibold">{ts('bk.mine', 'Your bookings')}</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {mine.map((b) => (
              <li key={b._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm" style={border}>
                <span><bdi>{b.service?.name ?? ts('bk.service_fallback', 'Service')}</bdi> · {new Date(b.date).toLocaleDateString()} {b.startTime} · {b.status.replace(/_/g, ' ')}
                  {b.meetingLink && b.status === 'confirmed' && <> · <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow">{ts('bk.join_call', 'Join call')}</a></>}
                </span>
                {['confirmed', 'pending_payment'].includes(b.status) && (
                  <span className="flex gap-2">
                    {b.serviceId && !b.departureId && <button type="button" className={btn} style={border} onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>{ts('bk.change_time', 'Change time')}</button>}
                    <button type="button" className={btn} style={border} onClick={() => void cancel(b._id)}>{ts('bk.cancel', 'Cancel')}</button>
                  </span>
                )}
                {moving?._id === b._id && b.serviceId && (
                  <div className="w-full border-t pt-3" style={border}>
                    <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                    <button type="button" className={btn + ' mt-3'} style={{ ...border, borderColor: 'currentColor' }} disabled={!movePick} onClick={() => void doMove(b)}>{ts('bk.move_appt', 'Move my appointment')}</button>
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
