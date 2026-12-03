import type { Section } from '@/api/services/storefrontTypes';

/** Sample content for the Theme Library preview card only (never shown on a real store). */
export const FRESHCART_DEMO_STORE = {
  name: 'Fresh Market',
  tagline: 'Fresh groceries delivered to your door.',
  description: 'Your everyday supermarket for fresh produce, pantry staples and more.',
};

// FreshCart (theme-1) home = MainSlider (8-col slider + 4-col two banners) + CategorySlider (6-up) + RecentProducts (6-col grid).
export const FRESHCART_DEMO_SECTIONS: Section[] = [
  {
    _id: 'd-hero',
    type: 'hero',
    settings: { heightPreset: 'small', autoplay: true, pagination: 'dots', showArrows: false },
    blocks: [
      { _id: 'hs1', type: 'hero_slide', settings: { heading: 'Fresh groceries, delivered daily', subheading: 'Farm-fresh produce, pantry staples and household essentials at great prices.', ctaText: 'Shop now', contentAlign: 'left', imageOnly: false } },
      { _id: 'hs2', type: 'hero_slide', settings: { heading: 'Up to 40% off this week', subheading: 'Save on seasonal fruit and vegetables.', ctaText: 'Shop offers', contentAlign: 'left' } },
      { _id: 'hs3', type: 'hero_slide', settings: { heading: 'Free delivery over $35', subheading: 'Straight to your door, chilled and fresh.', ctaText: 'Start shopping', contentAlign: 'left' } },
    ],
  },
  { _id: 'd-category', type: 'theme_section', settings: { sectionKey: 'freshcart.category_tabs' }, blocks: [] },
  { _id: 'demo-products', type: 'featured_products', settings: { heading: 'Featured products', subheading: 'This week’s freshest picks.' }, blocks: [] },
] as unknown as Section[];