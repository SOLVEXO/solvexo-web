import { registerThemePreviewComponents, type PreviewAnnouncementBar } from '../themePreviewComponents';
import { FreshcartAnnouncementBar } from './components/FreshcartAnnouncementBar';
import { FreshcartSectionRenderer, getRegisteredFreshcartSectionTypes } from './sections';
import { FreshcartNavbar } from './components/FreshcartNavbar';
import { FreshcartFooter } from './components/FreshcartFooter';
import { freshcartTheme, applyMerchantThemeOverrides } from './theme.config';
import type { SectionType } from '@/api/services/storefrontTypes';
import './freshcart.css';
import './freshcart-base.css';
import './freshcart-signature.css';

/** What the Customize / Header & Footer live preview renders for stores on this theme. */
registerThemePreviewComponents({
  id: 'theme-06-freshcart',
  SectionRenderer: FreshcartSectionRenderer,
  Navbar: FreshcartNavbar,
  Footer: FreshcartFooter,
  AnnouncementBar: FreshcartAnnouncementBar as unknown as PreviewAnnouncementBar,
  theme: freshcartTheme,
  rootClass: 'fc-root lb-root',
  applyMerchantThemeOverrides,
  supportedSectionTypes: getRegisteredFreshcartSectionTypes() as SectionType[],
});
