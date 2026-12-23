import { ServicePhotos } from '../../core/booking/ServicePhotos';
import { slotText } from '@/api/services/bookings';
/* eslint-disable jsx-a11y/label-has-associated-control -- checkbox labels nest the input and the text */
import { IntakeFileField } from '@/components/comman/bookings/IntakeFileField';
import { Link } from 'react-router-dom';
import { Clock, MapPin } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { ExtraServicesPicker } from '@/components/comman/bookings/ExtraServicesPicker';
import { ServiceReviews } from '@/components/comman/bookings/ServiceReviews';
import type { LocationType } from '@/api/services/bookings';
import { AddToCalendar, ManageBookingPanel } from '@/components/comman/bookings/ManageBookingPanel';
import { RentalsSection } from '@/components/comman/bookings/RentalsSection';
import { useBookingFlow } from '../../core/booking/useBookingFlow';
import { DepartureList } from '../../core/booking/DepartureList';
import { LOCATION_LABEL, money, pkgBuyLabel } from '../../core/booking/bookingUi';
import { useStorefrontSeo } from '../../core/hooks/useStorefrontSeo';
import { ledupTheme as t } from '../theme.config';
import { EmptyState, ErrorState, Field, Notice, Page, PageTitle, PillButton, SelectInput, SkeletonBlock, TextArea, TextInput } from '../ui/ledupForm';
import { DayStrip, MyBookings, SoftPill, Step } from './LedupBookingParts';

const INK = '#4b423b';
const card = 'rounded-[28px] bg-white p-6 sm:rounded-[50px] sm:p-10';
const cardShadow = { boxShadow: '0 8px 40px rgba(75,66,59,.06)' };

export function LedupBookingsPage() {
  useStorefrontSeo({ title: ts('book.title', 'Book an appointment') });
  const f = useBookingFlow();
  const {
    guest, signedIn, guestForm, setGuestForm, pkgs, myPkgs, usePkg, setUsePkg, services, loadError, picked, date, setDate, slots, setSlots,
    manageToken, providers, providerId, setProviderId, booked, slotError, startTime, setStartTime, locationType, setLocationType, address, setAddress,
    note, setNote, answers, setAnswers, accept, setAccept, party, setParty, addonIds, setAddonIds, phone, setPhone, repeatWeeks, setRepeatWeeks,
    waitMsg, busy, message, choose, buyPackage, joinWaitlist, book, totalFor,
  } = f;
  const s = picked;
  const usablePkgs = s ? myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active') : [];
  const setAnswer = (id: string, v: string) => setAnswers({ ...answers, [id]: v });
  const priceLine = !s ? '' : usePkg ? ts('book.usesPackage', 'This uses one session from your package. Nothing more to pay.')
    : s.paymentMode === 'pay_later' ? `${ts('book.payAt', 'You pay at the appointment')}: ${money(totalFor(s), s.currency)}`
    : (s.depositPercent ?? 0) > 0 ? `${ts('book.payNow', 'Pay now')}: ${money(totalFor(s), s.currency)} (${s.depositPercent}% ${ts('book.deposit', 'deposit, the rest at the appointment')})`
    : `${ts('book.payNow', 'Pay now')}: ${money(totalFor(s), s.currency)}`;
  const needsLogin = (guest || !signedIn) && !!s && f.mustSignIn(s);

  return (
    <Page wide>
      <PageTitle>{ts('book.title', 'Book an appointment')}</PageTitle>
      <RentalsSection flow={f} />
      {manageToken && <div className={`${card} mb-6`} style={{ ...cardShadow, color: INK }}><ManageBookingPanel token={manageToken} /></div>}
      <div aria-live="polite">
        {message && <div className="mb-6"><Notice tone={message.ok ? 'success' : 'error'}>{message.text}</Notice></div>}
      </div>
      {booked && (
        <div className="mb-6 rounded-[28px] p-6" style={{ background: '#f4f3f2', color: INK }}>
          <p className="m-0 mb-3 text-sm font-medium">{ts('book.addCalendar', 'Add it to your calendar')}</p>
          <AddToCalendar event={booked.event} uid={booked.id} />
        </div>
      )}
      {loadError && <ErrorState message={loadError} onRetry={() => window.location.reload()} />}
      {services === null && <SkeletonBlock h={120} rows={3} />}
      {services?.length === 0 && !loadError && <EmptyState title={ts('book.none', 'There are no services to book right now.')} />}

      {services && services.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <form id="ledup-book-form" onSubmit={book} className={`${card} flex flex-col gap-10`} style={{ ...cardShadow, color: INK }}>
            <Step n={1} title={ts('book.chooseService', 'Choose a service')}>
              <div role="radiogroup" aria-label={ts('book.chooseService', 'Choose a service')} className="flex flex-col gap-3">
                {services.map((x) => {
                  const on = s?._id === x._id;
                  return (
                    <button key={x._id} type="button" role="radio" aria-checked={on} onClick={() => choose(x)}
                      className="flex min-h-14 w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-[28px] border px-6 py-4 text-start"
                      style={{ background: on ? '#f4f3f2' : '#fff', borderColor: on ? INK : '#ebe8e5', color: INK }}>
                      <span className="min-w-0">
                        <span className="block text-base font-medium"><bdi>{x.name}</bdi></span>
                        {x.description && <span className="mt-1 block text-sm font-light" style={{ color: t.colors.inkMuted }}><bdi>{x.description}</bdi></span>}
                        <span className="mt-1 flex items-center gap-1.5 text-[13px] font-light" style={{ color: t.colors.inkMuted }}><Clock size={13} aria-hidden /> {x.durationMinutes} {ts('book.min', 'min')} · {x.locationTypes.map((l) => LOCATION_LABEL[l]).join(', ')}</span>
                      </span>
                      <span className="text-lg font-light">{money(x.price, x.currency)}</span>
                    </button>
                  );
                })}
              </div>
            </Step>

            {s && (
              <>
                <ServicePhotos images={s.images} name={s.name} radius={24} className="mb-6" />
                <Step n={2}title={ts('book.pickTime', 'Pick a day and time')}>
                  {providers.length > 0 && (
                    <Field label={ts('book.with', 'With')}>{(p) => (
                      <SelectInput {...p} value={providerId} onChange={(e) => { setProviderId(e.target.value); setStartTime(''); setSlots(null); }}>
                        <option value="">{ts('book.anyone', 'Anyone who is free')}</option>
                        {providers.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
                      </SelectInput>
                    )}</Field>
                  )}
                  {picked.bookingMode === 'departures' && <DepartureList flow={f} optionStyle={(on) => ({ borderRadius: 24, border: `1px solid ${on ? '#4B423B' : '#ebe8e5'}`, background: on ? '#4B423B' : '#f7f6f5', color: on ? '#fff' : '#4B423B', fontFamily: t.fonts.body })} />}
                  {picked.bookingMode !== 'departures' && (
                  <DayStrip date={date} onPick={(d) => { setDate(d); setStartTime(''); setSlots(null); }} />
                  )}
                  {picked.bookingMode !== 'departures' && (
                  <div>
                    <p className="m-0 mb-3 text-sm">{ts('book.freeTimes', 'Free times')}</p>
                    <div aria-live="polite">
                      {slots === null && !slotError && <SkeletonBlock h={44} />}
                      {slotError && <p role="alert" className="m-0 text-sm" style={{ color: t.colors.danger }}>{slotError}</p>}
                    </div>
                    {slots?.length === 0 && !slotError && (
                      <div className="flex flex-col items-start gap-3 rounded-[24px] p-5" style={{ background: '#f7f6f5' }}>
                        <p className="m-0 text-sm font-light">{ts('book.noTimes', 'No free times on this day. Try another day, or ask us to tell you when one opens.')}</p>
                        <PillButton variant="outline" onClick={() => void joinWaitlist()}>{ts('book.notify', 'Notify me if a time opens')}</PillButton>
                        {waitMsg && <p role="status" className="m-0 text-sm">{waitMsg}</p>}
                      </div>
                    )}
                    <div role="radiogroup" aria-label={ts('book.freeTimes', 'Free times')} className="flex flex-wrap gap-2">
                      {slots?.map((sl) => <SoftPill key={sl.startTime} on={startTime === sl.startTime} onClick={() => setStartTime(sl.startTime)}>{slotText(sl, (n) => ts('bkx.seats_left', '{{n}} left', { n }))}</SoftPill>)}
                    </div>
                  </div>
                  )}
                </Step>

                <Step n={3} title={ts('book.details', 'Your details')}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {s.locationTypes.length > 1 && (
                      <Field label={ts('book.where', 'Where')}>{(p) => (
                        <SelectInput {...p} value={locationType} onChange={(e) => setLocationType(e.target.value as LocationType)}>
                          {s.locationTypes.map((l) => <option key={l} value={l}>{LOCATION_LABEL[l]}</option>)}
                        </SelectInput>
                      )}</Field>
                    )}
                    {(s.priceOptions?.length ?? 0) > 0 && (
<div className="flex flex-col gap-2 md:col-span-2">
{(s.priceOptions ?? []).map((o) => (
<Field key={o.id} label={`${o.name} (${s.currency} ${o.price})`}>{(p) => <TextInput {...p} type="number" min={o.min} max={o.max} value={f.qtyOf(s, o)} onChange={(e) => f.setOptionQty(s, o.id ?? '', Number(e.target.value))} />}</Field>
))}
</div>
)}
{!(s.priceOptions?.length) && (s.maxPartySize ?? 1) > 1 && (
                      <Field label={`${ts('book.party', 'How many people')} (${ts('book.upTo', 'up to')} ${s.maxPartySize})`}>{(p) => (
                        <TextInput {...p} type="number" min={1} max={s.maxPartySize} value={party} onChange={(e) => setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} />
                      )}</Field>
                    )}
                  </div>
                  {locationType === 'in_person' && s.inPersonAddress && <p className="m-0 flex items-center gap-2 text-sm font-light"><MapPin size={16} aria-hidden /><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
                  {locationType === 'customer_address' && (
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label={ts('book.address', 'Address')} required>{(p) => <TextInput {...p} value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} />}</Field>
                      <Field label={ts('book.city', 'City')} required>{(p) => <TextInput {...p} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />}</Field>
                      <Field label={ts('book.phone', 'Phone')} required>{(p) => <TextInput {...p} type="tel" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />}</Field>
                    </div>
                  )}
                  {(s.addons?.length ?? 0) > 0 && (
                    <fieldset className="m-0 flex flex-col gap-2 rounded-[24px] border-0 p-5" style={{ background: '#f7f6f5' }}>
                      <legend className="px-0 text-sm font-medium">{ts('book.extras', 'Extras')}</legend>
                      {s.addons?.map((a) => (
                        <label key={a.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                          <input type="checkbox" className="size-5" checked={addonIds.includes(a.id ?? '')} onChange={() => setAddonIds(addonIds.includes(a.id ?? '') ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id ?? ''])} />
                          <span><bdi>{a.name}</bdi> <span style={{ color: t.colors.inkMuted }}>(+{money(a.price, s.currency)})</span></span>
                        </label>
                      ))}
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
                      <Field key={id} label={label}>{(p) => (
                        q.type === 'longtext' ? <TextArea {...p} rows={2} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)} />
                          : q.type === 'choice' ? <SelectInput {...p} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)}><option value="">{ts('book.choose', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput>
                          : q.type === 'file' ? <IntakeFileField storeId={f.storeId} value={answers[id] ?? ''} onChange={(v) => setAnswer(id, v)} />
                          : q.type === 'yesno' ? <SelectInput {...p} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)}><option value="">{ts('book.choose', 'Choose…')}</option><option value="Yes">{ts('book.yes', 'Yes')}</option><option value="No">{ts('book.no', 'No')}</option></SelectInput>
                          : <TextInput {...p} maxLength={300} value={answers[id] ?? ''} onChange={(e) => setAnswer(id, e.target.value)} />
                      )}</Field>
                    );
                  })}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {!f.guestPhoneRequired(s) && <Field label={ts('book.phoneOpt', 'Phone (optional, for reminders)')}>{(p) => <TextInput {...p} type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>}
                    {s.paymentMode === 'pay_later' && !usePkg && s.bookingMode !== 'departures' && (
                      <Field label={ts('book.repeat', 'Repeat')}>{(p) => (
                        <SelectInput {...p} value={repeatWeeks} onChange={(e) => setRepeatWeeks(Number(e.target.value))}>
                          <option value={0}>{ts('book.once', 'Just this once')}</option>
                          {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{`${ts('book.everyWeek', 'Same time every week for')} ${n} ${ts('book.weeks', 'weeks')}`}</option>)}
                        </SelectInput>
                      )}</Field>
                    )}
                  </div>
                  <ExtraServicesPicker flow={f} s={s} />
<ServiceReviews storeId={f.storeId} serviceId={s._id} />
{f.showGuestForm(s) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {f.guestNameRule !== 'hidden' && <Field label={ts('book.yourName', 'Your name')} required={f.guestNameRule === 'required'}>{(p) => <TextInput {...p} value={guestForm.name} onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} />}</Field>}
                      {f.guestPhoneRequired(s) && <Field label={ts('book.phone', 'Phone')} required>{(p) => <TextInput {...p} type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>}
                      <Field label={ts('book.yourEmail', 'Your email')} required>{(p) => <TextInput {...p} type="email" value={guestForm.email} onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })} />}</Field>
                    </div>
                  )}
                  <Field label={ts('book.note', 'Note (optional)')}>{(p) => <TextArea {...p} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
                  {usablePkgs.length > 0 && !guest && signedIn && (
                    <Field label={ts('book.payPackage', 'Pay with a package')}>{(p) => (
                      <SelectInput {...p} value={usePkg} onChange={(e) => setUsePkg(e.target.value)}>
                        <option value="">{ts('book.payNormally', 'No, pay normally')}</option>
                        {usablePkgs.map((x) => <option key={x._id} value={x._id}>{`${ts('book.useSession', 'Use a session')} (${x.sessionsRemaining} ${ts('book.left', 'left')})`}</option>)}
                      </SelectInput>
                    )}</Field>
                  )}
                  {s.cancellationPolicy && (
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
                      <input type="checkbox" className="mt-0.5 size-5" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
                      <span>{ts('book.acceptPolicy', 'I accept the cancellation policy:')} <bdi>{s.cancellationPolicy}</bdi></span>
                    </label>
                  )}
                </Step>
              </>
            )}
            {!s && <p className="m-0 text-sm font-light" style={{ color: t.colors.inkMuted }}>{ts('book.pickFirst', 'Pick a service to see free times.')}</p>}
          </form>

          {s && (
            <aside aria-label={ts('book.summary', 'Summary')} className="flex flex-col gap-4 lg:sticky lg:top-24">
              <div className="rounded-[28px] p-6 sm:rounded-[40px] sm:p-8" style={{ background: '#f4f3f2', color: INK }}>
                <h2 className="m-0 mb-4 text-[20px] font-light" style={{ fontFamily: t.fonts.display }}>{ts('book.summary', 'Summary')}</h2>
                <dl className="m-0 flex flex-col gap-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="font-light">{ts('book.service', 'Service')}</dt><dd className="m-0 text-end"><bdi>{s.name}</bdi></dd></div>
                  <div className="flex justify-between gap-3"><dt className="font-light">{ts('book.day', 'Day')}</dt><dd className="m-0">{date}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="font-light">{ts('book.time', 'Time')}</dt><dd className="m-0">{startTime || '—'}</dd></div>
                </dl>
                <p className="m-0 mt-4 border-t pt-4 text-sm" style={{ borderColor: '#4b423b22' }}>{priceLine}</p>
                <div className="mt-5">
                  {needsLogin
                    ? <p className="m-0 text-sm"><Link to="/login" className="underline">{ts('book.signIn', 'Sign in')}</Link> {s.paymentMode === 'pay_later' ? ts('bk.sign_in_book', 'to book this time.') : ts('book.signInToPay', 'to pay by card and book this time.')}</p>
                    : <PillButton type="submit" full loading={busy} disabled={!startTime} form="ledup-book-form">{busy ? ts('book.booking', 'Booking…') : ts('book.bookThis', 'Book this time')}</PillButton>}
                </div>
              </div>
              {pkgs.length > 0 && (
                <div className="rounded-[28px] bg-white p-6 sm:rounded-[40px]" style={{ ...cardShadow, color: INK }}>
                  <h3 className="m-0 mb-3 text-base font-medium">{ts('book.savePackage', 'Save with a package')}</h3>
                  <ul className="m-0 flex list-none flex-col gap-3 p-0">
                    {pkgs.map((p) => (
                      <li key={p._id} className="flex flex-col gap-2 rounded-[20px] p-4 text-sm" style={{ background: '#f7f6f5' }}>
                        <span><bdi>{p.name}</bdi> · {p.sessionsCount} {ts('book.sessions', 'sessions')} · {money(p.price, p.currency)} · {ts('book.valid', 'valid')} {p.validityDays} {ts('book.days', 'days')}</span>
                        {signedIn && !guest
                          ? <PillButton variant="outline" disabled={busy} onClick={() => void buyPackage(p)}>{pkgBuyLabel(p, ts('book.buyCard', 'Buy by card'))}</PillButton>
                          : <Link to="/login" className="underline">{ts('book.signInBuy', 'Sign in to buy')}</Link>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          )}
        </div>
      )}
      {signedIn && <MyBookings flow={f} />}
    </Page>
  );
}
