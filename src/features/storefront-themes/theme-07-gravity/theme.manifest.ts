import { registerThemeManifest } from '../themeManifest';
import { baseManifest } from './manifestBase';
import { GRAVITY_PRESETS } from './gravityPresets';

export const gravityThemeManifest = {
  ...baseManifest,
  brandKitExtraKeys: ['cardBgColor', 'cardHover'],
  // Ready-made gravity.pt style designs for the theme's own sections (one card each in Add section).
  customSections: (baseManifest.customSections ?? []).map(s => (GRAVITY_PRESETS[s.key] ? { ...s, presets: GRAVITY_PRESETS[s.key] } : s)),
};

registerThemeManifest(gravityThemeManifest);
