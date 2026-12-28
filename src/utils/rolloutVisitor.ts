/**
 * What a rollout test means for this browser:
 * - the essential-cookie id travels with every API call, so discounts, codes and wholesale catalogs follow the same version;
 * - in a theme test, version B's theme is named on the public theme / page / template reads.
 */
const THEME_KEY = 'sx-rollout-theme';
const THEMED = /^\/api\/public\/(store-theme\/[^/?]+|store-pages\/[^/?]+\/(home|page\/[^/?]+)|collection-template\/[^/?]+)$/;

export function rolloutCookie(): string | null {
  try { return /(?:^|;\s*)sx_rollout=([A-Za-z0-9-]{8,64})/.exec(document.cookie)?.[1] ?? null; } catch { return null; }
}

/** The theme test this tab is showing version B of, if any. */
export function rolloutTheme(): string | null {
  try { return window.sessionStorage.getItem(THEME_KEY); } catch { return null; }
}

/** Remembers the theme test (null = none). True when that changed, so the page has to be loaded again. */
export function setRolloutTheme(rolloutId: string | null): boolean {
  try {
    if (window.sessionStorage.getItem(THEME_KEY) === rolloutId) return false;
    if (rolloutId) window.sessionStorage.setItem(THEME_KEY, rolloutId);
    else window.sessionStorage.removeItem(THEME_KEY);
    return window.sessionStorage.getItem(THEME_KEY) === rolloutId;
  } catch { return false; }
}

/** Query parameter for a public read that depends on which theme is shown. */
export const rolloutThemeParam = (url: string): { rollout: string } | null => {
  const id = THEMED.test(url.split('?')[0]) ? rolloutTheme() : null;
  return id ? { rollout: id } : null;
};
