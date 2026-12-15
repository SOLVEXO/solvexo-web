import type { SideBannerLook } from './WithSideBanner';

/**
 * The banner beside the products (Featured Products -> "Show a banner with the products") is drawn by one shared
 * component, but every theme dresses it in its own signature: its panel colour, corner radius, button shape, label style,
 * heading font and where the text sits. These are only DEFAULTS: whatever the seller sets in the section wins.
 */
type ThemeLike = {
  imageRadiusPx: string;
  buttonRadiusPx: string;
  fonts: { display: string };
  colors: { ink: string; bg: string; bgAlt?: string; border?: string; accent: string; accentInk?: string; dark?: string; highlight?: string; highlightInk?: string };
};

const base = (t: ThemeLike) => ({ radius: t.imageRadiusPx, buttonRadius: t.buttonRadiusPx, font: t.fonts.display });

export type SideBannerThemeKey = 'fashion' | 'tech' | 'ledup' | 'freshcart' | 'gravity' | 'service';

export function sideBannerLookFor(key: SideBannerThemeKey, t: ThemeLike): SideBannerLook {
  switch (key) {
    // Maison: quiet editorial panel, words low on the left, a plain wide-spaced label, an ink button.
    case 'fashion':
      return { ...base(t), weight: 500, align: 'left', valign: 'bottom', pad: 32, eyebrow: 'plain', headingSize: 'clamp(26px,3vw,40px)', tracking: '-0.01em', overlay: 30, minHeight: 480 };
    // Tech Store: dark spec panel, hairline border, an accent label with a short rule, a bright accent button.
    case 'tech':
      return { ...base(t), weight: 700, bg: t.colors.dark || '#020203', fg: '#FFFFFF', border: `1px solid ${t.colors.border || '#CACDD8'}`, align: 'left', valign: 'center', pad: 28, eyebrow: 'line', eyebrowFg: t.colors.accent, buttonBg: t.colors.accent, buttonText: t.colors.accentInk || '#FFFFFF', headingSize: 'clamp(24px,2.6vw,34px)', tracking: '-0.02em', overlay: 35 };
    // Ledup: big soft panel with a deep corner, light heading, airy spacing and a soft shadow, a brown pill button.
    case 'ledup':
      return { ...base(t), radius: t.imageRadiusPx === '0px' ? 0 : 50, weight: 400, align: 'left', valign: 'bottom', pad: 40, shadow: '0 .1px 20px #efefef', eyebrow: 'plain', buttonBg: t.colors.accent, buttonText: t.colors.accentInk || '#FFFFFF', headingSize: 'clamp(26px,2.8vw,38px)', overlay: 25, minHeight: 500 };
    // Freshcart: friendly rounded card, a soft green tint, a green label pill and a green button.
    case 'freshcart':
      return { ...base(t), weight: 700, bg: '#F0FDF4', fg: t.colors.ink, align: 'left', valign: 'center', pad: 28, border: `1px solid ${t.colors.border || '#E5E7EB'}`, eyebrow: 'pill', eyebrowBg: '#DCFCE7', eyebrowFg: '#166534', buttonBg: t.colors.accent, buttonText: t.colors.accentInk || '#FFFFFF', headingSize: 'clamp(22px,2.4vw,30px)', overlay: 30 };
    // Gravity: sharp corners, a black panel, UPPER-CASE type, a plain label and a white button.
    case 'gravity':
      return { ...base(t), radius: 0, weight: 500, upper: true, bg: t.colors.dark || '#252525', fg: '#FFFFFF', align: 'left', valign: 'bottom', pad: 32, eyebrow: 'plain', buttonBg: '#FFFFFF', buttonText: '#252525', headingSize: 'clamp(26px,3vw,42px)', tracking: '.02em', overlay: 40, minHeight: 520 };
    // Service: navy panel, a mint-lime label pill and a mint-lime button.
    case 'service':
      return { ...base(t), weight: 700, bg: t.colors.dark || '#0B1B3A', fg: '#FFFFFF', align: 'left', valign: 'center', pad: 32, eyebrow: 'pill', eyebrowBg: t.colors.highlight || '#C6F36B', eyebrowFg: t.colors.highlightInk || '#0B1B3A', buttonBg: t.colors.highlight || '#C6F36B', buttonText: t.colors.highlightInk || '#0B1B3A', headingSize: 'clamp(24px,2.6vw,34px)', tracking: '-0.02em', overlay: 35 };
  }
}
