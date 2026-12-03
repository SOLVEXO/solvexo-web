import { registerThemePreviewComponents } from '../themePreviewComponents';
import { GravitySectionRenderer, getRegisteredGravitySectionTypes } from './sections';
import { GravityNavbar } from './components/GravityNavbar';
import { GravityFooter } from './components/GravityFooter';
import { gravityTheme, applyMerchantThemeOverrides } from './theme.config';
import type { SectionType } from '@/api/services/storefrontTypes';
import './gravity.css';
import './gravity-base.css';
import './gravity-signature.css';

/** What the Customize / Header & Footer live preview renders for stores on this theme. */
registerThemePreviewComponents({
  id: 'theme-07-gravity',
  SectionRenderer: GravitySectionRenderer,
  Navbar: GravityNavbar,
  Footer: GravityFooter,
  theme: gravityTheme,
  rootClass: 'gv-root lb-root',
  applyMerchantThemeOverrides,
  supportedSectionTypes: getRegisteredGravitySectionTypes() as SectionType[],
});
