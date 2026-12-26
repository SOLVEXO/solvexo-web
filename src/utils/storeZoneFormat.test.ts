import { afterEach, describe, expect, it } from 'vitest';
import { fromStoreInput, inStoreZone, resolveStoreZone, setDashboardTimeZone, toStoreInput } from './storeTimeZone';
import { formatMoney, markAmount, setPriceFormat } from './currency';

afterEach(() => { setDashboardTimeZone(undefined); setPriceFormat('symbol'); });

describe('dashboard dates', () => {
  it('leaves options alone outside a store workspace', () => {
    expect(inStoreZone('2026-12-25T20:00:00Z')).toBeUndefined();
  });
  it('shows a timestamp on the store day and keeps a picked calendar date', () => {
    setDashboardTimeZone(resolveStoreZone(null, 'PK'));
    const day = (v: string) => new Date(v).toLocaleDateString('en-GB', inStoreZone(v, { day: 'numeric', month: 'short' }));
    expect(day('2026-12-25T20:00:00Z')).toBe('26 Dec');
    expect(day('2026-12-25T00:00:00.000Z')).toBe('25 Dec');
  });
  it('falls back to UTC for a multi-zone country or a bad zone', () => {
    expect(resolveStoreZone('nope/zone', 'US')).toBe('UTC');
    expect(resolveStoreZone('asia/karachi', 'US')).toBe('asia/karachi');
  });
});

describe('date-time inputs', () => {
  it('reads and writes on the store clock', () => {
    setDashboardTimeZone('Asia/Karachi');
    expect(toStoreInput('2026-12-25T20:00:00.000Z')).toBe('2026-12-26T01:00');
    expect(fromStoreInput('2026-12-26T01:00')).toBe('2026-12-25T20:00:00.000Z');
    expect(fromStoreInput('')).toBe('');
  });
  it('handles a daylight-saving zone', () => {
    setDashboardTimeZone('Europe/London');
    expect(fromStoreInput('2026-07-01T12:00')).toBe('2026-07-01T11:00:00.000Z');
    expect(toStoreInput('2026-01-15T12:00:00.000Z')).toBe('2026-01-15T12:00');
  });
});

describe('dashboard price format', () => {
  it('follows the store setting', () => {
    expect(markAmount('1,250', 'PKR')).toBe('Rs 1,250');
    setPriceFormat('code');
    expect(formatMoney(5, 'USD')).toBe('USD 5');
    setPriceFormat('symbol_code');
    expect(markAmount('1,250', 'PKR')).toBe('Rs 1,250 PKR');
    expect(markAmount('10', 'AED')).toBe('AED 10');
  });
});
