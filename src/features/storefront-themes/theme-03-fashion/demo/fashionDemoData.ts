import type { Section } from '@/api/services/storefrontTypes';

/** Sample content for the Theme Library preview only. Photos live in /public/theme-demo/maison. */
export const FASHION_DEMO_STORE = {
  name: 'Maison',
  tagline: 'Modern style, made to be worn',
  description: 'A clean, image-led storefront for fashion and apparel brands.',
};

const IMG = '/theme-demo/maison';

export const DEMO_PRODUCTS = [
  { _id: 'p1', name: 'Belted trench coat', slug: 'belted-trench-coat', tag: 'outerwear', price: '$189', comparePrice: '$240', percentOff: 21, rating: 4.8, image: `${IMG}/trench-2.jpg`, second: `${IMG}/trench-1.jpg`, soldOut: false, variants: [{ _id: 'v1', name: 'S', price: 189 }, { _id: 'v2', name: 'M', price: 189 }, { _id: 'v3', name: 'L', price: 189 }] },
  { _id: 'p2', name: 'Tailored wool trousers', slug: 'tailored-wool-trousers', tag: 'trousers', price: '$98', comparePrice: null, percentOff: 0, rating: 4.6, image: `${IMG}/trouser-1.jpg`, second: undefined, soldOut: false, variants: [{ _id: 'v4', name: '28', price: 98 }, { _id: 'v5', name: '30', price: 98 }, { _id: 'v6', name: '32', price: 98 }] },
  { _id: 'p3', name: 'Leather tote bag', slug: 'leather-tote-bag', tag: 'bags', price: '$215', comparePrice: null, percentOff: 0, rating: 4.9, image: `${IMG}/bag-1.jpg`, second: undefined, soldOut: false, variants: [{ _id: 'v7', name: 'One size', price: 215 }] },
  { _id: 'p4', name: 'Black crossbody bag', slug: 'black-crossbody-bag', tag: 'bags', price: '$132', comparePrice: '$165', percentOff: 20, rating: 4.7, image: `${IMG}/bag-2.jpg`, second: undefined, soldOut: false, variants: [{ _id: 'v8', name: 'One size', price: 132 }] },
  { _id: 'p5', name: 'Automatic leather watch', slug: 'automatic-leather-watch', tag: 'accessories', price: '$280', comparePrice: null, percentOff: 0, rating: 4.8, image: `${IMG}/watch-1.jpg`, second: undefined, soldOut: false, variants: [{ _id: 'v9', name: 'One size', price: 280 }] },
  { _id: 'p6', name: 'Gold solitaire pendant', slug: 'gold-solitaire-pendant', tag: 'jewellery', price: '$74', comparePrice: null, percentOff: 0, rating: 4.9, image: `${IMG}/necklace-1.jpg`, second: undefined, soldOut: false, variants: [{ _id: 'v10', name: 'One size', price: 74 }] },
  { _id: 'p7', name: 'Hammered gold cuff', slug: 'hammered-gold-cuff', tag: 'jewellery', price: '$58', comparePrice: null, percentOff: 0, rating: 4.5, image: `${IMG}/bracelet-1.jpg`, second: undefined, soldOut: false, variants: [{ _id: 'v11', name: 'One size', price: 58 }] },
  { _id: 'p8', name: 'Textured wool coat', slug: 'textured-wool-coat', tag: 'outerwear', price: '$245', comparePrice: null, percentOff: 0, rating: 4.7, image: `${IMG}/trench-1.jpg`, second: undefined, soldOut: true, variants: [{ _id: 'v12', name: 'S', price: 245 }, { _id: 'v13', name: 'M', price: 245 }] },
];

export const DEMO_CATEGORIES = [
  { name: 'Apparel', count: 48, image: `${IMG}/cat-apparel.jpg` },
  { name: 'Bags', count: 22, image: `${IMG}/cat-bags.jpg` },
  { name: 'Accessories', count: 36, image: `${IMG}/cat-accessories.jpg` },
  { name: 'Watches', count: 14, image: `${IMG}/watch-1.jpg` },
];

export const FASHION_DEMO_SECTIONS: Section[] = [
  {
    _id: 'd-hero', type: 'hero', settings: { heightPreset: 'large', autoplay: false, pagination: 'dots', showArrows: false }, blocks: [
      { _id: 'd-hero-1', type: 'hero_slide', settings: { imageUrl: `${IMG}/story.jpg`, focalPoint: 'center', heading: 'Modern style for every day', subheading: 'Considered pieces in honest fabrics, made to be worn on repeat.', ctaText: 'Shop the collection', ctaLink: { linkType: 'home' }, contentAlign: 'left', overlayOpacity: 25 } },
      { _id: 'd-hero-2', type: 'hero_slide', settings: { imageUrl: `${IMG}/style-guide.jpg`, focalPoint: 'center', heading: 'Soft layers for slow weekends', subheading: 'Knitwear and linen in a quiet, neutral palette.', ctaText: 'Explore the edit', ctaLink: { linkType: 'home' }, contentAlign: 'left', overlayOpacity: 25 } },
    ],
  },
  {
    _id: 'd-badges', type: 'trust_badges', settings: {}, blocks: [
      { _id: 'b1', type: 'trust_badge_item', settings: { icon: 'truck', text: 'Free shipping over $75' } },
      { _id: 'b2', type: 'trust_badge_item', settings: { icon: 'refresh', text: '30-day returns' } },
      { _id: 'b3', type: 'trust_badge_item', settings: { icon: 'shield', text: 'Secure checkout' } },
      { _id: 'b4', type: 'trust_badge_item', settings: { icon: 'headphones', text: 'Friendly support' } },
    ],
  },
  { _id: 'demo-categories', type: 'featured_category_grid', settings: { heading: 'Shop by category' }, blocks: [] },
  { _id: 'demo-products', type: 'featured_products', settings: { heading: 'New arrivals' }, blocks: [] },
  {
    _id: 'd-story', type: 'image_with_text', settings: { heading: '' }, blocks: [
      { _id: 'i1', type: 'image_text_pair', settings: { imageUrl: `${IMG}/cat-apparel.jpg`, heading: 'Made to last, designed to layer', body: 'We work with small mills and keep our runs short, so every piece is cut with care and sold at an honest price.', ctaText: 'Our story', ctaLink: { linkType: 'home' }, imagePosition: 'left' } },
    ],
  },
  { _id: 'd-marquee', type: 'marquee', settings: { speed: 'medium', direction: 'left', pauseOnHover: true }, blocks: ['Free shipping over $75', 'New season arrivals', '30-day returns', 'Made to last'].map((text, i) => ({ _id: 'm' + i, type: 'marquee_item', settings: { text } })) },
  {
    _id: 'd-quotes', type: 'testimonials', settings: { heading: 'Loved by our customers' }, blocks: [
      { _id: 't1', type: 'testimonial', settings: { quote: 'The fit and the fabric are exactly what I hoped for. I wear the trousers every week.', authorName: 'Amelia R.', rating: 5 } },
      { _id: 't2', type: 'testimonial', settings: { quote: 'Fast delivery and beautiful packaging. The bag looks even better in person.', authorName: 'Daniel K.', rating: 5 } },
      { _id: 't3', type: 'testimonial', settings: { quote: 'Easy returns and friendly support. Will definitely order again.', authorName: 'Sofia M.', rating: 5 } },
    ],
  },
  { _id: 'd-news', type: 'newsletter', settings: { heading: 'Stay in the loop', subtext: 'Be first to hear about new arrivals and offers.' }, blocks: [] },
];