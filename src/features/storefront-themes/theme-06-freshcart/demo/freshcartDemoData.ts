import type { Section } from '@/api/services/storefrontTypes';

/** Sample content for the Theme Library preview card only (never shown on a real store). */
export const FRESHCART_DEMO_STORE = {
  name: 'Fresh Market',
  tagline: 'Fresh groceries delivered to your door.',
  description: 'Your everyday supermarket for fresh produce, pantry staples and more.',
};

export const FRESHCART_DEMO_SECTIONS: Section[] = [
  { _id: 'd-hero0', type: 'hero', settings: { heightPreset: 'large', autoplay: false, pagination: 'dots' }, blocks: [{ _id: 'hs1', type: 'hero_slide', settings: { heading: 'Fresh groceries, delivered daily', subheading: 'Farm-fresh produce, pantry staples and household essentials at great prices.', ctaText: 'Shop now', contentAlign: 'left' } }] },
  { _id: 'd-hero', type: 'theme_section', settings: { sectionKey: 'freshcart.category_tabs' }, blocks: [] },
  { _id: 'demo-products', type: 'featured_products', settings: { heading: 'Featured products', subheading: 'This week’s freshest picks.' }, blocks: [] },
  {
    _id: 'd-highlights',
    type: 'theme_section',
    settings: { sectionKey: 'freshcart.highlights', eyebrow: 'Why shop with us', heading: 'Everything you need, in one place.' },
    blocks: [
      { _id: 'h1', type: 'theme_block', settings: { blockKey: 'freshcart.highlights.item', title: 'Fresh daily', description: 'Produce picked and delivered every morning.' } },
      { _id: 'h2', type: 'theme_block', settings: { blockKey: 'freshcart.highlights.item', title: 'Low prices', description: 'Everyday value on the brands you love.' } },
      { _id: 'h3', type: 'theme_block', settings: { blockKey: 'freshcart.highlights.item', title: 'Free delivery', description: 'On orders over $35, right to your door.' } },
    ],
  },
  {
    _id: 'd-bento', type: 'theme_section',
    settings: { sectionKey: 'freshcart.bento', eyebrow: 'Shop by aisle', heading: 'Aisles for every need.' },
    blocks: [
      { _id: 'b1', type: 'theme_block', settings: { blockKey: 'freshcart.bento.tile', title: 'Fruit & Veg', size: 'wide', tone: 'light', link: { type: 'none' } } },
      { _id: 'b2', type: 'theme_block', settings: { blockKey: 'freshcart.bento.tile', title: '500+', caption: 'Products in store', size: 'small', tone: 'stat' } },
      { _id: 'b3', type: 'theme_block', settings: { blockKey: 'freshcart.bento.tile', title: 'Bakery', size: 'normal', tone: 'light' } },
    ],
  },
  {
    _id: 'd-sim', type: 'theme_section',
    settings: { sectionKey: 'freshcart.simulation', label: 'Popular' },
    blocks: ['Vegetables', 'Fruits', 'Dairy', 'Bakery', 'Pantry'].map((title, i) => ({ _id: 'z' + i, type: 'theme_block', settings: { blockKey: 'freshcart.simulation.zone', title } })),
  },
  { _id: 'd-statement', type: 'theme_section', settings: { sectionKey: 'freshcart.statement', heading: 'Freshness you can count on' }, blocks: [] },
] as unknown as Section[];