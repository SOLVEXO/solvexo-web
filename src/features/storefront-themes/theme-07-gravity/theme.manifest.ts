import { registerThemeManifest } from '../themeManifest';
import { baseManifest } from './manifestBase';
import { GRAVITY_PRESETS } from './gravityPresets';
import { GRAVITY_BUILT_IN_SCHEMES } from './gravitySchemes';

export const gravityThemeManifest = {
  ...baseManifest,
  builtInColorSchemes: GRAVITY_BUILT_IN_SCHEMES,
  brandKitExtraKeys: ['cardBgColor', 'cardHover'],
  // Ready-made gravity.pt style designs for the theme's own sections (one card each in Add section).
  customSections: (baseManifest.customSections ?? []).map(s => (GRAVITY_PRESETS[s.key] ? { ...s, presets: GRAVITY_PRESETS[s.key] } : s)),
};

registerThemeManifest(gravityThemeManifest);
