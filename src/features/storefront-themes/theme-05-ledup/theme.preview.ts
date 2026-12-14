import { registerThemePreviewComponents, type PreviewAnnouncementBar } from '../themePreviewComponents';
import { LedupAnnouncementBar } from './components/LedupAnnouncementBar';
import { LedupSectionRenderer, getRegisteredLedupSectionTypes } from './sections';
import { LedupNavbar } from './components/LedupNavbar';
import { LedupFooter } from './components/LedupFooter';
import { ledupTheme, applyMerchantThemeOverrides } from './theme.config';
import type { SectionType } from '@/api/services/storefrontTypes';
import './ledup.css';
import './ledup-base.css';
import './ledup-signature.css';

/** What the Customize / Header & Footer live preview renders for stores on this theme. */
registerThemePreviewComponents({
  id: 'theme-05-ledup',
  SectionRenderer: LedupSectionRenderer,
  Navbar: LedupNavbar,
  Footer: LedupFooter,
  AnnouncementBar: LedupAnnouncementBar as unknown as PreviewAnnouncementBar,
  theme: ledupTheme,
  rootClass: 'ld-root lb-root',
  applyMerchantThemeOverrides,
  supportedSectionTypes: getRegisteredLedupSectionTypes() as SectionType[],
});
