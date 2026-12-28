import { beforeEach, describe, expect, it } from 'vitest';
import { rolloutCookie, rolloutThemeParam, setRolloutTheme } from './rolloutVisitor';

beforeEach(() => { window.sessionStorage.clear(); document.cookie = 'sx_rollout=; max-age=0; path=/'; });

describe('rollout visitor', () => {
  it('reads its essential cookie', () => {
    expect(rolloutCookie()).toBeNull();
    document.cookie = 'sx_rollout=abcd1234-efgh; path=/';
    expect(rolloutCookie()).toBe('abcd1234-efgh');
  });

  it('says "load again" only when the theme test changes', () => {
    expect(setRolloutTheme(null)).toBe(false);
    expect(setRolloutTheme('t1')).toBe(true);
    expect(setRolloutTheme('t1')).toBe(false);
    expect(setRolloutTheme(null)).toBe(true);
  });

  it('names the test only on reads that depend on the theme', () => {
    expect(rolloutThemeParam('/api/public/store-theme/s1')).toBeNull();
    setRolloutTheme('t1');
    for (const url of ['/api/public/store-theme/s1', '/api/public/store-pages/s1/home', '/api/public/store-pages/s1/page/about', '/api/public/collection-template/s1?resourceType=product']) {
      expect(rolloutThemeParam(url)).toEqual({ rollout: 't1' });
    }
    for (const url of ['/api/public/store-pages/s1/list', '/api/store-theme/s1', '/api/public/store-theme/s1/source/render']) expect(rolloutThemeParam(url)).toBeNull();
  });
});
