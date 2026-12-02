import type { HeaderIconSetDef } from '../themeManifest';
import type { IconSkin } from '../navigation/headerIcons';

/**
 * Freshcart's own header icon sets. Freshcart already draws every icon on its own round pill button (`.fc-iconbtn`),
 * so its sets only change the glyph inside that pill (no extra containers).
 */
export const FRESHCART_ICON_SETS: HeaderIconSetDef[] = [
  { id: 'freshcart-line', label: 'Light', hint: 'Fine outline inside the round button. The Freshcart look.', family: 'bag', treatment: 'line' },
  { id: 'freshcart-bold', label: 'Strong', hint: 'Heavier outline.', family: 'bag', treatment: 'bold' },
  { id: 'freshcart-solid', label: 'Solid', hint: 'Filled icons.', family: 'bag', treatment: 'filled' },
  { id: 'freshcart-soft', label: 'Soft tint', hint: 'Outline with a light fill and a handbag cart.', family: 'handbag', treatment: 'duotone' },
  { id: 'freshcart-crisp', label: 'Crisp', hint: 'Square corners inside the round button.', family: 'bag', treatment: 'sharp' },
  { id: 'freshcart-basket', label: 'Basket', hint: 'Light outline with a shopping basket.', family: 'basket', treatment: 'line' },
];

/** Freshcart's tooltip: soft dark-brown pill, like its buttons. */
export const FRESHCART_ICON_SKIN: IconSkin = {
  tipBg: '#1F2937', tipInk: '#ffffff', tipRadius: 999, tipFont: "'Poppins', system-ui, sans-serif",
  tipShadow: '0 8px 22px rgba(75,66,59,.22)', tileRadius: 16, inverse: '#ffffff',
};
