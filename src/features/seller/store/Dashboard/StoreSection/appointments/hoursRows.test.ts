import { describe, expect, it } from 'vitest';
import { defaultDays, rowsFromRules, rulesFromRows, validateRows } from './hoursRows';

describe('hoursRows', () => {
  it('keeps a lunch break as two ranges and round-trips', () => {
    const rules = [{ dayOfWeek: 1, startTime: '09:00', endTime: '13:00' }, { dayOfWeek: 1, startTime: '14:00', endTime: '18:00' }];
    const rows = rowsFromRules(rules);
    expect(rows[1].ranges).toHaveLength(2);
    expect(rows[2].on).toBe(false);
    expect(rulesFromRows(rows)).toEqual(rules);
  });
  it('uses Monday to Friday when nothing is saved', () => {
    expect(rowsFromRules([]).map((r) => r.on)).toEqual(defaultDays().map((r) => r.on));
  });
  it('refuses an end before the start and overlapping ranges', () => {
    const rows = defaultDays();
    rows[1].ranges = [{ start: '10:00', end: '09:00' }];
    expect(validateRows(rows)).toMatch(/end time/);
    rows[1].ranges = [{ start: '09:00', end: '13:00' }, { start: '12:00', end: '15:00' }];
    expect(validateRows(rows)).toMatch(/overlap/);
    rows[1].ranges = [{ start: '09:00', end: '13:00' }, { start: '14:00', end: '15:00' }];
    expect(validateRows(rows)).toBe('');
  });
});
