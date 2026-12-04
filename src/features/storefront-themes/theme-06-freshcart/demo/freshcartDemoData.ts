import type { Section } from '@/api/services/storefrontTypes';

/** Sample content for the Theme Library preview card only (never shown on a real store). */
export const FRESHCART_DEMO_STORE = {
  name: 'Fresh Market',
  tagline: 'Fresh groceries delivered to your door.',
  description: 'Your everyday supermarket for fresh produce, pantry staples and more.',
};

// FreshCart Home Default: full-width hero slider → Featured Categories → 2 promo cards → Popular Products → Daily Best Sells → features strip.
export const FRESHCART_DEMO_SECTIONS: Section[] = [
  {
    _id: 'd-hero',
    type: 'hero',
    settings: { heightPreset: 'default', autoplay: true, pagination: 'dots', showArrows: false },
    blocks: [
      { _id: 'hs1', type: 'hero_slide', settings: { badge: 'Opening Sale Discount 50%', heading: 'SuperMarket For Fresh Grocery', subheading: 'Introduced a new model for online grocery shopping and convenient home delivery.', ctaText: 'Shop Now', contentAlign: 'left' } },
      { _id: 'hs2', type: 'hero_slide', settings: { badge: 'Free Shipping - orders over $100', heading: 'Free Shipping on orders over $100', subheading: 'Free Shipping to First-Time Customers Only, after promotions and discounts are applied.', ctaText: 'Shop Now', contentAlign: 'left' } },
    ],
  },
  { _id: 'd-category', type: 'featured_category_grid', settings: { heading: 'Featured Categories', columns: 6 }, blocks: [] },
  {
    _id: 'd-promo',
    type: 'promo_cards',
    settings: { columns: 2 },
    blocks: [
      { _id: 'dp1', type: 'promo_card', settings: { heading: 'Fruits & Vegetables', subheading: 'Get Upto 30% Off', ctaText: 'Shop Now' } },
      { _id: 'dp2', type: 'promo_card', settings: { heading: 'Freshly Baked Buns', subheading: 'Get Upto 25% Off', ctaText: 'Shop Now' } },
    ],
  },
  {
    _id: 'd-exclusive',
    type: 'promo_cards',
    settings: { display: 'slider', columns: 3, layout: 'image-top', cardHeight: 0, contentAlign: 'left', contentPosition: 'top', headingSize: 26 },
    blocks: [
      { _id: 'de1', type: 'promo_card', settings: { eyebrow: 'Exclusive Offer 15%', heading: 'Best Online Deals, Free Stuff', body: 'Only on this week... Don’t miss\nStart from $5.99', ctaText: 'Get Best Deal', ctaStyle: 'solid' } },
      { _id: 'de2', type: 'promo_card', settings: { eyebrow: 'Exclusive Offer 35%', heading: 'Chocozay wafer-rolls Deals', body: 'Only on this week... Don’t miss\nStart from $34.99', ctaText: 'Shop Deals Now', ctaStyle: 'solid' } },
      { _id: 'de3', type: 'promo_card', settings: { eyebrow: 'Exclusive Offer 20%', heading: 'Cokoladni Kolutici Lasta', body: 'Only on this week... Don’t miss\nStart from $5.99', ctaText: 'Shop This Week Offer', ctaStyle: 'solid' } },
    ],
  },
  { _id: 'demo-products', type: 'featured_products', settings: { heading: 'Popular Products' }, blocks: [] },
  {
    _id: 'd-daily-best',
    type: 'theme_section',
    settings: {
      sectionKey: 'freshcart.daily_best_sells',
      heading: 'Daily Best Sells',
      promoHeading: '100% Organic Coffee Beans',
      promoText: 'Get Upto 30% Off',
      promoCtaText: 'Shop Now',
    },
    blocks: [
      { _id: 'db1', type: 'product', settings: { title: 'Organic Apples', price: '$4.99', compareAt: '$6.99', ctaText: 'Add' } },
      { _id: 'db2', type: 'product', settings: { title: 'Fresh Milk', price: '$2.49', compareAt: '$3.49', ctaText: 'Add' } },
      { _id: 'db3', type: 'product', settings: { title: 'Whole Wheat Bread', price: '$1.99', compareAt: '$2.99', ctaText: 'Add' } },
    ],
  },
  {
    _id: 'd-features',
    type: 'feature_list',
    settings: { heading: '' },
    blocks: [
      { _id: 'ft1', type: 'feature_item', settings: { icon: 'clock', title: '10 minute grocery now', description: 'Get your order delivered to your doorstep at the earliest from FreshCart pickup stores near you.' } },
      { _id: 'ft2', type: 'feature_item', settings: { icon: 'gift', title: 'Best Prices & Offers', description: 'Cheaper prices than your local supermarket, great cashback offers to top it off.' } },
      { _id: 'ft3', type: 'feature_item', settings: { icon: 'package', title: 'Wide Assortment', description: 'Choose from 5000+ products across food, personal care, household, bakery and more.' } },
      { _id: 'ft4', type: 'feature_item', settings: { icon: 'refresh', title: 'Easy Returns', description: 'Not satisfied with a product? Return it at the doorstep and get a refund within hours.' } },
    ],
  },
] as unknown as Section[];