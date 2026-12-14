import { registerThemePreviewComponents, type PreviewAnnouncementBar } from '../themePreviewComponents';
import { SvcAnnouncementBar } from './components/SvcAnnouncementBar';
import { SvcSectionRenderer, getRegisteredSvcSectionTypes } from './sections';
import { SvcNavbar } from './components/SvcNavbar';
import { SvcFooter } from './components/SvcFooter';
import { svcTheme, applyMerchantThemeOverrides } from './theme.config';
import type { SectionType } from '@/api/services/storefrontTypes';
import './svc.css';

/** What the Customize / Header & Footer live preview renders for stores on this theme. */
registerThemePreviewComponents({
  id: 'theme-08-service',
  SectionRenderer: SvcSectionRenderer,
  Navbar: SvcNavbar,
  Footer: SvcFooter,
  AnnouncementBar: SvcAnnouncementBar as unknown as PreviewAnnouncementBar,
  theme: svcTheme,
  rootClass: 'sv-root',
  applyMerchantThemeOverrides,
  supportedSectionTypes: getRegisteredSvcSectionTypes() as SectionType[],
});
