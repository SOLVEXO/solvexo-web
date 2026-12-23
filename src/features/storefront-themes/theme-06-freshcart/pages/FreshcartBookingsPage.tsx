import { ServicePhotos } from '../../core/booking/ServicePhotos';
import { slotText } from '@/api/services/bookings';
import { IntakeFileField } from '@/components/comman/bookings/IntakeFileField';
import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, MapPin } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { ExtraServicesPicker } from '@/components/comman/bookings/ExtraServicesPicker';
import { ServiceReviews } from '@/components/comman/bookings/ServiceReviews';
import type { LocationType, PublicBookableService } from '@/api/services/bookings';
import { ManageBookingPanel, AddToCalendar } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { useBookingFlow } from '../../core/booking/useBookingFlow';
import { DepartureList } from '../../core/booking/DepartureList';
import { LOCATION_LABEL, money, todayIso, pkgBuyLabel } from '../../core/booking/bookingUi';
import { freshcartTheme as t } from '../theme.config';
import { EmptyState, Field, Notice, PillButton, SelectInput, SkeletonBlock, TextArea, TextInput } from '../ui/freshcartForm';
import { FreshcartMyBookings } from './FreshcartMyBookings';

const CARD = 'rounded-xl border border-gray-200 bg-white';
const BADGE = 'inline-block rounded border border-gray-200 bg-gray-100 p-1 text-sm font-semibold leading-none text-gray-800';

/** Freshcart "Book an appointment": services as shop cards on the left, a sticky "Your appointment" order summary on the right. */
export function FreshcartBookingsPage() {
  const f = useBookingFlow();
  const {
    guest, signedIn, guestForm, setGuestForm, pkgs, myPkgs, usePkg, setUsePkg, services, loadError, picked, date, setDate, slots, setSlots, manageToken,
    providers, providerId, setProviderId, booked, slotError, startTime, setStartTime, locationType, setLocationType, address, setAddress, note, setNote,
    answers, setAnswers, accept, setAccept, party, setParty, addonIds, setAddonIds, phone, setPhone, repeatWeeks, setRepeatWeeks, waitMsg, busy, message,
    choose, buyPackage, joinWaitlist, book, totalFor,
  } = f;
  const s: PublicBookableService | null = picked;
  const needSignIn = (guest || !signedIn) && !!s && f.mustSignIn(s);
  const myPkgsHere = s ? myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active') : [];
  const setAnswer = (id: string, v: string) => setAnswers({ ...answers, [id]: v });
  const toggleAddon = (id: string) => setAddonIds(addonIds.includes(id) ? addonIds.filter((x) => x !== id) : [...addonIds, id]);

  return (
    <main style={{ background: '#fff', color: '#21313C', fontFamily: t.fonts.body }}>
      <div className="mx-auto w-full py-10" style={{ maxWidth: t.layout.maxWidth, paddingInline: t.layout.containerPadX }}>
        <h1 className="m-0 mb-1 text-2xl font-semibold">{ts('fc.book.title', 'Book an appointment')}</h1>
        <p className="m-0 mb-6 text-base text-gray-500">{ts('fc.book.sub', 'Choose a service, a day and a free time.')}</p>

        <RentalsSection flow={f} />
        {manageToken && <div className={`${CARD} mb-6 p-4`}><ManageBookingPanel token={manageToken} /></div>}
        <div aria-live="polite" className="mb-6 flex flex-col gap-3">
          {message && <Notice tone={message.ok ? 'success' : 'error'}>{message.text}</Notice>}
          {loadError && <Notice tone="error">{loadError}</Notice>}
          {booked && <div className={`${CARD} flex flex-col gap-2 p-4 text-sm`}><span className="font-semibold">{ts('fc.book.addCal', 'Add it to your calendar')}</span><AddToCalendar event={booked.event} uid={booked.id} /></div>}
        </div>

        {services === null && <SkeletonBlock h={140} rows={3} />}
        {services?.length === 0 && !loadError && <EmptyState icon={<CalendarCheck size={24} aria-hidden />} title={ts('fc.book.empty', 'There are no services to book right now.')} />}

        {services && services.length > 0 && (
          <form onSubmit={book} className="grid grid-cols-12 gap-6">
            <div className="col-span-12 lg:col-span-8">
              <h2 className="m-0 mb-4 border-b border-gray-300 pb-3 text-lg font-semibold">{ts('fc.book.step1', '1. Pick a service')}</h2>
              <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
                {services.map((x) => {
                  const on = picked?._id === x._id;
                  return (
                    <li key={x._id} className={`${CARD} flex flex-col gap-3 p-5`} style={on ? { borderColor: t.colors.accent, boxShadow: `0 0 0 1px ${t.colors.accent}` } : undefined}>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="m-0 min-w-0 text-base font-semibold"><bdi>{x.name}</bdi></h3>
                        <span className="shrink-0 text-lg font-bold" style={{ color: t.colors.accent }}>{money(x.price, x.currency)}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={BADGE}><Clock size={12} className="me-1 inline align-[-1px]" aria-hidden />{x.durationMinutes} {ts('fc.book.min', 'min')}</span>
                        {x.locationTypes.map((l) => <span key={l} className={BADGE}>{LOCATION_LABEL[l]}</span>)}
                      </div>
                      {x.description && <p className="m-0 line-clamp-3 text-sm text-gray-500"><bdi>{x.description}</bdi></p>}
                      <PillButton full variant={on ? 'outline' : 'primary'} className="mt-auto min-h-11" onClick={() => choose(x)} aria-pressed={on}>
                        {on ? ts('fc.book.selected', 'Selected') : ts('fc.book.choose', 'Choose')}
                      </PillButton>
                    </li>
                  );
                })}
              </ul>

              {s && (
                <div className="mt-8">
                  <ServicePhotos images={s.images} name={s.name} radius={12} className="mb-6" />
                  <h2 className="m-0 mb-4 border-b border-gray-300 pb-3 text-lg font-semibold">{ts('fc.book.step2', '2. Day and time')}</h2>
                  <div className={`${CARD} flex flex-col gap-4 p-5`}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {providers.length > 0 && (
                        <Field label={ts('fc.book.with', 'With')}>
                          {(p) => (
                            <SelectInput {...p} value={providerId} onChange={(e) => { setProviderId(e.target.value); setStartTime(''); setSlots(null); }}>
                              <option value="">{ts('fc.book.anyone', 'Anyone who is free')}</option>
                              {providers.map((pr) => <option key={pr._id} value={pr._id}>{pr.name}</option>)}
                            </SelectInput>
                          )}
                        </Field>
                      )}
                      {s.bookingMode === 'departures' && <DepartureList flow={f} optionStyle={(on) => ({ borderRadius: 8, border: `1px solid ${on ? '#16a34a' : '#d1d5db'}`, background: on ? '#16a34a' : '#fff', color: on ? '#fff' : '#1f2937' })} />}
                      {s.bookingMode !== 'departures' && (
                      <Field label={ts('fc.book.day', 'Day')}>
                        {(p) => <TextInput {...p} type="date" min={todayIso()} value={date} onChange={(e) => { setDate(e.target.value); setStartTime(''); setSlots(null); }} />}
                      </Field>
                      )}
                    </div>
                    {s.bookingMode !== 'departures' && (
                    <div>
                      <p className="m-0 mb-2 text-[13px] font-semibold">{ts('fc.book.times', 'Free times')}</p>
                      {slots === null && !slotError && <SkeletonBlock h={40} />}
                      {slotError && <Notice tone="error">{slotError}</Notice>}
                      {slots?.length === 0 && !slotError && (
                        <div className="flex flex-col items-start gap-3">
                          <p className="m-0 text-sm text-gray-500">{ts('fc.book.noTimes', 'No free times on this day. Try another day, or ask us to tell you when one opens.')}</p>
                          <PillButton variant="outline" className="min-h-11" onClick={() => void joinWaitlist()}>{ts('fc.book.notify', 'Notify me if a time opens')}</PillButton>
                          {waitMsg && <p role="status" className="m-0 text-sm">{waitMsg}</p>}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ts('fc.book.times', 'Free times')}>
                        {slots?.map((sl) => {
                          const on = startTime === sl.startTime;
                          return (
                            <button key={sl.startTime} type="button" role="radio" aria-checked={on} onClick={() => setStartTime(sl.startTime)}
                              className={`min-h-11 min-w-[72px] cursor-pointer rounded-lg border px-3 text-sm font-semibold ${on ? 'border-green-600 bg-green-600 text-white' : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-100'}`}>{slotText(sl, (n) => ts('bkx.seats_left', '{{n}} left', { n }))}</button>
                          );
                        })}
                      </div>
                    </div>
                    )}
                  </div>

                  <h2 className="m-0 mb-4 mt-8 border-b border-gray-300 pb-3 text-lg font-semibold">{ts('fc.book.step3', '3. Details')}</h2>
                  <div className={`${CARD} flex flex-col gap-4 p-5`}>
                    {s.locationTypes.length > 1 && (
                      <Field label={ts('fc.book.where', 'Where')}>
                        {(p) => <SelectInput {...p} value={locationType} onChange={(e) => setLocationType(e.target.value as LocationType)}>{s.locationTypes.map((l) => <option key={l} value={l}>{LOCATION_LABEL[l]}</option>)}</SelectInput>}
                      </Field>
                    )}
                    {locationType === 'in_person' && s.inPersonAddress && <p className="m-0 flex items-center gap-2 text-sm text-gray-500"><MapPin size={16} aria-hidden /><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
                    {locationType === 'customer_address' && (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <Field label={ts('fc.book.address', 'Address')}>{(p) => <TextInput {...p} value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} />}</Field>
                        <Field label={ts('fc.book.city', 'City')}>{(p) => <TextInput {...p} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />}</Field>
                        <Field label={ts('fc.book.addrPhone', 'Phone')}>{(p) => <TextInput {...p} value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />}</Field>
                      </div>
                    )}
                    {(s.priceOptions?.length ?? 0) > 0 && (
<div className="flex flex-col gap-2 md:col-span-2">
{(s.priceOptions ?? []).map((o) => (
<Field key={o.id} label={`${o.name} (${s.currency} ${o.price})`}>{(p) => <TextInput {...p} type="number" min={o.min} max={o.max} value={f.qtyOf(s, o)} onChange={(e) => f.setOptionQty(s, o.id ?? '', Number(e.target.value))} />}</Field>
))}
</div>
)}
{!(s.priceOptions?.length) && (s.maxPartySize ?? 1) > 1 && (
                      <Field label={ts('fc.book.party', 'How many people (up to {{n}})', { n: s.maxPartySize ?? 1 })}>
                        {(p) => <TextInput {...p} type="number" min={1} max={s.maxPartySize} value={party} onChange={(e) => setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} />}
                      </Field>
                    )}
                    {(s.addons?.length ?? 0) > 0 && (
                      <fieldset className="m-0 border-0 p-0">
                        <legend className="mb-2 p-0 text-[13px] font-semibold">{ts('fc.book.extras', 'Extras')}</legend>
                        <div className="flex flex-col gap-2">
                          {s.addons?.map((a) => (
                            <label key={a.id} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 text-sm">
                              <span className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-green-600" checked={addonIds.includes(a.id ?? '')} onChange={() => toggleAddon(a.id ?? '')} /><bdi>{a.name}</bdi></span>
                              <span className="font-semibold text-gray-600">+{money(a.price, s.currency)}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {(s.personQuestions?.length ?? 0) > 0 && Array.from({ length: f.peopleFor(s) }, (_, pi) => (
<fieldset key={pi} className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
<legend className="mb-1 p-0 text-[13px] font-semibold">{ts('bk.person', 'Person {{n}}', { n: pi + 1 })}</legend>
{(s.personQuestions ?? []).map((q) => (
<Field key={q.id} label={q.label}>{(p) => (q.type === 'longtext' ? <TextArea {...p} rows={2} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)} /> : q.type === 'choice' ? <SelectInput {...p} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput> : q.type === 'yesno' ? <SelectInput {...p} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></SelectInput> : <TextInput {...p} maxLength={300} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)} />)}</Field>
))}
</fieldset>
))}
{s.questions?.map((q) => {
                      const id = q.id ?? '';
                      const label = `${q.label}${q.required ? ' *' : ''}`;
                      return (
                        <Field key={id} label={label}>
                          {(p) => q.type === 'longtext' ? <TextArea {...p} rows={2} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)} />
                            : q.type === 'choice' ? <SelectInput {...p} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)}><option value="">{ts('fc.book.choosePh', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput>
                            : q.type === 'file' ? <IntakeFileField storeId={f.storeId} value={answers[id] ?? ''} onChange={(v) => setAnswer(id, v)} />
                            : q.type === 'yesno' ? <SelectInput {...p} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)}><option value="">{ts('fc.book.choosePh', 'Choose…')}</option><option value="Yes">{ts('fc.book.yes', 'Yes')}</option><option value="No">{ts('fc.book.no', 'No')}</option></SelectInput>
                            : <TextInput {...p} maxLength={300} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)} />}
                        </Field>
                      );
                    })}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {!f.guestPhoneRequired(s) && <Field label={ts('fc.book.phone', 'Phone (optional, for reminders)')}>{(p) => <TextInput {...p} type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>}
                      {s.paymentMode === 'pay_later' && !usePkg && s.bookingMode !== 'departures' && (
                        <Field label={ts('fc.book.repeat', 'Repeat')}>
                          {(p) => (
                            <SelectInput {...p} value={repeatWeeks} onChange={(e) => setRepeatWeeks(Number(e.target.value))}>
                              <option value={0}>{ts('fc.book.once', 'Just this once')}</option>
                              {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{ts('fc.book.everyWeek', 'Same time every week for {{n}} weeks', { n })}</option>)}
                            </SelectInput>
                          )}
                        </Field>
                      )}
                    </div>
                    <Field label={ts('fc.book.note', 'Note (optional)')}>{(p) => <TextArea {...p} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
                    {!guest && signedIn && myPkgsHere.length > 0 && (
                      <Field label={ts('fc.book.usePkg', 'Pay with a package')}>
                        {(p) => (
                          <SelectInput {...p} value={usePkg} onChange={(e) => setUsePkg(e.target.value)}>
                            <option value="">{ts('fc.book.payNormally', 'No, pay normally')}</option>
                            {myPkgsHere.map((m) => <option key={m._id} value={m._id}>{ts('fc.book.useSession', 'Use a session ({{n}} left)', { n: m.sessionsRemaining })}</option>)}
                          </SelectInput>
                        )}
                      </Field>
                    )}
                  </div>

                  {pkgs.length > 0 && (
                    <div className="mt-8">
                      <h2 className="m-0 mb-4 border-b border-gray-300 pb-3 text-lg font-semibold">{ts('fc.book.save', 'Save with a package')}</h2>
                      <ul className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
                        {pkgs.map((p) => (
                          <li key={p._id} className={`${CARD} flex flex-col gap-2 p-5`}>
                            <p className="m-0 text-base font-semibold"><bdi>{p.name}</bdi></p>
                            <p className="m-0 text-sm text-gray-500">{ts('fc.book.pkgInfo', '{{n}} sessions · valid {{d}} days', { n: p.sessionsCount, d: p.validityDays })}</p>
                            <p className="m-0 text-lg font-bold" style={{ color: t.colors.accent }}>{money(p.price, p.currency)}</p>
                            {signedIn && !guest
                              ? <PillButton full variant="outline" className="min-h-11" disabled={busy} onClick={() => void buyPackage(p)}>{pkgBuyLabel(p, ts('fc.book.buyCard', 'Buy by card'))}</PillButton>
                              : <Link to="/login" className="inline-flex min-h-11 items-center text-sm font-medium text-green-700">{ts('fc.book.signInBuy', 'Sign in to buy')}</Link>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            <aside className="col-span-12 lg:col-span-4" aria-label={ts('fc.book.summary', 'Your appointment')}>
              <div className={`${CARD} p-5 lg:sticky lg:top-24`}>
                <h2 className="m-0 mb-4 border-b border-gray-300 pb-3 text-lg font-semibold">{ts('fc.book.summary', 'Your appointment')}</h2>
                {!s && <p className="m-0 text-sm text-gray-500">{ts('fc.book.pickFirst', 'Pick a service to see your summary.')}</p>}
                {s && (
                  <div className="flex flex-col gap-3 text-sm">
                    <div className="flex items-start justify-between gap-3"><span className="font-semibold"><bdi>{s.name}</bdi></span><span>{money(s.price, s.currency)}</span></div>
                    <dl className="m-0 flex flex-col gap-1 text-gray-500">
                      <div className="flex justify-between gap-3"><dt>{ts('fc.book.day', 'Day')}</dt><dd className="m-0 text-gray-800">{date}</dd></div>
                      <div className="flex justify-between gap-3"><dt>{ts('fc.book.time', 'Time')}</dt><dd className="m-0 text-gray-800">{startTime || '—'}</dd></div>
                      {f.peopleFor(s) > 1 && <div className="flex justify-between gap-3"><dt>{ts('fc.book.people', 'People')}</dt><dd className="m-0 text-gray-800">{f.peopleFor(s)}</dd></div>}
                    </dl>
                    {(s.addons ?? []).filter((a) => addonIds.includes(a.id ?? '')).map((a) => (
                      <div key={a.id} className="flex justify-between gap-3 text-gray-500"><span><bdi>{a.name}</bdi></span><span>+{money(a.price, s.currency)}</span></div>
                    ))}
                    <div className="flex items-center justify-between gap-3 border-t border-gray-200 pt-3 text-base font-bold"><span>{ts('fc.book.total', 'Total')}</span><span>{usePkg ? ts('fc.book.pkgFree', '1 session') : money(totalFor(s), s.currency)}</span></div>
                    <p className="m-0 text-gray-500">{usePkg ? ts('fc.book.pkgNote', 'This uses one session from your package. Nothing more to pay.')
                      : s.paymentMode === 'pay_later' ? ts('fc.book.payLater', 'You pay {{amount}} at the appointment.', { amount: money(totalFor(s), s.currency) })
                        : (s.depositPercent ?? 0) > 0 ? ts('fc.book.deposit', 'You pay {{amount}} (a {{pct}}% deposit now, the rest at the appointment).', { amount: money(totalFor(s), s.currency), pct: s.depositPercent ?? 0 })
                          : ts('fc.book.payNow', 'You pay {{amount}} by card now.', { amount: money(totalFor(s), s.currency) })}</p>
                    <ExtraServicesPicker flow={f} s={s} />
<ServiceReviews storeId={f.storeId} serviceId={s._id} />
{f.showGuestForm(s) && (
                      <div className="flex flex-col gap-3">
                        {f.guestNameRule !== 'hidden' && <Field label={ts('fc.book.yourName', 'Your name')}>{(p) => <TextInput {...p} value={guestForm.name} onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} />}</Field>}
                        {f.guestPhoneRequired(s) && <Field label={ts('fc.book.addrPhone', 'Phone')}>{(p) => <TextInput {...p} type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>}
                        <Field label={ts('fc.book.yourEmail', 'Your email')}>{(p) => <TextInput {...p} type="email" value={guestForm.email} onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })} />}</Field>
                      </div>
                    )}
                    {s.cancellationPolicy && (
                      <label className="flex cursor-pointer items-start gap-2 text-gray-600">
                        <input type="checkbox" className="mt-1 size-4 accent-green-600" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
                        <span>{ts('fc.book.policy', 'I accept the cancellation policy:')} <bdi>{s.cancellationPolicy}</bdi></span>
                      </label>
                    )}
                    {needSignIn
                      ? <p className="m-0"><Link to="/login" className="font-medium text-green-700">{ts('fc.book.signIn', 'Sign in')}</Link> {s.paymentMode === 'pay_later' ? ts('bk.sign_in_book', 'to book this time.') : ts('fc.book.signInPay', 'to pay by card and book this time.')}</p>
                      : <PillButton type="submit" full className="min-h-11" loading={busy} disabled={!startTime}>{busy ? ts('fc.book.booking', 'Booking…') : ts('fc.book.submit', 'Book appointment')}</PillButton>}
                  </div>
                )}
              </div>
            </aside>
          </form>
        )}

        <FreshcartMyBookings flow={f} />
      </div>
    </main>
  );
}
