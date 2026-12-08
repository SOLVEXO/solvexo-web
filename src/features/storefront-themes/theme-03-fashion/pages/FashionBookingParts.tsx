import { IntakeFileField } from '@/components/comman/bookings/IntakeFileField';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ts } from '@/utils/tStatic';
import { ExtraServicesPicker } from '@/components/comman/bookings/ExtraServicesPicker';
import { ServiceReviews } from '@/components/comman/bookings/ServiceReviews';
import type { LocationType, PublicBookableService } from '@/api/services/bookings';
import { ReschedulePicker } from '@/components/comman/bookings/ReschedulePicker';
import { fashionTheme as t } from '../theme.config';
import { LOCATION_LABEL, money, pkgBuyLabel } from '../../core/booking/bookingUi';
import type { BookingFlow } from '../../core/booking/useBookingFlow';
import { activeLocale } from '../../core/locale';
import { PillButton, SelectInput, StatusPill, TextArea, TextInput } from '../ui/primitives';

const muted = { color: t.colors.inkMuted } as const;
const hair = `1px solid ${t.colors.border}`;

/** Label that accepts seller text (wrapped in bdi by the caller) and ties itself to the control it holds. */
export function Lab({ label, children }: { label: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children(id)}
    </div>
  );
}

/** "01 / Service" editorial step heading with a hairline above it. */
export function StepHeading({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="mb-5 flex items-baseline gap-4 pt-5" style={{ borderTop: `1px solid ${t.colors.ink}` }}>
      <span dir="ltr" className="text-[12px] font-medium tracking-[0.22em]" style={{ color: t.colors.accent }}>{String(n).padStart(2, '0')}</span>
      <div className="min-w-0">
        <h2 className="m-0 text-[clamp(22px,2.4vw,30px)] leading-[1.15] tracking-[-0.015em]" style={{ fontFamily: t.fonts.display, fontWeight: t.headingWeight }}>{title}</h2>
        {hint && <p className="m-0 mt-1 text-sm" style={muted}>{hint}</p>}
      </div>
    </div>
  );
}

/** Step 3: everything the visitor fills in after the time is chosen. */
export function DetailsFields({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  const { address, setAddress, locationType, setLocationType, party, setParty, addonIds, setAddonIds, answers, setAnswers, phone, setPhone, repeatWeeks, setRepeatWeeks, note, setNote, myPkgs, usePkg, setUsePkg, signedIn, guest, guestForm, setGuestForm, accept, setAccept, showGuestForm, guestPhoneRequired, guestNameRule } = flow;
  const ownPkgs = myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active');
  const setAns = (id: string, v: string) => setAnswers({ ...answers, [id]: v });
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {s.locationTypes.length > 1 && (
        <Lab label={ts('bk.where', 'Where')}>{(id) => (
          <SelectInput id={id} value={locationType} onChange={(e) => setLocationType(e.target.value as LocationType)}>
            {s.locationTypes.map((l) => <option key={l} value={l}>{LOCATION_LABEL[l]}</option>)}
          </SelectInput>
        )}</Lab>
      )}
      {locationType === 'in_person' && s.inPersonAddress && <p className="m-0 self-end text-sm" style={muted}><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
      {locationType === 'customer_address' && (
        <div className="grid grid-cols-1 gap-3 md:col-span-2 sm:grid-cols-3">
          <Lab label={ts('bk.address', 'Address')}>{(id) => <TextInput id={id} value={address.addressLine1} onChange={(e) => setAddress({ ...address, addressLine1: e.target.value })} />}</Lab>
          <Lab label={ts('bk.city', 'City')}>{(id) => <TextInput id={id} value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} />}</Lab>
          <Lab label={ts('bk.phone_short', 'Phone')}>{(id) => <TextInput id={id} type="tel" dir="auto" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} />}</Lab>
        </div>
      )}
      {(s.priceOptions?.length ?? 0) > 0 && (
<div className="flex flex-col gap-2 md:col-span-2">
{(s.priceOptions ?? []).map((o) => (
<Lab key={o.id} label={`${o.name} (${s.currency} ${o.price})`}>{(id) => <TextInput id={id} type="number" min={o.min} max={o.max} value={flow.qtyOf(s, o)} onChange={(e) => flow.setOptionQty(s, o.id ?? '', Number(e.target.value))} />}</Lab>
))}
</div>
)}
{!(s.priceOptions?.length) && (s.maxPartySize ?? 1) > 1 && (
        <Lab label={ts('bk.party', 'How many people (up to {{n}})', { n: s.maxPartySize })}>{(id) => (
          <TextInput id={id} type="number" min={1} max={s.maxPartySize} value={party} onChange={(e) => setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} />
        )}</Lab>
      )}
      {(s.addons?.length ?? 0) > 0 && (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
          <legend className="mb-2 text-sm font-medium">{ts('bk.extras', 'Extras')}</legend>
          <div className="flex flex-wrap gap-2">
            {s.addons?.map((a) => {
              const on = addonIds.includes(a.id ?? '');
              return (
                <label key={a.id} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-4 text-sm" style={{ borderRadius: t.buttonRadiusPx, border: `1px solid ${on ? t.colors.ink : t.colors.border}`, background: on ? t.colors.bgAlt : 'transparent' }}>
                  <input type="checkbox" checked={on} onChange={() => setAddonIds(on ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id ?? ''])} />
                  <bdi>{a.name}</bdi> <span style={muted}>+{money(a.price, s.currency)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {(s.personQuestions?.length ?? 0) > 0 && Array.from({ length: flow.peopleFor(s) }, (_, pi) => (
<fieldset key={pi} className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
<legend className="mb-1 p-0 text-[13px] font-semibold">{ts('bk.person', 'Person {{n}}', { n: pi + 1 })}</legend>
{(s.personQuestions ?? []).map((q) => (
<Lab key={q.id} label={<bdi>{q.label}{q.required ? ' *' : ''}</bdi>}>{(id) => (q.type === 'longtext' ? <TextArea id={id} rows={2} value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)} /> : q.type === 'choice' ? <SelectInput id={id} value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput> : q.type === 'yesno' ? <SelectInput id={id} value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></SelectInput> : <TextInput id={id} maxLength={300} value={flow.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => flow.setPersonAnswer(pi, q.id ?? '', e.target.value)} />)}</Lab>
))}
</fieldset>
))}
{s.questions?.map((q) => {
        const qid = q.id ?? '';
        const label = <bdi>{q.label}{q.required ? ' *' : ''}</bdi>;
        return (
          <div key={q.id} className={q.type === 'longtext' ? 'md:col-span-2' : ''}>
            <Lab label={label}>{(id) => q.type === 'longtext' ? <TextArea id={id} rows={2} value={answers[qid] ?? ''} onChange={(e) => setAns(qid, e.target.value)} />
              : q.type === 'choice' ? <SelectInput id={id} value={answers[qid] ?? ''} onChange={(e) => setAns(qid, e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput>
              : q.type === 'file' ? <IntakeFileField storeId={flow.storeId} value={answers[qid] ?? ''} onChange={(v) => setAns(qid, v)} />
              : q.type === 'yesno' ? <SelectInput id={id} value={answers[qid] ?? ''} onChange={(e) => setAns(qid, e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></SelectInput>
              : <TextInput id={id} maxLength={300} value={answers[qid] ?? ''} onChange={(e) => setAns(qid, e.target.value)} />}</Lab>
          </div>
        );
      })}
      {!guestPhoneRequired(s) && <Lab label={ts('bk.phone_reminders', 'Phone (optional, for reminders)')}>{(id) => <TextInput id={id} type="tel" dir="auto" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />}</Lab>}
      {s.paymentMode === 'pay_later' && !usePkg && s.bookingMode !== 'departures' && (
        <Lab label={ts('bk.repeat', 'Repeat')}>{(id) => (
          <SelectInput id={id} value={repeatWeeks} onChange={(e) => setRepeatWeeks(Number(e.target.value))}>
            <option value={0}>{ts('bk.once', 'Just this once')}</option>
            {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{ts('bk.every_week', 'Same time every week for {{n}} weeks', { n })}</option>)}
          </SelectInput>
        )}</Lab>
      )}
      {!guest && signedIn && ownPkgs.length > 0 && (
        <Lab label={ts('bk.use_package', 'Pay with a package')}>{(id) => (
          <SelectInput id={id} value={usePkg} onChange={(e) => setUsePkg(e.target.value)}>
            <option value="">{ts('bk.pay_normally', 'No, pay normally')}</option>
            {ownPkgs.map((p) => <option key={p._id} value={p._id}>{ts('bk.use_session', 'Use a session')} ({p.sessionsRemaining} {ts('bk.left', 'left')})</option>)}
          </SelectInput>
        )}</Lab>
      )}
      <div className="md:col-span-2"><Lab label={ts('bk.note', 'Note (optional)')}>{(id) => <TextArea id={id} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />}</Lab></div>
      <ExtraServicesPicker flow={flow} s={s} />
<ServiceReviews storeId={flow.storeId} serviceId={s._id} />
{showGuestForm(s) && (
        <div className="grid grid-cols-1 gap-3 md:col-span-2 sm:grid-cols-2">
          {guestNameRule !== 'hidden' && <Lab label={ts('bk.your_name', 'Your name')}>{(id) => <TextInput id={id} autoComplete="name" required={guestNameRule === 'required'} value={guestForm.name} onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })} />}</Lab>}
          {guestPhoneRequired(s) && <Lab label={ts('bk.phone_short', 'Phone')}>{(id) => <TextInput id={id} type="tel" dir="auto" autoComplete="tel" maxLength={30} required value={phone} onChange={(e) => setPhone(e.target.value)} />}</Lab>}
          <Lab label={ts('bk.your_email', 'Your email')}>{(id) => <TextInput id={id} type="email" dir="auto" autoComplete="email" value={guestForm.email} onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })} />}</Lab>
        </div>
      )}
      {s.cancellationPolicy && (
        <label className="flex items-start gap-3 text-sm md:col-span-2" style={{ padding: 16, borderRadius: 16, background: t.colors.bgAlt }}>
          <input type="checkbox" className="mt-1" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
          <span>{ts('bk.accept_policy', 'I accept the cancellation policy:')} <bdi>{s.cancellationPolicy}</bdi></span>
        </label>
      )}
    </div>
  );
}

/** Packages the visitor can buy for the chosen service. */
export function PackagesStrip({ flow }: { flow: BookingFlow }) {
  const { pkgs, signedIn, guest, busy } = flow;
  if (pkgs.length === 0) return null;
  return (
    <div className="mt-8">
      <p className="m-0 mb-3 text-sm font-medium">{ts('bk.save_package', 'Save with a package')}</p>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
        {pkgs.map((p) => (
          <li key={p._id} className="flex flex-col justify-between gap-3 p-4" style={{ borderRadius: 20, border: hair }}>
            <div>
              <p className="m-0 text-base font-medium" style={{ fontFamily: t.fonts.display }}><bdi>{p.name}</bdi></p>
              <p className="m-0 mt-1 text-[13px]" style={muted}>{p.sessionsCount} {ts('bk.sessions', 'sessions')} · {ts('bk.valid', 'valid')} {p.validityDays} {ts('bk.days', 'days')}</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-lg">{money(p.price, p.currency)}</span>
              {signedIn && !guest
                ? <PillButton variant="outline" disabled={busy} onClick={() => void flow.buyPackage(p)} style={{ height: 44 }}>{pkgBuyLabel(p, ts('bk.buy_card', 'Buy by card'))}</PillButton>
                : <Link to="/login" className="text-sm underline">{ts('bk.sign_in_buy', 'Sign in to buy')}</Link>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Your bookings" ledger with change-time and cancel. */
export function MyBookings({ flow }: { flow: BookingFlow }) {
  const { signedIn, mine, moving, setMoving, movePick, setMovePick, storeId, doMove, cancel } = flow;
  if (!signedIn || mine.length === 0) return null;
  return (
    <section aria-label={ts('bk.your_bookings', 'Your bookings')} className="mt-16">
      <StepHeading n={4} title={ts('bk.your_bookings', 'Your bookings')} />
      <ul className="m-0 flex list-none flex-col p-0">
        {mine.map((b) => {
          const live = ['confirmed', 'pending_payment'].includes(b.status);
          return (
            <li key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-4" style={{ borderBottom: hair }}>
              <div className="min-w-0">
                <p className="m-0 text-lg" style={{ fontFamily: t.fonts.display }}><bdi>{b.service?.name ?? ts('bk.service', 'Service')}</bdi></p>
                <p className="m-0 mt-1 text-sm" style={muted}><bdi>{new Date(b.date).toLocaleDateString(activeLocale())} · {b.startTime}</bdi>
                  {b.meetingLink && b.status === 'confirmed' && <> · <a href={b.meetingLink} target="_blank" rel="noopener noreferrer nofollow" className="underline">{ts('bk.join_call', 'Join call')}</a></>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone={b.status === 'confirmed' ? 'good' : b.status.startsWith('cancel') ? 'bad' : 'neutral'}>{b.status.replace(/_/g, ' ')}</StatusPill>
                {live && b.serviceId && !b.departureId && <PillButton variant="outline" style={{ height: 44 }} aria-expanded={moving?._id === b._id} onClick={() => { setMoving(moving?._id === b._id ? null : b); setMovePick(null); }}>{ts('bk.change_time', 'Change time')}</PillButton>}
                {live && <PillButton variant="ghost" style={{ height: 44 }} onClick={() => void cancel(b._id)}>{ts('bk.cancel', 'Cancel')}</PillButton>}
              </div>
              {moving?._id === b._id && b.serviceId && (
                <div className="w-full p-5" style={{ borderRadius: 20, background: t.colors.bgAlt }}>
                  <ReschedulePicker storeId={storeId} serviceId={b.serviceId} onChange={setMovePick} />
                  <div className="mt-4"><PillButton disabled={!movePick} onClick={() => void doMove(b)}>{ts('bk.move_appt', 'Move my appointment')}</PillButton></div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
