import { slotText } from '@/api/services/bookings';
/* eslint-disable react-refresh/only-export-components -- shares the mono style and the location labels with the page file */
import { IntakeFileField } from '@/components/comman/bookings/IntakeFileField';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LocationType, PublicBookableService } from '@/api/services/bookings';
import { ts } from '@/utils/tStatic';
import { ExtraServicesPicker } from '@/components/comman/bookings/ExtraServicesPicker';
import { ServiceReviews } from '@/components/comman/bookings/ServiceReviews';
import { techTheme as t } from '../theme.config';
import type { BookingFlow } from '../../core/booking/useBookingFlow';
import { LOCATION_LABEL, money, todayIso, pkgBuyLabel } from '../../core/booking/bookingUi';
import { DepartureList } from '../../core/booking/DepartureList';
import { Field, Notice, PillButton, SelectInput, TextArea, TextInput } from '../ui/techForm';

export const MONO = { fontFamily: `ui-monospace, 'SF Mono', Menlo, Consolas, monospace`, fontVariantNumeric: 'tabular-nums' } as const;
const muted = { color: t.colors.inkMuted } as const;
const FSI = String.fromCharCode(0x2068);
const PDI = String.fromCharCode(0x2069);

export const locLabel = (l: LocationType) => (l === 'virtual' ? ts('bk.loc_virtual', 'Online') : l === 'in_person' ? ts('bk.loc_store', 'At the store') : l === 'customer_address' ? ts('bk.loc_address', 'At your address') : LOCATION_LABEL[l]);

/** A numbered block of the configuration console: mono step number + uppercase label + hairline. */
function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
      <legend className="mb-1 flex w-full items-center gap-2 p-0 text-[11px] font-bold uppercase" style={{ letterSpacing: '.08em', color: t.colors.inkMuted }}>
        <span style={{ ...MONO, color: t.colors.accent }}>{n}</span><span>{title}</span>
        <span aria-hidden className="h-px flex-1" style={{ background: t.colors.border }} />
      </legend>
      {children}
    </fieldset>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2 text-[13px]" style={{ borderBottom: `1px dashed ${t.colors.border}` }}>
      <dt style={muted}>{k}</dt><dd className="m-0 text-end font-semibold" style={MONO}>{v}</dd>
    </div>
  );
}

/** The right-hand "configure your slot" console for the service the visitor chose. */
export function TechBookingForm({ flow, s }: { flow: BookingFlow; s: PublicBookableService }) {
  const f = flow;
  const setAns = (id: string, v: string) => f.setAnswers({ ...f.answers, [id]: v });
  const usable = f.myPkgs.filter((p) => p.serviceId === s._id && p.sessionsRemaining > 0 && p.status === 'active');
  const cardOnly = s.paymentMode !== 'pay_later';
  const total = money(f.totalFor(s), s.currency);
  const slot = f.startTime || '—';
  const payNote = f.usePkg ? ts('bk.pay_pkg', 'This uses one session from your package. Nothing more to pay.')
    : !cardOnly ? ts('bk.pay_later', 'You pay {{amount}} at the appointment.', { amount: total })
    : (s.depositPercent ?? 0) > 0 ? ts('bk.pay_deposit', 'You pay {{amount}} ({{pct}}% deposit now, the rest at the appointment).', { amount: total, pct: s.depositPercent })
    : ts('bk.pay_card', 'You pay {{amount}} by card now.', { amount: total });

  return (
    <form onSubmit={f.book} className="flex flex-col gap-6">
      <Step n="01" title={ts('bk.step_when', 'Day and person')}>
        {f.providers.length > 0 && (
          <Field label={ts('bk.with', 'With')}>{(p) => (
            <SelectInput {...p} value={f.providerId} onChange={(e) => { f.setProviderId(e.target.value); f.setStartTime(''); f.setSlots(null); }}>
              <option value="">{ts('bk.anyone', 'Anyone who is free')}</option>
              {f.providers.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
            </SelectInput>
          )}</Field>
        )}
        {s.bookingMode === 'departures' ? <DepartureList flow={f} optionStyle={(on) => ({ borderRadius: t.fieldRadiusPx, border: `1px solid ${on ? t.colors.accent : t.colors.borderStrong}`, background: on ? t.colors.accent : t.colors.bg, color: on ? t.colors.accentInk : t.colors.ink })} /> : <Field label={ts('bk.day', 'Day')}>{(p) => <TextInput {...p} type="date" min={todayIso()} value={f.date} onChange={(e) => { f.setDate(e.target.value); f.setStartTime(''); f.setSlots(null); }} style={MONO} />}</Field>}
      </Step>

      {s.bookingMode !== 'departures' && (
      <Step n="02" title={ts('bk.step_time', 'Free times')}>
        {f.slots === null && <div aria-busy="true" className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))' }}>{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-11 animate-pulse" style={{ background: t.colors.bgAlt, borderRadius: t.fieldRadiusPx }} />)}</div>}
        {f.slotError && <Notice tone="error">{f.slotError}</Notice>}
        {f.slots?.length === 0 && !f.slotError && (
          <div className="flex flex-col items-start gap-3">
            <p className="m-0 text-sm" style={muted}>{ts('bk.no_slots', 'No free times on this day. Try another day, or ask us to tell you when one opens.')}</p>
            <PillButton variant="outline" onClick={() => void f.joinWaitlist()}>{ts('bk.notify', 'Notify me if a time opens')}</PillButton>
            {f.waitMsg && <p role="status" className="m-0 text-sm">{f.waitMsg}</p>}
          </div>
        )}
        <div className="grid gap-2" role="radiogroup" aria-label={ts('bk.step_time', 'Free times')} style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))' }}>
          {f.slots?.map((sl) => {
            const on = f.startTime === sl.startTime;
            return (
              <button key={sl.startTime} type="button" role="radio" aria-checked={on} onClick={() => f.setStartTime(sl.startTime)} className="min-h-11 text-[13px] font-semibold"
                style={{ ...MONO, borderRadius: t.fieldRadiusPx, cursor: 'pointer', border: `1px solid ${on ? t.colors.accent : t.colors.borderStrong}`, background: on ? t.colors.accent : t.colors.bg, color: on ? t.colors.accentInk : t.colors.ink }}>
                {slotText(sl, (n) => ts('bkx.seats_left', '{{n}} left', { n }))}
              </button>
            );
          })}
        </div>
      </Step>
      )}

      <Step n="03" title={ts('bk.step_details', 'Details')}>
        {s.locationTypes.length > 1 && (
          <Field label={ts('bk.where', 'Where')}>{(p) => <SelectInput {...p} value={f.locationType} onChange={(e) => f.setLocationType(e.target.value as LocationType)}>{s.locationTypes.map((l) => <option key={l} value={l}>{locLabel(l)}</option>)}</SelectInput>}</Field>
        )}
        {f.locationType === 'in_person' && s.inPersonAddress && <p className="m-0 text-sm" style={muted}><bdi>{s.inPersonAddress.addressLine1}, {s.inPersonAddress.city}</bdi></p>}
        {f.locationType === 'customer_address' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label={ts('bk.address', 'Address')} required>{(p) => <TextInput {...p} value={f.address.addressLine1} onChange={(e) => f.setAddress({ ...f.address, addressLine1: e.target.value })} />}</Field></div>
            <Field label={ts('bk.city', 'City')} required>{(p) => <TextInput {...p} value={f.address.city} onChange={(e) => f.setAddress({ ...f.address, city: e.target.value })} />}</Field>
            <Field label={ts('bk.phone_short', 'Phone')} required>{(p) => <TextInput {...p} type="tel" value={f.address.phone} onChange={(e) => f.setAddress({ ...f.address, phone: e.target.value })} />}</Field>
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
          <Field label={ts('bk.party', 'How many people (up to {{n}})', { n: s.maxPartySize })}>{(p) => <TextInput {...p} type="number" min={1} max={s.maxPartySize} value={f.party} style={MONO} onChange={(e) => f.setParty(Math.min(s.maxPartySize ?? 1, Math.max(1, Number(e.target.value) || 1)))} />}</Field>
        )}
        {(s.addons?.length ?? 0) > 0 && (
          <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
            <legend className="mb-1 p-0 text-[13px] font-semibold">{ts('bk.extras', 'Extras')}</legend>
            {s.addons?.map((a) => {
              const id = a.id ?? '';
              return (
                <label key={id} className="flex min-h-11 items-center gap-3 px-3 text-sm" style={{ border: `1px solid ${t.colors.border}`, borderRadius: t.fieldRadiusPx }}>
                  <input type="checkbox" checked={f.addonIds.includes(id)} onChange={() => f.setAddonIds(f.addonIds.includes(id) ? f.addonIds.filter((x) => x !== id) : [...f.addonIds, id])} />
                  <bdi className="flex-1">{a.name}</bdi><span style={MONO}>+{money(a.price, s.currency)}</span>
                </label>
              );
            })}
          </fieldset>
        )}
        {(s.personQuestions?.length ?? 0) > 0 && Array.from({ length: f.peopleFor(s) }, (_, pi) => (
<fieldset key={pi} className="m-0 flex flex-col gap-2 border-0 p-0 md:col-span-2">
<legend className="mb-1 p-0 text-[13px] font-semibold">{ts('bk.person', 'Person {{n}}', { n: pi + 1 })}</legend>
{(s.personQuestions ?? []).map((q) => (
<Field key={q.id} label={q.label} required={q.required}>{(p) => (q.type === 'longtext' ? <TextArea {...p} rows={2} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)} /> : q.type === 'choice' ? <SelectInput {...p} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput> : q.type === 'yesno' ? <SelectInput {...p} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)}><option value="">{ts('bk.choose_dots', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></SelectInput> : <TextInput {...p} maxLength={300} value={f.people[pi]?.[q.id ?? ''] ?? ''} onChange={(e) => f.setPersonAnswer(pi, q.id ?? '', e.target.value)} />)}</Field>
))}
</fieldset>
))}
{s.questions?.map((q) => {
          const id = q.id ?? '';
          const label = FSI + q.label + PDI; // seller text, isolated so it cannot flip the layout direction
          return (
            <Field key={id} label={label} required={q.required}>{(p) => (
              q.type === 'longtext' ? <TextArea {...p} rows={2} value={f.answers[id] ?? ''} onChange={(e) => setAns(id, e.target.value)} />
              : q.type === 'choice' ? <SelectInput {...p} value={f.answers[id] ?? ''} onChange={(e) => setAns(id, e.target.value)}><option value="">{ts('bk.choose', 'Choose…')}</option>{q.options.map((o) => <option key={o} value={o}>{o}</option>)}</SelectInput>
              : q.type === 'file' ? <IntakeFileField storeId={f.storeId} value={f.answers[id] ?? ''} onChange={(v) => setAns(id, v)} />
              : q.type === 'yesno' ? <SelectInput {...p} value={f.answers[id] ?? ''} onChange={(e) => setAns(id, e.target.value)}><option value="">{ts('bk.choose', 'Choose…')}</option><option value="Yes">{ts('bk.yes', 'Yes')}</option><option value="No">{ts('bk.no', 'No')}</option></SelectInput>
              : <TextInput {...p} maxLength={300} value={f.answers[id] ?? ''} onChange={(e) => setAns(id, e.target.value)} />
            )}</Field>
          );
        })}
        {!f.guestPhoneRequired(s) && <Field label={ts('bk.phone', 'Phone (optional, for reminders)')}>{(p) => <TextInput {...p} type="tel" maxLength={30} value={f.phone} onChange={(e) => f.setPhone(e.target.value)} />}</Field>}
        {!cardOnly && !f.usePkg && s.bookingMode !== 'departures' && (
          <Field label={ts('bk.repeat', 'Repeat')}>{(p) => (
            <SelectInput {...p} value={f.repeatWeeks} onChange={(e) => f.setRepeatWeeks(Number(e.target.value))}>
              <option value={0}>{ts('bk.once', 'Just this once')}</option>
              {[2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{ts('bk.weekly', 'Same time every week for {{n}} weeks', { n })}</option>)}
            </SelectInput>
          )}</Field>
        )}
        <Field label={ts('bk.note', 'Note (optional)')}>{(p) => <TextArea {...p} rows={2} maxLength={500} value={f.note} onChange={(e) => f.setNote(e.target.value)} />}</Field>
        {!f.guest && f.signedIn && usable.length > 0 && (
          <Field label={ts('bk.use_pkg', 'Pay with a package')}>{(p) => (
            <SelectInput {...p} value={f.usePkg} onChange={(e) => f.setUsePkg(e.target.value)}>
              <option value="">{ts('bk.pay_normally', 'No, pay normally')}</option>
              {usable.map((x) => <option key={x._id} value={x._id}>{ts('bk.use_session', 'Use a session ({{n}} left)', { n: x.sessionsRemaining })}</option>)}
            </SelectInput>
          )}</Field>
        )}
        <ExtraServicesPicker flow={f} s={s} />
<ServiceReviews storeId={f.storeId} serviceId={s._id} />
{f.showGuestForm(s) && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {f.guestNameRule !== 'hidden' && <Field label={ts('bk.your_name', 'Your name')} required={f.guestNameRule === 'required'}>{(p) => <TextInput {...p} value={f.guestForm.name} onChange={(e) => f.setGuestForm({ ...f.guestForm, name: e.target.value })} />}</Field>}
            {f.guestPhoneRequired(s) && <Field label={ts('bk.phone_short', 'Phone')} required>{(p) => <TextInput {...p} type="tel" maxLength={30} value={f.phone} onChange={(e) => f.setPhone(e.target.value)} />}</Field>}
            <Field label={ts('bk.your_email', 'Your email')} required>{(p) => <TextInput {...p} type="email" value={f.guestForm.email} onChange={(e) => f.setGuestForm({ ...f.guestForm, email: e.target.value })} />}</Field>
          </div>
        )}
        {s.cancellationPolicy && (
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={f.accept} onChange={(e) => f.setAccept(e.target.checked)} /><span>{ts('bk.accept', 'I accept the cancellation policy:')} <bdi>{s.cancellationPolicy}</bdi></span></label>
        )}
      </Step>

      <Step n="04" title={ts('bk.step_summary', 'Summary')}>
        <dl className="m-0">
          <Row k={ts('bk.s_service', 'Service')} v={<bdi>{s.name}</bdi>} />
          <Row k={ts('bk.s_when', 'When')} v={`${f.date} · ${slot}`} />
          <Row k={ts('bk.s_where', 'Where')} v={locLabel(f.locationType)} />
          {f.peopleFor(s) > 1 && <Row k={ts('bk.s_people', 'People')} v={f.peopleFor(s)} />}
          <Row k={ts('bk.s_total', 'Total')} v={f.usePkg ? ts('bk.s_package', '1 session') : total} />
        </dl>
        <p className="m-0 text-[13px]" style={muted}>{payNote}</p>
        {(f.guest || !f.signedIn) && f.mustSignIn(s)
          ? <p className="m-0 text-sm"><Link to="/login" style={{ color: t.colors.accent, fontWeight: 600 }}>{ts('bk.sign_in', 'Sign in')}</Link> {s.paymentMode === 'pay_later' ? ts('bk.sign_in_book', 'to book this time.') : ts('bk.sign_in_to_pay', 'to pay by card and book this time.')}</p>
          : <PillButton type="submit" full loading={f.busy} disabled={!f.startTime}>{f.busy ? ts('bk.booking', 'Booking…') : ts('bk.book', 'Book this time')}</PillButton>}
      </Step>

      {f.pkgs.length > 0 && (
        <Step n="05" title={ts('bk.save_pkg', 'Save with a package')}>
          <ul className="m-0 flex list-none flex-col p-0">
            {f.pkgs.map((p) => (
              <li key={p._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[13px]" style={{ borderBottom: `1px dashed ${t.colors.border}` }}>
                <span><bdi className="font-semibold">{p.name}</bdi><span className="block" style={{ ...MONO, ...muted }}>{ts('bk.pkg_spec', '{{n}} sessions · {{days}} days', { n: p.sessionsCount, days: p.validityDays })} · {money(p.price, p.currency)}</span></span>
                {f.signedIn && !f.guest
                  ? <PillButton variant="outline" disabled={f.busy} onClick={() => void f.buyPackage(p)}>{pkgBuyLabel(p, ts('bk.buy_card', 'Buy by card'))}</PillButton>
                  : <Link to="/login" className="font-semibold" style={{ color: t.colors.accent }}>{ts('bk.sign_in_to_buy', 'Sign in to buy')}</Link>}
              </li>
            ))}
          </ul>
        </Step>
      )}
    </form>
  );
}
