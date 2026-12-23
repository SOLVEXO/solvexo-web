/**
 * Theme settings versioning. When a theme release renames a `custom.*` setting, changes what a value means, or replaces a removed
 * option, stores that saved the old value must keep looking the same. A theme declares `settingsVersion` (a whole number, start at 1
 * when the first migration is added) and `settingsMigrations` (one step per version: `{ from, to, migrate }`). A store's saved
 * settings carry the version they were saved under (`themeSettings.settingsVersion`, missing = 0). On load the steps from that version
 * up to the theme's version run in order on a COPY of the settings; nothing is written back until the seller saves in the editor
 * (which stamps the new version through `stampSettingsVersion`).
 */
export type ThemeSettingsMap = Record<string, string | number | boolean>;

export interface SettingsMigration {
  from: number;
  to: number;
  /** Receives a copy of the settings (without the version key); returns the migrated settings. */
  migrate: (settings: ThemeSettingsMap) => ThemeSettingsMap;
}

export const SETTINGS_VERSION_KEY = 'settingsVersion';

export function savedSettingsVersion(settings: ThemeSettingsMap | null | undefined): number {
  const v = Number(settings?.[SETTINGS_VERSION_KEY]);
  return Number.isInteger(v) && v > 0 ? v : 0;
}

/** Runs every step from the saved version up to `target`. A gap in the chain stops the run at the last step that connects. */
export function migrateThemeSettings(
  settings: ThemeSettingsMap | null | undefined,
  target: number | undefined,
  migrations: SettingsMigration[] | undefined,
): { settings: ThemeSettingsMap; version: number; changed: boolean } {
  const input: ThemeSettingsMap = { ...(settings ?? {}) };
  let version = savedSettingsVersion(input);
  const wanted = target ?? 0;
  if (!migrations?.length || version >= wanted) return { settings: input, version, changed: false };
  let current: ThemeSettingsMap = { ...input };
  delete current[SETTINGS_VERSION_KEY];
  let changed = false;
  for (const step of [...migrations].sort((a, b) => a.from - b.from)) {
    if (step.from !== version || step.to > wanted || step.to <= step.from) continue;
    try { current = step.migrate({ ...current }); version = step.to; changed = true; } catch { break; }
  }
  if (changed) current[SETTINGS_VERSION_KEY] = version;
  return { settings: changed ? current : input, version, changed };
}

/** The settings with the theme's current version stamped (used when the seller saves). */
export function stampSettingsVersion(settings: ThemeSettingsMap | null | undefined, target: number | undefined): ThemeSettingsMap {
  const out: ThemeSettingsMap = { ...(settings ?? {}) };
  if (target && target > 0) out[SETTINGS_VERSION_KEY] = target;
  return out;
}
