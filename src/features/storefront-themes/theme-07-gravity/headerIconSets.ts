import type { HeaderIconSetDef } from '../themeManifest';
import type { IconSkin } from '../navigation/headerIcons';

/**
 * Gravity's own header icon sets. Gravity already draws every icon on its own round pill button (`.gv-iconbtn`),
 * so its sets only change the glyph inside that pill (no extra containers).
 */
export const GRAVITY_ICON_SETS: HeaderIconSetDef[] = [
  { id: 'gravity-line', label: 'Light', hint: 'Fine outline inside the round button. The Gravity look.', family: 'bag', treatment: 'line' },
  { id: 'gravity-bold', label: 'Strong', hint: 'Heavier outline.', family: 'bag', treatment: 'bold' },
  { id: 'gravity-solid', label: 'Solid', hint: 'Filled icons.', family: 'bag', treatment: 'filled' },
  { id: 'gravity-soft', label: 'Soft tint', hint: 'Outline with a light fill and a handbag cart.', family: 'handbag', treatment: 'duotone' },
  { id: 'gravity-crisp', label: 'Crisp', hint: 'Square corners inside the round button.', family: 'bag', treatment: 'sharp' },
  { id: 'gravity-basket', label: 'Basket', hint: 'Light outline with a shopping basket.', family: 'basket', treatment: 'line' },
];

/** Gravity's tooltip: soft dark-brown pill, like its buttons. */
export const GRAVITY_ICON_SKIN: IconSkin = {
  tipBg: '#1F2937', tipInk: '#ffffff', tipRadius: 999, tipFont: "'Poppins', system-ui, sans-serif",
  tipShadow: '0 8px 22px rgba(75,66,59,.22)', tileRadius: 16, inverse: '#ffffff',
};
