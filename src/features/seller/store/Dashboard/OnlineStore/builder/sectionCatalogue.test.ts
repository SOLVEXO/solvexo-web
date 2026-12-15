import { describe, expect, it } from 'vitest';
import { SECTION_META } from './sectionRegistry';
import { CATALOGUE_GROUPS, NEEDS_SETUP, NO_LIVE_PREVIEW, SECTION_CATALOGUE, SUGGESTED_FOR, suggestedTypesFor } from './sectionCatalogue';

const addable = SECTION_META.filter(m => !m.hidden);
const groups = new Set(CATALOGUE_GROUPS.map(g => g.id));

describe('section catalogue', () => {
  it('names and explains every section a seller can add', () => {
    const missing = addable.filter(m => !SECTION_CATALOGUE[m.type]).map(m => m.type);
    expect(missing).toEqual([]);
  });

  it('only describes real section types, in a real group, with a plain one-line explanation', () => {
    const known = new Set(SECTION_META.map(m => m.type));
    for (const [type, entry] of Object.entries(SECTION_CATALOGUE)) {
      expect(known.has(type as never), type).toBe(true);
      expect(groups.has(entry!.group), type).toBe(true);
      expect(entry!.name.trim().length, type).toBeGreaterThan(2);
      expect(entry!.when.trim().length, type).toBeGreaterThan(10);
    }
  });

  it('keeps the technical sections in Advanced', () => {
    expect(SECTION_CATALOGUE.custom_html?.group).toBe('advanced');
    expect(SECTION_CATALOGUE.divider?.group).toBe('advanced');
  });

  it('uses only real types in the notes and suggestions', () => {
    const known = new Set(SECTION_META.map(m => m.type));
    for (const t of [...Object.keys(NEEDS_SETUP), ...Object.keys(NO_LIVE_PREVIEW), ...Object.values(SUGGESTED_FOR).flat()]) expect(known.has(t as never), t).toBe(true);
  });

  it('suggests for the store type, without repeats, and falls back to a shop', () => {
    const svc = suggestedTypesFor(['services_bookings']);
    expect(svc[0]).toBe('booking');
    expect(new Set(svc).size).toBe(svc.length);
    expect(suggestedTypesFor(undefined)).toEqual(suggestedTypesFor(['physical_products']));
    expect(suggestedTypesFor(['physical_products', 'services_bookings']).length).toBeLessThanOrEqual(6);
  });
});
