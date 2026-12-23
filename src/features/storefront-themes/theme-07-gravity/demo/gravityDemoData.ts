import type { Section } from '@/api/services/storefrontTypes';

/** Sample content for the Theme Library preview card only (never shown on a real store). */
export const GRAVITY_DEMO_STORE = {
  name: 'GRAVITY',
  tagline: 'Style your clothing with us.',
  description: 'Modern fashion with sharp lines, bold type and glass product cards.',
};

const IMG = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=700`;

export const GRAVITY_DEMO_SECTIONS: Section[] = [
  {
    _id: 'd-hero', type: 'theme_section', settings: { sectionKey: 'gravity.hero_banner', bgText: 'Style Your Clothing With Us', height: 'half' },
    blocks: [{ _id: 'd-slide', type: 'theme_block', settings: { blockKey: 'gravity.hero_banner.slide', heading: 'INSULATED JACKETS FOR EVERYDAY WEAR', text: 'Warm, light and made to move with you.', buttonLabel: 'Shop now', bgColor: '#252525', textColor: '#ffffff' } }],
  },
  { _id: 'demo-products', type: 'featured_products', settings: { heading: 'TRENDING // NOW' }, blocks: [] },
  {
    _id: 'd-banner', type: 'theme_section', settings: { sectionKey: 'gravity.image_banner', heading: 'Discover the latest', subheading: 'New season', buttonLabel: 'Shop now', imageUrl: IMG(1536619) },
    blocks: [],
  },
  {
    _id: 'd-multi', type: 'theme_section', settings: { sectionKey: 'gravity.multicolumn' },
    blocks: [
      { _id: 'm1', type: 'theme_block', settings: { blockKey: 'gravity.multicolumn.item', imageUrl: IMG(994523), heading: 'Everyday basics', text: 'Soft layers for every day.', buttonLabel: 'Shop' } },
      { _id: 'm2', type: 'theme_block', settings: { blockKey: 'gravity.multicolumn.item', imageUrl: IMG(1126993), heading: 'Smart casual', text: 'Easy pieces that work anywhere.', buttonLabel: 'Shop' } },
      { _id: 'm3', type: 'theme_block', settings: { blockKey: 'gravity.multicolumn.item', imageUrl: IMG(2220316), heading: 'Outerwear', text: 'Warm, light and made to move.', buttonLabel: 'Shop' } },
    ],
  },
  {
    _id: 'd-news', type: 'theme_section', settings: { sectionKey: 'gravity.newsletter' }, blocks: [],
  },
  {
    _id: 'd-tiles', type: 'theme_section', settings: { sectionKey: 'gravity.promo_tiles', columns: 3, height: 360, spacingTop: 40, spacingBottom: 40 },
    blocks: [
      { _id: 't1', type: 'theme_block', settings: { blockKey: 'gravity.promo_tiles.tile', imageUrl: IMG(1536619), heading: 'New season', text: 'Fresh arrivals', buttonLabel: 'Shop now' } },
      { _id: 't2', type: 'theme_block', settings: { blockKey: 'gravity.promo_tiles.tile', imageUrl: IMG(994523), heading: 'Sale', text: 'Up to 40% off', buttonLabel: 'Explore' } },
      { _id: 't3', type: 'theme_block', settings: { blockKey: 'gravity.promo_tiles.tile', imageUrl: IMG(1126993), heading: 'Accessories', text: 'Finish the look', buttonLabel: 'View' } },
    ],
  },
];

export const GRAVITY_DEMO_PRODUCTS = [
  { name: 'Bold Orange Blazer', price: '$304.00', img: IMG(1536619) },
  { name: 'Striped Sleeveless Top', price: '$19.00', img: IMG(994523) },
  { name: 'Casual Beige Shorts', price: '$49.00', img: IMG(1126993) },
  { name: 'Olive Green Trousers', price: '$37.00', img: IMG(2220316) },
];
