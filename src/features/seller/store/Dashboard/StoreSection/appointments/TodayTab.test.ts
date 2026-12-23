import { describe, expect, it } from 'vitest';
import { dialDigits, localDay } from './TodayTab';

describe('TodayTab helpers', () => {
  it('formats the phone day as YYYY-MM-DD with zero padding', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localDay(new Date(2026, 11, 23, 0, 1))).toBe('2026-12-23');
  });
  it('keeps only digits for call and WhatsApp links', () => {
    expect(dialDigits('+92 300-123 4567')).toBe('923001234567');
    expect(dialDigits(null)).toBe('');
  });
});
