import { describe, expect, it } from 'vitest';
import { friendlyError, GENERIC_LOAD_ERROR, NETWORK_LOAD_ERROR } from './friendlyError';

describe('friendlyError', () => {
  it('hides programmer wording', () => {
    for (const m of ["Cannot read properties of undefined (reading 'map')", 'Internal server error', 'x.filter is not a function', 'Request failed with status code 500', '']) {
      expect(friendlyError(m), m).toBe(GENERIC_LOAD_ERROR);
    }
  });
  it('turns transport failures into an internet message', () => {
    expect(friendlyError('Network Error')).toBe(NETWORK_LOAD_ERROR);
    expect(friendlyError('timeout of 30000ms exceeded')).toBe(NETWORK_LOAD_ERROR);
  });
  it('keeps what the server wrote for people', () => {
    for (const m of ['This report is available on the Grow plan.', 'Session timeout must be at least 5 minutes.', 'This SKU is already used.', 'Google Analytics access has expired. Reconnect it.']) {
      expect(friendlyError(m)).toBe(m);
    }
  });
});
