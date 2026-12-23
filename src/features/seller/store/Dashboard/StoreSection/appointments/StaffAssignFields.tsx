import { Input, Select } from '@/components/comman/ui';

export interface StaffAssignValue { assignment: 'first' | 'round_robin'; providersPerBooking: string; meetingUrl: string }
export const BLANK_STAFF_ASSIGN: StaffAssignValue = { assignment: 'first', providersPerBooking: '1', meetingUrl: '' };

export const staffAssignFrom = (s: { assignment?: 'first' | 'round_robin'; providersPerBooking?: number; meetingUrl?: string | null }): StaffAssignValue => ({
  assignment: s.assignment ?? 'first', providersPerBooking: String(s.providersPerBooking ?? 1), meetingUrl: s.meetingUrl ?? '',
});

/** The API fields, or an error message. */
export function staffAssignInput(v: StaffAssignValue): { error: string } | { input: { assignment: 'first' | 'round_robin'; providersPerBooking: number; meetingUrl: string } } {
  const n = Math.floor(Number(v.providersPerBooking));
  if (!Number.isFinite(n) || n < 1 || n > 4) return { error: 'People needed at the same time: 1 to 4.' };
  const url = v.meetingUrl.trim();
  if (url && !/^https:\/\/[^\s@]+$/.test(url)) return { error: 'The video link must start with https:// and have no spaces.' };
  return { input: { assignment: v.assignment, providersPerBooking: n, meetingUrl: url } };
}

/** Who takes a booking when the service has a team, and the fixed video link for online bookings. */
export function StaffAssignFields({ value, onChange }: { value: StaffAssignValue; onChange: (v: StaffAssignValue) => void }) {
  const set = (p: Partial<StaffAssignValue>) => onChange({ ...value, ...p });
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-bone p-3 text-[13px]">
      <p className="m-0 font-medium">Team and video link <span className="font-normal text-slate">(optional)</span></p>
      <p className="m-0 text-[12px] text-slate">Only matters when this service has team members (Team tab). Without a team, nothing here changes.</p>
      <Select aria-label="Who takes the booking" value={value.assignment} onChange={(e) => set({ assignment: e.target.value as 'first' | 'round_robin' })}>
        <option value="first">The first free person</option>
        <option value="round_robin">Share bookings evenly (the person with the fewest upcoming bookings)</option>
      </Select>
      <Input label="People needed at the same time (a panel or a two-person crew)" type="number" min={1} max={4} value={value.providersPerBooking} onChange={(e) => set({ providersPerBooking: e.target.value })} />
      <Input label="Video call link for online bookings (optional, https://…)" value={value.meetingUrl} maxLength={500} onChange={(e) => set({ meetingUrl: e.target.value })} />
      <p className="m-0 text-[12px] text-slate">A link like your Zoom or Meet room. Online customers see it on their booking. If you connected Google Calendar with Meet, Solvexo can make a new Meet link per booking instead (Settings).</p>
    </div>
  );
}
