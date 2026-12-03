import { registerThemeManifest } from '../themeManifest';
import { baseManifest } from './manifestBase';
import { FRESHCART_PRESETS } from './freshcartPresets';

export const freshcartThemeManifest = {
  ...baseManifest,
  brandKitExtraKeys: ['cardBgColor', 'cardHover'],
  // Ready-made freshcart.pt style designs for the theme's own sections (one card each in Add section).
  customSections: (baseManifest.customSections ?? []).map(s => (FRESHCART_PRESETS[s.key] ? { ...s, presets: FRESHCART_PRESETS[s.key] } : s)),
};

registerThemeManifest(freshcartThemeManifest);
