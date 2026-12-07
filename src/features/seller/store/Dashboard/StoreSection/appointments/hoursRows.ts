import type { WeeklyRule } from '@/api/services/bookings';

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export interface TimeRange { start: string; end: string }
/** One weekday: on/off plus one or more working ranges (a break between two ranges = lunch or prayer time). */
export interface DayRow { on: boolean; ranges: TimeRange[] }

export const defaultDays = (): DayRow[] => DAYS.map((_, i) => ({ on: i >= 1 && i <= 5, ranges: [{ start: '09:00', end: '17:00' }] }));

export function rowsFromRules(rules: WeeklyRule[]): DayRow[] {
  if (!rules.length) return defaultDays();
  return DAYS.map((_, i) => {
    const mine = rules.filter((r) => r.dayOfWeek === i).sort((a, b) => a.startTime.localeCompare(b.startTime));
    return mine.length ? { on: true, ranges: mine.map((r) => ({ start: r.startTime, end: r.endTime })) } : { on: false, ranges: [{ start: '09:00', end: '17:00' }] };
  });
}

export function rulesFromRows(rows: DayRow[]): WeeklyRule[] {
  return rows.flatMap((r, i) => (r.on ? r.ranges.map((x) => ({ dayOfWeek: i, startTime: x.start, endTime: x.end })) : []));
}

/** Returns a message for the first problem (an end before its start, or ranges that overlap), else ''. */
export function validateRows(rows: DayRow[]): string {
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i].on) continue;
    const sorted = [...rows[i].ranges].sort((a, b) => a.start.localeCompare(b.start));
    for (let k = 0; k < sorted.length; k++) {
      if (sorted[k].end <= sorted[k].start) return `${DAYS[i]}: the end time must be after the start time.`;
      if (k > 0 && sorted[k].start < sorted[k - 1].end) return `${DAYS[i]}: the working times overlap.`;
    }
  }
  return '';
}
