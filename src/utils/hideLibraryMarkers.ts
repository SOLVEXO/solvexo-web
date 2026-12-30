/**
 * Technology detectors (Wappalyzer and similar) read a few version variables that libraries put on `window`.
 * Nothing in the app reads them, so they are removed once the page has started. Shopify stores expose far less of their stack.
 */
const MARKERS = ['__reactRouterVersion', 'lenisVersion'] as const;

export function hideLibraryMarkers(): void {
  if (typeof window === 'undefined') return;
  const w = window as unknown as Record<string, unknown>;
  for (const key of MARKERS) {
    try {
      if (key in w) delete w[key];
    } catch {
      /* a non-configurable property cannot be removed: leave it */
    }
  }
}
