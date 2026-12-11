import type { BookableService, ServiceInput } from '@/api/services/bookings';

export interface TourContent { itinerary: { title: string; text: string }[]; included: string; excluded: string }
export const BLANK_TOUR: TourContent = { itinerary: [], included: '', excluded: '' };
export const MAX_ITINERARY_DAYS = 30;
export const MAX_LIST_ITEMS = 20;

export const tourFrom = (s: BookableService): TourContent => ({
  itinerary: (s.itinerary ?? []).map((d) => ({ title: d.title, text: d.text })),
  included: (s.included ?? []).join('\n'),
  excluded: (s.excluded ?? []).join('\n'),
});

const lines = (v: string) => [...new Set(v.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean))];

/** Mirrors the server: empty days are dropped, lists are one item per line, unique, at most 20. */
export function tourInput(t: TourContent): { error: string } | { input: Pick<ServiceInput, 'itinerary' | 'included' | 'excluded'> } {
  const itinerary = t.itinerary.filter((d) => d.title.trim() || d.text.trim()).map((d) => ({ title: d.title.trim(), text: d.text.trim() }));
  if (itinerary.length > MAX_ITINERARY_DAYS) return { error: `Use at most ${MAX_ITINERARY_DAYS} itinerary days.` };
  const included = lines(t.included); const excluded = lines(t.excluded);
  if (included.length > MAX_LIST_ITEMS || excluded.length > MAX_LIST_ITEMS) return { error: `List at most ${MAX_LIST_ITEMS} items under "Included" and "Not included".` };
  return { input: { itinerary, included, excluded } };
}
