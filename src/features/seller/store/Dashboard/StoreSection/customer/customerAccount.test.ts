import { describe, it, expect } from 'vitest';
import { signUpMethodLabel, isAccountFilter, ACCOUNT_OPTIONS } from './customerAccount';

describe('signUpMethodLabel', () => {
  it('names the known login methods', () => {
    expect(signUpMethodLabel('google')).toBe('Google');
    expect(signUpMethodLabel('facebook')).toBe('Facebook');
    expect(signUpMethodLabel('apple')).toBe('Apple');
    expect(signUpMethodLabel('email')).toBe('Email');
  });
  it('shows a login method added later by its own name, with no code change', () => {
    expect(signUpMethodLabel('passkey')).toBe('Passkey');
  });
  it('returns null when the customer has no account yet', () => {
    expect(signUpMethodLabel(null)).toBeNull();
    expect(signUpMethodLabel(undefined)).toBeNull();
    expect(signUpMethodLabel('')).toBeNull();
  });
});

describe('account filter', () => {
  it('accepts only the two backend values', () => {
    expect(isAccountFilter('enabled')).toBe(true);
    expect(isAccountFilter('not_signed_in')).toBe(true);
    expect(isAccountFilter('guest')).toBe(false);
    expect(isAccountFilter(null)).toBe(false);
    expect(ACCOUNT_OPTIONS.map(o => o.value)).toEqual(['enabled', 'not_signed_in']);
  });
});
