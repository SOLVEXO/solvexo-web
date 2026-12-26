import { describe, expect, it } from 'vitest';
import { automaticTimeZoneLabel } from './storeTimeZone';
import { currencyLabel, setCurrencyDisplay } from '@/features/storefront-themes/core/money';

describe('automaticTimeZoneLabel', () => {
  it('names the real zone, and says when the country has several', () => {
    expect(automaticTimeZoneLabel('PK')).toBe('Automatic: Asia/Karachi');
    expect(automaticTimeZoneLabel('US')).toContain('several time zones');
    expect(automaticTimeZoneLabel('')).toContain('choose your store country');
  });
});

describe('currencyLabel', () => {
  it('follows the price format', () => {
    setCurrencyDisplay('code');
    expect(currencyLabel('PKR')).toBe('PKR');
    setCurrencyDisplay('symbol');
    expect(currencyLabel('PKR')).toBe('Rs');
  });
});
