import { useState } from 'react';
import { errorMessage } from '@/api/errorMessage';
import { apiGetBookingSettings, apiSaveBookingSettings, type BookingSettings, type GuestRule } from '@/api/services/bookings';
import { useKeyedLoad } from '@/components/comman/dashboard/useKeyedLoad';
import { useToast } from '@/contexts/ToastContext';
import { Button, Card, DateField, Input, Select } from '@/components/comman/ui';
import { BookingWidgetCard } from './BookingWidgetCard';
import { SmsReminderCard } from './SmsReminderCard';
import { GoogleCalendarCard } from './GoogleCalendarCard';
import { CouponsPanel } from './CouponsPanel';

const todayIso = () => new Date().toISOString().slice(0, 10);

/** Store-wide booking rules the seller controls: booking without an account, and holidays that close every service at once. */
export function SettingsTab({ storeId, currency = 'USD' }: { storeId: string; currency?: string }) {
  const load = useKeyedLoad<BookingSettings>(() => apiGetBookingSettings(storeId), `booking-settings:${storeId}`);
  if (load.error) return <p role="alert" className="m-0 text-[13px] text-error">{load.error} <button className="underline" onClick={load.retry}>Retry</button></p>;
  if (!load.data) return <p className="m-0 text-[13px] text-slate">Loading…</p>;
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,460px),1fr))] items-start gap-4">
      <GuestCard storeId={storeId} initial={load.data} />
      <HolidaysCard storeId={storeId} initial={load.data} />
      <GoogleCalendarCard storeId={storeId} />
      <SmsReminderCard storeId={storeId} initial={!!load.data.smsReminders} />
      <PrivacyCard storeId={storeId} initial={load.data.sensitiveRetentionDays ?? 30} />
      <CouponsPanel storeId={storeId} currency={currency} />
      <BookingWidgetCard />
    </div>
  );
}

function PrivacyCard({ storeId, initial }: { storeId: string; initial: number }) {
  const toast = useToast();
  const [days, setDays] = useState(String(initial));
  const [busy, setBusy] = useState(false);
  const n = Number(days);
  const valid = Number.isInteger(n) && n >= 1 && n <= 365;
  async function save() {
    setBusy(true);
    try { await apiSaveBookingSettings(storeId, { sensitiveRetentionDays: n }); toast.success('Saved'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">Private details (ID numbers)</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">Questions marked Private (CNIC, passport) are hidden from staff who cannot manage bookings, and the answers are deleted this many days after the booking ends. Everything else on the booking stays.</p>
      </div>
      <Input label="Delete ID numbers after (days)" type="number" min={1} max={365} value={days} onChange={(e) => setDays(e.target.value)} />
      {!valid && <p role="alert" className="m-0 text-[12px] text-error">Enter a whole number from 1 to 365.</p>}
      <div><Button size="sm" loading={busy} disabled={!valid || n === initial} onClick={() => void save()}>Save</Button></div>
    </Card>
  );
}

function GuestCard({ storeId, initial }: { storeId: string; initial: BookingSettings }) {
  const toast = useToast();
  const [allow, setAllow] = useState(initial.allowGuest);
  const [name, setName] = useState<GuestRule>(initial.guestName);
  const [phone, setPhone] = useState<GuestRule>(initial.guestPhone === 'hidden' ? 'optional' : initial.guestPhone);
  const [busy, setBusy] = useState(false);
  const dirty = allow !== initial.allowGuest || name !== initial.guestName || phone !== initial.guestPhone;

  async function save() {
    setBusy(true);
    try { await apiSaveBookingSettings(storeId, { allowGuest: allow, guestName: name, guestPhone: phone }); toast.success('Saved'); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">Booking without an account</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">Choose whether a visitor must sign in to book, or can just give their details. This is your decision, change it any time.</p>
      </div>
      <div className="flex items-start gap-2 text-[13px]">
        <input id="bk-allow-guest" type="checkbox" className="mt-0.5" checked={allow} onChange={(e) => setAllow(e.target.checked)} />
        <label htmlFor="bk-allow-guest"><b>Let visitors book without signing in</b><br /><span className="text-slate">Only for services paid at the appointment. Card services always need an account.</span></label>
      </div>
      {allow && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1 text-[12px]"><label htmlFor="bk-guest-name">Ask for their name</label>
            <Select id="bk-guest-name" value={name} onChange={(e) => setName(e.target.value as GuestRule)}>
              <option value="required">Required</option>
              <option value="optional">Optional</option>
              <option value="hidden">Don't ask</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1 text-[12px]"><label htmlFor="bk-guest-phone">Phone number</label>
            <Select id="bk-guest-phone" value={phone} onChange={(e) => setPhone(e.target.value as GuestRule)}>
              <option value="required">Required</option>
              <option value="optional">Optional</option>
            </Select>
          </div>
          <p className="m-0 text-[12px] text-slate sm:col-span-2">The email is always asked: their confirmation mail carries the link they use to cancel or move the appointment. A note box is always shown and is always optional.</p>
        </div>
      )}
      <div><Button size="sm" loading={busy} disabled={!dirty} onClick={() => void save()}>Save</Button></div>
    </Card>
  );
}

function HolidaysCard({ storeId, initial }: { storeId: string; initial: BookingSettings }) {
  const toast = useToast();
  const [days, setDays] = useState(initial.closedDays);
  const [date, setDate] = useState(todayIso());
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [conflicts, setConflicts] = useState<{ date: string; count: number }[]>([]);
  const dirty = JSON.stringify(days) !== JSON.stringify(initial.closedDays);
  const upcoming = days.filter((d) => d.date >= todayIso()).sort((a, b) => a.date.localeCompare(b.date));

  function add() {
    if (!date) { setErr('Pick a date.'); return; }
    setErr('');
    setDays([...days.filter((d) => d.date !== date), { date, reason: reason.trim() }]);
    setReason('');
  }

  async function save() {
    setBusy(true); setErr('');
    try {
      const res = await apiSaveBookingSettings(storeId, { closedDays: days });
      setConflicts(res.conflicts ?? []);
      toast.success('Holidays saved');
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h3 className="m-0 text-[15px] font-semibold text-carbon">Store holidays</h3>
        <p className="m-0 mt-1 text-[12px] text-slate">A day you add here is closed for every service and every staff member: nobody can book it. For one service or one person only, use "Days off" on that service or in Team.</p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
        <div className="flex flex-col gap-1 text-[12px]"><label htmlFor="bk-holiday-date">Date</label>
          <DateField id="bk-holiday-date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1 text-[12px]"><label htmlFor="bk-holiday-reason">Reason (only you see it)</label>
          <Input id="bk-holiday-reason" value={reason} maxLength={100} onChange={(e) => setReason(e.target.value)} placeholder="Eid, public holiday, stock-taking…" />
        </div>
        <Button size="sm" variant="outline" onClick={add}>Add day</Button>
      </div>
      {err && <p role="alert" className="m-0 text-[13px] text-error">{err}</p>}
      {upcoming.length === 0 ? <p className="m-0 text-[13px] text-slate">No holidays added yet.</p> : (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {upcoming.map((d) => (
            <li key={d.date} className="flex items-center justify-between gap-2 rounded-lg border border-bone px-3 py-2 text-[13px]">
              <span><b>{d.date}</b>{d.reason ? <span className="text-slate"> · {d.reason}</span> : null}</span>
              <Button size="xs" variant="outline" onClick={() => setDays(days.filter((x) => x.date !== d.date))}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      {conflicts.length > 0 && (
        <div role="alert" className="rounded-lg border border-bone p-3 text-[13px]">
          <p className="m-0 font-medium text-error">Saved, but these days already have appointments:</p>
          <ul className="m-0 mt-1 list-disc pl-5">{conflicts.map((c) => <li key={c.date}>{c.date}: {c.count} appointment{c.count === 1 ? '' : 's'}</li>)}</ul>
          <p className="m-0 mt-1 text-slate">They were not changed. Open the Bookings tab to move or cancel them.</p>
        </div>
      )}
      <div><Button size="sm" loading={busy} disabled={!dirty} onClick={() => void save()}>Save holidays</Button></div>
    </Card>
  );
}
