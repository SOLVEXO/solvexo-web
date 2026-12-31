/* eslint-disable @typescript-eslint/no-explicit-any, react-refresh/only-export-components -- section settings are seller-authored JSON; this module only registers renderers */
import { GravityFaqGroup } from './gravityFaqGroup';
import type { ReactNode } from 'react';
import type { Section, Block, CoreSectionPreviewContext } from '@/api/services/storefrontTypes';
import type { BaseColors } from '../theme.base';
import { registerGravitySection, resolveGravitySection } from './gravitySectionRegistry';
import { GravityHero } from './gravityHero';
import { GravityTrending } from './gravityTrending';
import { GravityCountdown } from './gravityCountdown';
import { GravityFeaturedBlog, GravityLuxuryMarquee, GravityPremiumHero, GravityTestimonialImage, GravityTimelineSlider } from './gravityExtras3';
import { GravityAccordionBanner, GravityFeatureGrid, GravityHoverGrid, GravityQuickLinks, GravitySectionHeading } from './gravityExtras2';
import { GravityBeforeAfter, GravityContactInfo, GravityMap, GravityPress, GravityPromoTiles, GravityRichText } from './gravityExtras';
import { GravityCollectionList, GravityScrollList } from './gravityStrips';
import { GravityImageBanner, GravityNewsletter } from './gravityBanner';
import { GravityCollectionTabs, GravityFeaturedCollection, GravityHotspots, GravityStairSlider } from './gravityShelves';
import { GravityGallery, GravityInfoImage, GravityMulticolumn, GravityStickyStory, GravityTestimonials } from './gravityStory';

type Render = (section: Section, blocks: Block[], colors: BaseColors, dynamic: Record<string, string>, ctx?: CoreSectionPreviewContext) => ReactNode;

/** Gravity's own theme-defined sections (key namespace `gravity.`). Each is a platform `theme_section`, so the backend needs no change. */
const OWN: Record<string, Render> = {
  'gravity.hero_banner': (sec, blocks) => <GravityHero settings={sec.settings} blocks={blocks} />,
  'gravity.trending': sec => <GravityTrending settings={sec.settings} />,
  'gravity.scroll_list': (sec, blocks) => <GravityScrollList settings={sec.settings} blocks={blocks} />,
  'gravity.collection_list': (sec, blocks) => <GravityCollectionList settings={sec.settings} blocks={blocks} />,
  'gravity.stair_slider': (sec, blocks) => <GravityStairSlider settings={sec.settings} blocks={blocks} />,
  'gravity.featured_collection': sec => <GravityFeaturedCollection settings={sec.settings} />,
  'gravity.hotspots': (sec, blocks) => <GravityHotspots settings={sec.settings} blocks={blocks} />,
  'gravity.collection_tabs': (sec, blocks) => <GravityCollectionTabs settings={sec.settings} blocks={blocks} />,
  'gravity.sticky_story': (sec, blocks) => <GravityStickyStory settings={sec.settings} blocks={blocks} />,
  'gravity.info_image': (sec, blocks) => <GravityInfoImage settings={sec.settings} blocks={blocks} />,
  'gravity.testimonials': (sec, blocks) => <GravityTestimonials settings={sec.settings} blocks={blocks} />,
  'gravity.multicolumn': (sec, blocks) => <GravityMulticolumn settings={sec.settings} blocks={blocks} />,
  'gravity.gallery': (sec, blocks) => <GravityGallery settings={sec.settings} blocks={blocks} />,
  'gravity.image_banner': sec => <GravityImageBanner settings={sec.settings} />,
  'gravity.newsletter': sec => <GravityNewsletter settings={sec.settings} />,
  'gravity.before_after': sec => <GravityBeforeAfter settings={sec.settings} />,
  'gravity.map': sec => <GravityMap settings={sec.settings} />,
  'gravity.press': (sec, blocks) => <GravityPress settings={sec.settings} blocks={blocks} />,
  'gravity.promo_tiles': (sec, blocks) => <GravityPromoTiles settings={sec.settings} blocks={blocks} />,
  'gravity.faq_group': (sec, blocks) => <GravityFaqGroup settings={sec.settings} blocks={blocks} />,
  'gravity.contact_info': (sec, blocks) => <GravityContactInfo settings={sec.settings} blocks={blocks} />,
  'gravity.rich_text': sec => <GravityRichText settings={sec.settings} />,
  'gravity.section_heading': sec => <GravitySectionHeading settings={sec.settings} />,
  'gravity.feature_grid': (sec, blocks) => <GravityFeatureGrid settings={sec.settings} blocks={blocks} />,
  'gravity.hover_grid': (sec, blocks) => <GravityHoverGrid settings={sec.settings} blocks={blocks} />,
  'gravity.accordion_banner': (sec, blocks) => <GravityAccordionBanner settings={sec.settings} blocks={blocks} />,
  'gravity.quick_links': (sec, blocks) => <GravityQuickLinks settings={sec.settings} blocks={blocks} />,
  'gravity.timeline_slider': (sec, blocks) => <GravityTimelineSlider settings={sec.settings} blocks={blocks} />,
  'gravity.premium_hero': sec => <GravityPremiumHero settings={sec.settings} />,
  'gravity.luxury_marquee': sec => <GravityLuxuryMarquee settings={sec.settings} />,
  'gravity.testimonial_image': sec => <GravityTestimonialImage settings={sec.settings} />,
  'gravity.featured_blog': sec => <GravityFeaturedBlog settings={sec.settings} />,
  'gravity.countdown': (sec, blocks) => <GravityCountdown settings={sec.settings} blocks={blocks} />,
};

const previous = resolveGravitySection('theme_section');
registerGravitySection('theme_section', (sec, blocks, col, dynamic, ctx) => {
  const own = OWN[String(sec.settings?.sectionKey || '')];
  if (own) return own(sec, blocks, col, dynamic, ctx);
  return previous ? previous(sec, blocks, col, dynamic, ctx) : null;
});
