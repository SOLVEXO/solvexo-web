/**
 * The ONE table of search-listing text limits (same numbers as the API's `seo/seo-limits.ts`: keep equal).
 *  - `ideal`: what search results usually show in full; counters warn above it.
 *  - `max`: the most the store accepts.
 */
export const SEO_LIMITS = {
  title: { ideal: 60, max: 70 },
  description: { ideal: 160, max: 320 },
} as const;

/** Colour tone for a counter: grey when empty, green up to ideal, amber up to max, red above. */
export function seoCounterTone(len: number, ideal: number, max: number): 'empty' | 'ok' | 'warn' | 'over' {
  if (len === 0) return 'empty';
  if (len <= ideal) return 'ok';
  if (len <= max) return 'warn';
  return 'over';
}
