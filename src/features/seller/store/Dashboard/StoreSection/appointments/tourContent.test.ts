import { describe, expect, it } from 'vitest';
import { tourFrom, tourInput } from './tourContent';
import type { BookableService } from '@/api/services/bookings';

describe('tourContent', () => {
  it('turns lists into one item per line and back', () => {
    const t = tourFrom({ itinerary: [{ title: 'Day 1', text: 'Drive' }], included: ['Hotel', 'Meals'], excluded: [] } as unknown as BookableService);
    expect(t.included).toBe('Hotel\nMeals');
    const out = tourInput({ ...t, included: 'Hotel\n\n  Meals \nHotel' });
    expect('input' in out && out.input.included).toEqual(['Hotel', 'Meals']);
  });
  it('drops empty days and refuses too many items', () => {
    const out = tourInput({ itinerary: [{ title: '', text: '' }, { title: 'Day 2', text: '' }], included: '', excluded: '' });
    expect('input' in out && out.input.itinerary).toEqual([{ title: 'Day 2', text: '' }]);
    expect('error' in tourInput({ itinerary: [], included: Array.from({ length: 25 }, (_, i) => `i${i}`).join('\n'), excluded: '' })).toBe(true);
  });
});
