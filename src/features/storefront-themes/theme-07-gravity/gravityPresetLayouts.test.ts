import { describe, expect, it } from 'vitest';
import { GRAVITY_CUSTOM_SECTIONS } from './gravityManifestSections';
import { buildGravityHome } from './gravityHomeLayout';
import { buildArtboxHome, buildEverbloomHome, buildGenzHome, buildGoldHome } from './gravityPresetLayouts';

const DEFS = new Map(GRAVITY_CUSTOM_SECTIONS.map(d => [d.key, d]));
const LAYOUTS = { home: buildGravityHome, artbox: buildArtboxHome, gold: buildGoldHome, everbloom: buildEverbloomHome, genz: buildGenzHome };

describe('Gravity whole-home layouts', () => {
  for (const [name, build] of Object.entries(LAYOUTS)) {
    it(`${name}: only real sections, real block fields, within the 25-section limit`, () => {
      const sections = build();
      expect(sections.length).toBeGreaterThan(5);
      expect(sections.length).toBeLessThanOrEqual(25);
      for (const s of sections) {
        const key = String(s.settings.sectionKey);
        const def = DEFS.get(key);
        expect(def, key).toBeDefined();
        const fieldKeys = new Set((def!.block?.fields ?? []).map(f => f.key));
        for (const b of s.blocks) {
          expect(b.settings.blockKey, key).toBe(`${key}.${def!.block!.key}`);
          for (const k of Object.keys(b.settings)) if (k !== 'blockKey') expect(fieldKeys.has(k), `${key} block field ${k}`).toBe(true);
        }
      }
    });
  }
});
