import { describe, it, expect } from 'vitest';
import { migrateThemeSettings, savedSettingsVersion, stampSettingsVersion, type SettingsMigration } from './settingsMigrations';

const steps: SettingsMigration[] = [
  { from: 0, to: 1, migrate: (s) => { const { oldRadius, ...rest } = s; return oldRadius === undefined ? rest : { ...rest, cardRadius: oldRadius }; } },
  { from: 1, to: 2, migrate: (s) => ({ ...s, cardStyle: s.cardStyle === 'flat' ? 'plain' : s.cardStyle }) },
];

describe('theme settings migrations', () => {
  it('runs every step from the saved version up to the theme version, in order, on a copy', () => {
    const saved = { oldRadius: 8, cardStyle: 'flat' };
    const r = migrateThemeSettings(saved, 2, steps);
    expect(r).toEqual({ settings: { cardRadius: 8, cardStyle: 'plain', settingsVersion: 2 }, version: 2, changed: true });
    expect(saved).toEqual({ oldRadius: 8, cardStyle: 'flat' });
  });

  it('starts from the saved version and does nothing when the settings are current or there are no steps', () => {
    expect(migrateThemeSettings({ settingsVersion: 1, cardStyle: 'flat' }, 2, steps).settings).toEqual({ cardStyle: 'plain', settingsVersion: 2 });
    const current = { settingsVersion: 2, cardStyle: 'plain' };
    expect(migrateThemeSettings(current, 2, steps).changed).toBe(false);
    expect(migrateThemeSettings({ a: 1 }, 2, undefined).changed).toBe(false);
    expect(migrateThemeSettings(null, undefined, steps).changed).toBe(false);
  });

  it('stops at a failing or disconnected step instead of breaking the page', () => {
    const broken: SettingsMigration[] = [{ from: 0, to: 1, migrate: () => { throw new Error('x'); } }];
    expect(migrateThemeSettings({ a: 1 }, 1, broken)).toEqual({ settings: { a: 1 }, version: 0, changed: false });
    const gap: SettingsMigration[] = [{ from: 1, to: 2, migrate: (s) => ({ ...s, z: 1 }) }];
    expect(migrateThemeSettings({ a: 1 }, 2, gap).changed).toBe(false);
  });

  it('reads and stamps the version', () => {
    expect(savedSettingsVersion({ settingsVersion: 3 })).toBe(3);
    expect(savedSettingsVersion({ settingsVersion: 'x' as unknown as number })).toBe(0);
    expect(stampSettingsVersion({ a: 1 }, 2)).toEqual({ a: 1, settingsVersion: 2 });
    expect(stampSettingsVersion({ a: 1 }, undefined)).toEqual({ a: 1 });
  });
});
