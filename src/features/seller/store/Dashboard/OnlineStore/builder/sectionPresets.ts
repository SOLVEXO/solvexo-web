import type { SectionType } from '@/api/services/storefrontTypes';
import { buildGravityHome } from '@/features/storefront-themes/theme-07-gravity/gravityHomeLayout';
import { buildGravityFaqPage } from '@/features/storefront-themes/theme-07-gravity/gravityFaqLayout';
import { buildArtboxHome, buildEverbloomHome, buildGenzHome, buildGoldHome } from '@/features/storefront-themes/theme-07-gravity/gravityPresetLayouts';

export type PresetCategory = 'banners' | 'products' | 'collections' | 'trust' | 'story' | 'reviews' | 'marketing' | 'forms' | 'booking';
export type PresetMock =
  | 'banner' | 'banner-left' | 'strip' | 'slides' | 'countdown' | 'products' | 'products-3' | 'spotlight' | 'tiles'
  | 'products-banner' | 'products-banner-right' | 'products-banner-top'
  | 'badges' | 'columns' | 'steps' | 'rows' | 'text' | 'quotes' | 'gallery' | 'newsletter' | 'marquee' | 'faq' | 'blog' | 'video' | 'form';

export interface SectionPreset {
  id: string;
  type: SectionType;
  category: PresetCategory;
  name: string;
  description: string;
  mock: PresetMock;
  /** Built when picked, so dates (countdowns) start from "now". Sample text only — never images the merchant didn't choose. */
  build: () => { settings: Record<string, unknown>; blocks: { type: string; settings: Record<string, unknown> }[] };
}

export const PRESET_CATEGORIES: { id: PresetCategory; label: string }[] = [
  { id: 'banners', label: 'Banners' },
  { id: 'products', label: 'Products' },
  { id: 'collections', label: 'Collections' },
  { id: 'trust', label: 'Trust' },
  { id: 'story', label: 'Brand story' },
  { id: 'reviews', label: 'Reviews & social' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'forms', label: 'Forms' },
  { id: 'booking', label: 'Appointments' },
];

const shopLink = { linkType: 'home' };
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const only = (settings: Record<string, unknown>) => () => ({ settings, blocks: [] });

/** Whole-page starting points: a list of section designs added together, in order. */
export const PAGE_LAYOUTS: { id: string; name: string; description: string; presets: string[]; /** Only offered on this theme (omitted = every theme). */ themeId?: string; /** 'product' = only on the product template; omitted = every other template. */ scope?: 'product'; /** Builds the sections directly (theme-defined sections that have no shared preset). */ build?: () => { type: SectionType; settings: Record<string, unknown>; blocks: { type: string; settings: Record<string, unknown> }[] }[] }[] = [
  { id: 'gravity-home', themeId: 'theme-07-gravity', name: 'Gravity · Home', description: 'Hero, categories, trending, stair slider, best sellers, banner, tabs, reviews, sign-up, gallery', presets: [], build: buildGravityHome },
  { id: 'gravity-faq', themeId: 'theme-07-gravity', name: 'Gravity · FAQ page', description: 'Three question groups beside photos and a contact banner. Use on a page with the address "faqs".', presets: [], build: buildGravityFaqPage },
  { id: 'gravity-artbox-home', themeId: 'theme-07-gravity', name: 'Gravity · Artbox home', description: 'Art gallery look: premium hero, collections, trending, story, countdown, journal', presets: [], build: buildArtboxHome },
  { id: 'gravity-gold-home', themeId: 'theme-07-gravity', name: 'Gravity · Gold home', description: 'Jewellery look: luxury marquee, slider, banners, hotspots, features, reviews', presets: [], build: buildGoldHome },
  { id: 'gravity-everbloom-home', themeId: 'theme-07-gravity', name: 'Gravity · Everbloom home', description: 'Garden look: timeline, collections, rich text, before/after, story', presets: [], build: buildEverbloomHome },
  { id: 'gravity-genz-home', themeId: 'theme-07-gravity', name: 'Gravity · GenZ home', description: 'Playful look: hover grid, picks, timeline, accordion banner, quick links', presets: [], build: buildGenzHome },
  // ── Maison (theme-03-fashion) ──
  { id: 'maison-editorial', themeId: 'theme-03-fashion', name: 'Maison · Editorial', description: 'Slideshow, trust row, new arrivals, story, reviews, sign-up',
    presets: ['hero-slides', 'trust-4', 'products-new', 'story-rows', 'reviews-3', 'newsletter-offer'] },
  { id: 'maison-catalogue', themeId: 'theme-03-fashion', name: 'Maison · Catalogue', description: 'Big banner, collections, best sellers, offer strip, gallery',
    presets: ['banner-hero', 'collections-grid', 'products-best', 'marquee-offers', 'social-gallery', 'newsletter-offer'] },
  { id: 'maison-minimal', themeId: 'theme-03-fashion', name: 'Maison · Minimal', description: 'Statement, a few best sellers, brand film, sign-up',
    presets: ['story-statement', 'products-best', 'brand-video', 'newsletter-offer'] },
  { id: 'maison-product-classic', themeId: 'theme-03-fashion', scope: 'product', name: 'Maison · Classic product page', description: 'Related products, benefits, reviews',
    presets: ['related-also-like', 'benefits-3', 'reviews-3'] },
  { id: 'maison-product-lookbook', themeId: 'theme-03-fashion', scope: 'product', name: 'Maison · Complete the look', description: 'Complete the look, trust row, FAQ',
    presets: ['related-complete-look', 'trust-4', 'faq-basics'] },
  { id: 'maison-product-minimal', themeId: 'theme-03-fashion', scope: 'product', name: 'Maison · Minimal product page', description: 'Just a related-products row',
    presets: ['related-also-like'] },
  // ── Tech Store (theme-04-tech): uses only designs that exist for every theme; the Tech-only sections are added from "Add section". ──
  { id: 'tech-home', themeId: 'theme-04-tech', name: 'Tech Store · Home', description: 'Slideshow, new products, categories, best sellers, benefits, reviews, sign-up',
    presets: ['hero-slides', 'products-new', 'categories-grid', 'products-best', 'benefits-3', 'reviews-3', 'newsletter-offer'] },
  { id: 'tech-home-deals', themeId: 'theme-04-tech', name: 'Tech Store · Deals', description: 'Offer strip, big banner, sale products, sale timer, trending',
    presets: ['marquee-offers', 'banner-hero', 'products-sale', 'countdown-sale', 'products-trending', 'faq-basics'] },
  { id: 'tech-product-classic', themeId: 'theme-04-tech', scope: 'product', name: 'Tech Store · Product page', description: 'Related products, benefits, reviews',
    presets: ['related-also-like', 'benefits-3', 'reviews-3'] },
  // ── Service (theme-08-service): shared designs only; its own Services, Process, Pricing, Portfolio... sections are added from "Add section". ──
  { id: 'service-home', themeId: 'theme-08-service', name: 'Service · Home', description: 'Big banner, service cards, benefits, reviews, common questions',
    presets: ['banner-hero', 'booking-cards', 'benefits-3', 'reviews-3', 'faq-basics'] },
  { id: 'service-clinic', themeId: 'theme-08-service', name: 'Service · Clinic', description: 'Big banner, service cards, benefits, the team, numbers, reviews, common questions, contact form',
    presets: ['banner-hero', 'booking-cards', 'benefits-3', 'team-3', 'stats-4', 'reviews-3', 'faq-basics', 'form-contact'] },
  { id: 'appointments-home', name: 'Appointments · Home', description: 'Big banner, service cards, benefits, reviews, common questions',
    presets: ['banner-hero', 'booking-cards', 'benefits-3', 'reviews-3', 'faq-basics'] },
  { id: 'appointments-clinic', name: 'Appointments · Clinic or salon', description: 'Banner, price list, benefits, reviews, contact form',
    presets: ['banner-hero', 'booking-list', 'benefits-3', 'reviews-3', 'form-contact'] },
  { id: 'appointments-quick', name: 'Appointments · Simple', description: 'Quick booking bar, service cards, common questions',
    presets: ['booking-quick', 'booking-cards', 'faq-basics'] },
  { id: 'service-landing', themeId: 'theme-08-service', name: 'Service · Landing page', description: 'Banner, benefits, reviews, sign-up',
    presets: ['banner-hero', 'benefits-3', 'reviews-3', 'newsletter-offer'] },
  // ── Ledup (theme-05-ledup): only designs its renderers draw (banner, product row, collections, benefit cards, statement). ──
  { id: 'ledup-home', themeId: 'theme-05-ledup', name: 'Ledup · Home', description: 'Big banner, new products, collections, benefit cards, statement',
    presets: ['banner-hero', 'products-new', 'collections-grid', 'benefits-3', 'story-statement'] },
  { id: 'ledup-home-catalogue', themeId: 'theme-05-ledup', name: 'Ledup · Catalogue', description: 'Collections first, then best sellers and benefit cards',
    presets: ['collections-grid', 'products-best', 'benefits-3'] },
  { id: 'fashion', name: 'Fashion & lifestyle', description: 'Big banner, new arrivals, collections, story, reviews, sign-up',
    presets: ['banner-hero', 'trust-4', 'products-new', 'collections-grid', 'story-rows', 'reviews-3', 'social-gallery', 'newsletter-offer'] },
  { id: 'electronics', name: 'Electronics & gadgets', description: 'Slideshow, categories, best sellers, sale timer, FAQ',
    presets: ['hero-slides', 'categories-grid', 'products-best', 'countdown-sale', 'products-trending', 'benefits-3', 'faq-basics', 'newsletter-offer'] },
  { id: 'grocery', name: 'Grocery & daily needs', description: 'Offer strip, categories, deals, how it works, FAQ',
    presets: ['marquee-offers', 'banner-promo', 'categories-grid', 'products-sale', 'products-new', 'how-it-works', 'faq-basics'] },
  { id: 'beauty', name: 'Beauty & skincare', description: 'Editorial banner, spotlight, benefits, reviews, blog',
    presets: ['banner-left', 'product-spotlight', 'products-best', 'benefits-3', 'reviews-3', 'blog-latest', 'newsletter-offer'] },
  { id: 'minimal', name: 'Minimal brand', description: 'Statement, a few products, story and sign-up',
    presets: ['banner-hero', 'story-statement', 'products-best', 'brand-video', 'newsletter-offer'] },
];

export const SECTION_PRESETS: SectionPreset[] = [
  // ── Banners ──
  { id: 'banner-hero', type: 'image_banner', category: 'banners', name: 'Big hero banner', description: 'Full-height image with a centred headline and button', mock: 'banner',
    build: only({ imageUrl: '', heading: 'New season, new arrivals', subheading: 'Fresh styles picked for you — shop the latest collection.', ctaText: 'Shop now', ctaLink: shopLink, heightPreset: 'large', contentAlign: 'center', contentPosition: 'middle', overlayOpacity: 35 }) },
  { id: 'banner-left', type: 'image_banner', category: 'banners', name: 'Banner, text on the left', description: 'Editorial look with the words on one side', mock: 'banner-left',
    build: only({ imageUrl: '', heading: 'Made to last', subheading: 'Quality pieces you will reach for every day.', ctaText: 'Explore', ctaLink: shopLink, heightPreset: 'medium', contentAlign: 'left', contentPosition: 'middle', overlayOpacity: 25 }) },
  { id: 'banner-promo', type: 'image_banner', category: 'banners', name: 'Slim promo banner', description: 'A short strip for an offer', mock: 'strip',
    build: only({ imageUrl: '', heading: 'Free delivery on your first order', subheading: '', ctaText: 'Start shopping', ctaLink: shopLink, heightPreset: 'small', contentAlign: 'center', contentPosition: 'middle', overlayOpacity: 30 }) },
  { id: 'hero-slides', type: 'hero', category: 'banners', name: 'Slideshow', description: 'Several images that rotate, with arrows', mock: 'slides',
    build: only({ heightPreset: 'large', autoplay: true, autoplaySeconds: 6, showArrows: true, showPauseButton: false, pagination: 'dots', transition: 'fade' }) },
  { id: 'countdown-sale', type: 'drop_countdown', category: 'banners', name: 'Sale countdown', description: 'Live timer to the end of your sale', mock: 'countdown',
    build: () => ({ settings: { heading: 'Mega sale ends soon', subheading: 'Up to 50% off — while stocks last', targetDate: inDays(7), ctaText: 'Shop the sale', ctaLink: shopLink, endedText: 'The sale has ended' }, blocks: [] }) },

  // ── Products ──
  { id: 'products-new', type: 'featured_products', category: 'products', name: 'New arrivals', description: 'Your latest products in a 4-column grid', mock: 'products',
    build: only({ heading: 'New arrivals', source: 'newArrivals', limit: 8, columns: 4 }) },
  { id: 'products-best', type: 'featured_products', category: 'products', name: 'Best sellers', description: 'Your top sellers, 3 large cards per row', mock: 'products-3',
    build: only({ heading: 'Best sellers', source: 'bestsellers', limit: 6, columns: 3 }) },
  { id: 'products-banner-left', type: 'featured_products', category: 'products', name: 'Products with banner (banner on the left)', description: 'A tall picture banner beside a grid of products. Move it, resize it and change every word afterwards.', mock: 'products-banner',
    build: only({ heading: 'Shop the collection', source: 'bestsellers', limit: 6, columns: 3, sideBannerOn: true, sideBannerPosition: 'left', sideBannerSpan: 1, sideBannerHeight: 'match', sideBannerHeading: 'Play with passion', sideBannerText: 'Gear picked for every game.', sideBannerButton: 'Shop collection', sideBannerLink: shopLink, sideBannerMobile: 'above' }) },
  { id: 'products-banner-right', type: 'featured_products', category: 'products', name: 'Products with banner (banner on the right)', description: 'Products first, a picture banner on the right side', mock: 'products-banner-right',
    build: only({ heading: 'Shop the collection', source: 'bestsellers', limit: 6, columns: 3, sideBannerOn: true, sideBannerPosition: 'right', sideBannerSpan: 1, sideBannerHeight: 'match', sideBannerHeading: 'New season', sideBannerText: 'Fresh picks just landed.', sideBannerButton: 'Shop now', sideBannerLink: shopLink, sideBannerMobile: 'above' }) },
  { id: 'products-banner-top', type: 'featured_products', category: 'products', name: 'Products with banner (banner above)', description: 'A wide picture banner above a row of products', mock: 'products-banner-top',
    build: only({ heading: 'Shop the collection', source: 'newArrivals', limit: 4, columns: 4, sideBannerOn: true, sideBannerPosition: 'top', sideBannerHeading: 'Weekend offer', sideBannerText: 'Up to 30% off selected items.', sideBannerButton: 'Shop the offer', sideBannerLink: shopLink, sideBannerMobile: 'above' }) },
  { id: 'related-also-like', type: 'related_products', category: 'products', name: 'You may also like', description: 'Other products from the same category (product page only)', mock: 'products',
    build: only({ heading: 'You may also like', source: 'related', limit: 4, columns: 4 }) },
  { id: 'related-complete-look', type: 'related_products', category: 'products', name: 'Complete the look', description: 'Products you pick to go with each product (product page only)', mock: 'products-3',
    build: only({ heading: 'Complete the look', source: 'complementary', limit: 3, columns: 3 }) },
  { id: 'products-sale', type: 'featured_products', category: 'products', name: 'On sale', description: 'Products with a discount price', mock: 'products',
    build: only({ heading: 'On sale now', source: 'onSale', limit: 8, columns: 4 }) },
  { id: 'products-trending', type: 'featured_products', category: 'products', name: 'Trending now', description: 'What shoppers are looking at most', mock: 'products',
    build: only({ heading: 'Trending now', source: 'trending', limit: 4, columns: 4 }) },
  { id: 'product-spotlight', type: 'featured_product', category: 'products', name: 'Product spotlight', description: 'One product shown big with its price', mock: 'spotlight',
    build: only({ heading: 'Customer favourite', productIds: [] }) },

  // ── Collections ──
  { id: 'collections-grid', type: 'collection_list', category: 'collections', name: 'Shop by collection', description: 'Image tiles for your collections', mock: 'tiles',
    build: only({ heading: 'Shop by collection', columns: 3, limit: 6, imageRatio: 'portrait', showDescription: false }) },
  { id: 'collections-set-picker', type: 'collection_list', category: 'collections', name: 'Complete set picker (grade / class)', description: 'Customers click a card (e.g. Grade-1) to see only its products and add them all to the cart in one click', mock: 'columns',
    build: () => ({ settings: { heading: 'Build a complete set', columns: 4, cardStyle: 'bordered', tileStyle: 'simple', textAlign: 'left', clickAction: 'show_products', showSubtotal: true, productColumns: 4 }, blocks: [
      { type: 'collection_item', settings: { title: '', description: '', ctaText: '' } },
      { type: 'collection_item', settings: { title: '', description: '', ctaText: '' } },
      { type: 'collection_item', settings: { title: '', description: '', ctaText: '' } },
      { type: 'collection_item', settings: { title: '', description: '', ctaText: '' } },
    ] }) },
  { id: 'collections-cards', type: 'collection_list', category: 'collections', name: 'Collection cards with buttons', description: 'Hand-picked cards: emoji or image, title, text and a button each', mock: 'columns',
    build: () => ({ settings: { heading: 'Explore our collections', columns: 3, cardStyle: 'bordered', buttonStyle: 'solid', tileStyle: 'simple' }, blocks: [
      { type: 'collection_item', settings: { title: '', description: '', ctaText: 'Shop now →' } },
      { type: 'collection_item', settings: { title: '', description: '', ctaText: 'Shop now →' } },
      { type: 'collection_item', settings: { title: '', description: '', ctaText: 'Shop now →' } },
    ] }) },
  { id: 'categories-grid', type: 'featured_category_grid', category: 'collections', name: 'Shop by category', description: 'Square tiles for your categories', mock: 'tiles',
    build: only({ heading: 'Shop by category', categoryIds: [], columns: 4, imageRatio: 'square' }) },

  // ── Trust ──
  { id: 'trust-4', type: 'trust_badges', category: 'trust', name: 'Why buy from us', description: 'Delivery, returns, secure payment, support', mock: 'badges',
    build: () => ({ settings: {}, blocks: [
      { type: 'trust_badge_item', settings: { icon: 'truck', text: 'Fast delivery nationwide' } },
      { type: 'trust_badge_item', settings: { icon: 'refresh', text: 'Easy 7-day returns' } },
      { type: 'trust_badge_item', settings: { icon: 'lock', text: 'Secure checkout' } },
      { type: 'trust_badge_item', settings: { icon: 'headset', text: 'Help 7 days a week' } },
    ] }) },
  { id: 'benefits-3', type: 'multicolumn', category: 'trust', name: 'Three benefits', description: 'Three short reasons to choose you', mock: 'columns',
    build: () => ({ settings: { heading: 'Why customers love us', columns: 3, textAlign: 'center' }, blocks: [
      { type: 'multicolumn_column', settings: { heading: 'Original products', body: 'Every item is checked before it ships.' } },
      { type: 'multicolumn_column', settings: { heading: 'Cash on delivery', body: 'Pay when your order reaches your door.' } },
      { type: 'multicolumn_column', settings: { heading: 'Real support', body: 'Questions? We reply within a few hours.' } },
    ] }) },

  { id: 'mosaic-featured', type: 'image_mosaic', category: 'collections', name: 'Image mosaic (one big, rest small)', description: 'A big image beside smaller ones, each linkable — you set sizes and links', mock: 'tiles',
    build: () => ({
      settings: { columns: 4, mobileColumns: 2, gap: 8, rowHeight: 180, hover: 'zoom', fit: 'cover' },
      blocks: [
        { type: 'mosaic_image', settings: { imageUrl: '', colSpan: 2, rowSpan: 2 } },
        ...[1, 2, 3, 4].map(() => ({ type: 'mosaic_image', settings: { imageUrl: '', colSpan: 1, rowSpan: 1 } })),
      ],
    }) },
  { id: 'product-tabs-new', type: 'product_tabs', category: 'products', name: 'Product tabs (pills)', description: 'A heading with pill tabs under it: New arrivals, Best sellers, On sale. Change each tab to any collection or category.', mock: 'products',
    build: () => ({
      settings: { heading: 'New products', columns: 4, limit: 8, tabStyle: 'pills', tabAlign: 'left' },
      blocks: [['New arrivals', 'newArrivals'], ['Best sellers', 'bestsellers'], ['On sale', 'onSale']].map(([heading, source]) => ({ type: 'collection_column', settings: { source, heading, limit: 8 } })),
    }) },
  { id: 'product-tabs-underline', type: 'product_tabs', category: 'products', name: 'Product tabs (underline)', description: 'Tabs with a thin underline, centred above the products', mock: 'products-3',
    build: () => ({
      settings: { heading: 'Shop our range', columns: 3, limit: 6, tabStyle: 'underline', tabAlign: 'center' },
      blocks: [['New arrivals', 'newArrivals'], ['Best sellers', 'bestsellers'], ['Trending', 'trending']].map(([heading, source]) => ({ type: 'collection_column', settings: { source, heading, limit: 6 } })),
    }) },
  { id: 'collection-columns-4', type: 'collection_columns', category: 'collections', name: 'Collection columns (4 ranges)', description: 'Four columns, each a range heading with a short list of products: photo, name and price', mock: 'columns',
    build: () => ({
      settings: { columns: 4, gap: 32, showHeadingLine: true, showImage: true, imagePosition: 'left', imageSize: 100, titleLines: 3, showOldPrice: true },
      blocks: ['First range', 'Second range', 'Third range', 'Fourth range'].map(heading => ({ type: 'collection_column', settings: { source: 'newArrivals', heading, limit: 3 } })),
    }) },
  { id: 'exclusive-offers-slider', type: 'promo_cards', category: 'marketing', name: 'Exclusive offers (slider)', description: 'A single swipeable row of "Exclusive Offer" deal cards — label, heading, "Start from" line and a button, like the FreshCart Creative home', mock: 'tiles',
    build: () => ({
      settings: { heading: '', columns: 3, display: 'slider', layout: 'image-top', cardHeight: 0, gap: 20, contentAlign: 'left', contentPosition: 'top', headingSize: 26 },
      blocks: [
        { type: 'promo_card', settings: { eyebrow: 'Exclusive Offer 15%', heading: 'Best Online Deals, Free Stuff', body: 'Only on this week... Don’t miss\nStart from $5.99', ctaText: 'Get Best Deal', ctaLink: shopLink, ctaStyle: 'solid' } },
        { type: 'promo_card', settings: { eyebrow: 'Exclusive Offer 35%', heading: 'Chocozay wafer-rolls Deals', body: 'Only on this week... Don’t miss\nStart from $34.99', ctaText: 'Shop Deals Now', ctaLink: shopLink, ctaStyle: 'solid' } },
        { type: 'promo_card', settings: { eyebrow: 'Exclusive Offer 20%', heading: 'Cokoladni Kolutici Lasta', body: 'Only on this week... Don’t miss\nStart from $5.99', ctaText: 'Shop This Week Offer', ctaLink: shopLink, ctaStyle: 'solid' } },
      ],
    }) },
  { id: 'deal-cards-2', type: 'promo_cards', category: 'marketing', name: 'Today\'s deals (2 cards)', description: 'Two cards side by side: photo, label, heading, text and a button — each with its own colours', mock: 'tiles',
    build: () => ({
      settings: { heading: 'Today\'s deals', columns: 2, layout: 'image-left', cardHeight: 380, imageWidth: 50, gap: 20, contentPosition: 'spread' },
      blocks: [
        { type: 'promo_card', settings: { eyebrow: 'New arrival', heading: 'Your first deal', body: 'Describe the offer in a sentence or two.', ctaText: 'Shop now', ctaLink: shopLink, ctaStyle: 'solid', bgColor: '#e9e7ee', textColor: '#2a2a6b', buttonBg: '#2a2a6b', buttonText: '#ffffff' } },
        { type: 'promo_card', settings: { eyebrow: 'Limited time', heading: 'Your second deal', body: 'Describe the offer in a sentence or two.', ctaText: 'Shop now', ctaLink: shopLink, ctaStyle: 'outline', bgColor: '#c8c9a8', textColor: '#ffffff', buttonBg: '#ffffff', buttonText: '#2a2a2a' } },
      ],
    }) },
  { id: 'deal-cards-3', type: 'promo_cards', category: 'marketing', name: 'Three offer cards (image on top)', description: 'Three cards with the photo on top and a text panel below', mock: 'tiles',
    build: () => ({
      settings: { columns: 3, layout: 'image-top', cardHeight: 0, gap: 20, contentPosition: 'top', headingSize: 24 },
      blocks: [1, 2, 3].map(n => ({ type: 'promo_card', settings: { heading: `Offer ${n}`, body: 'A short line about this offer.', ctaText: 'View', ctaLink: shopLink, ctaStyle: 'link' } })),
    }) },
  { id: 'deal-card-banner', type: 'promo_cards', category: 'banners', name: 'Wide image card with text over it', description: 'One big card: photo as the background with your text on top', mock: 'banner',
    build: () => ({
      settings: { columns: 1, layout: 'overlay', cardHeight: 420, contentPosition: 'center', contentAlign: 'left', headingSize: 40 },
      blocks: [{ type: 'promo_card', settings: { eyebrow: 'Sale', heading: 'Big seasonal offer', body: 'Tell shoppers why to click.', ctaText: 'Shop the sale', ctaLink: shopLink, ctaStyle: 'solid', overlayOpacity: 35 } }],
    }) },
  { id: 'features-4', type: 'feature_list', category: 'trust', name: 'Feature list', description: 'Icon, title and a line of text for each promise', mock: 'columns',
    build: () => ({ settings: { heading: 'Why shop with us', columns: 4, textAlign: 'left' }, blocks: [
      { type: 'feature_item', settings: { icon: 'truck', title: 'Fast delivery', description: 'Orders leave our shop within 24 hours.' } },
      { type: 'feature_item', settings: { icon: 'refresh', title: 'Easy returns', description: 'Changed your mind? Return within 7 days.' } },
      { type: 'feature_item', settings: { icon: 'shield', title: 'Secure payment', description: 'Pay online safely or on delivery.' } },
      { type: 'feature_item', settings: { icon: 'headphones', title: 'Real support', description: 'A person answers every message.' } },
    ] }) },

  // ── Brand story ──
  { id: 'stats-4', type: 'stats_counter', category: 'story', name: 'Numbers that count', description: 'Big numbers that count up on scroll', mock: 'columns',
    build: () => ({ settings: { heading: 'We in numbers' }, blocks: [
      { type: 'stat_item', settings: { value: '10k+', label: 'Happy customers' } },
      { type: 'stat_item', settings: { value: '4.8', label: 'Average rating' } },
      { type: 'stat_item', settings: { value: '500+', label: 'Products' } },
      { type: 'stat_item', settings: { value: '5', label: 'Years in business' } },
    ] }) },
  { id: 'team-3', type: 'team_grid', category: 'story', name: 'Meet the team', description: 'Photo, name and role for the people behind the brand', mock: 'columns',
    build: () => ({ settings: { heading: 'Meet the team', columns: 3, textAlign: 'center' }, blocks: [
      { type: 'team_member', settings: { name: 'Your name', role: 'Founder', bio: 'Tell customers why you started.', imageUrl: '' } },
      { type: 'team_member', settings: { name: 'Team member', role: 'Designer', bio: 'A line about what they do.', imageUrl: '' } },
      { type: 'team_member', settings: { name: 'Team member', role: 'Customer care', bio: 'A line about what they do.', imageUrl: '' } },
    ] }) },
  { id: 'story-statement', type: 'rich_text', category: 'story', name: 'Brand statement', description: 'A centred heading and a few lines about you', mock: 'text',
    build: () => ({ settings: { heading: 'Our story', alignment: 'center' }, blocks: [
      { type: 'paragraph', settings: { text: 'We started with a simple idea: well-made things at fair prices. Every product is chosen with care, and every order is packed by our own team.' } },
    ] }) },
  { id: 'story-rows', type: 'multirow', category: 'story', name: 'Story in rows', description: 'Image and text rows that alternate sides', mock: 'rows',
    build: () => ({ settings: { heading: '', imageRatio: 'default', alternate: true }, blocks: [
      { type: 'multirow_row', settings: { heading: 'Designed with care', body: 'Each piece starts as a sketch and is tested until it feels right.' } },
      { type: 'multirow_row', settings: { heading: 'Made by real people', body: 'We work with small workshops we know by name.' } },
    ] }) },
  { id: 'how-it-works', type: 'multicolumn', category: 'story', name: 'How it works', description: 'Three numbered steps', mock: 'steps',
    build: () => ({ settings: { heading: 'How it works', columns: 3, textAlign: 'center' }, blocks: [
      { type: 'multicolumn_column', settings: { heading: '1. Choose', body: 'Browse and add what you love to your cart.' } },
      { type: 'multicolumn_column', settings: { heading: '2. Order', body: 'Pay online or choose cash on delivery.' } },
      { type: 'multicolumn_column', settings: { heading: '3. Enjoy', body: 'We deliver to your door in a few days.' } },
    ] }) },
  { id: 'brand-video', type: 'video', category: 'story', name: 'Brand video', description: 'A YouTube, Vimeo or uploaded video', mock: 'video',
    build: only({ heading: 'See how it’s made', videoUrl: '', videoFileUrl: '', aspectRatio: '16:9' }) },

  // ── Reviews & social ──
  { id: 'reviews-3', type: 'testimonials', category: 'reviews', name: 'Customer reviews', description: 'Three star-rated quotes', mock: 'quotes',
    build: () => ({ settings: { heading: 'What our customers say' }, blocks: [
      { type: 'testimonial', settings: { quote: 'Beautiful quality and it arrived in two days. Will order again!', authorName: 'Ayesha K.', authorRole: 'Lahore', rating: 5 } },
      { type: 'testimonial', settings: { quote: 'Exactly like the pictures. Packaging was lovely too.', authorName: 'Hamza R.', authorRole: 'Karachi', rating: 5 } },
      { type: 'testimonial', settings: { quote: 'Great service — they helped me pick the right size.', authorName: 'Sara M.', authorRole: 'Islamabad', rating: 5 } },
    ] }) },
  { id: 'social-gallery', type: 'gallery_grid', category: 'reviews', name: 'Instagram gallery', description: 'A photo grid of your social posts', mock: 'gallery',
    build: only({ heading: 'Follow us on Instagram', columns: 4, imageRatio: 'square' }) },
  { id: 'blog-latest', type: 'blog_posts', category: 'reviews', name: 'From the blog', description: 'Your three latest articles', mock: 'blog',
    build: only({ heading: 'From the blog', limit: 3, imageRatio: 'landscape', viewAllLabel: 'Read all' }) },

  // ── Marketing ──
  { id: 'newsletter-offer', type: 'newsletter', category: 'marketing', name: 'Sign-up with offer', description: 'Collect emails with a first-order discount', mock: 'newsletter',
    build: only({ heading: 'Get 10% off your first order', subtext: 'Join our list for new arrivals and members-only offers.', placeholder: 'Your email address', buttonLabel: 'Get my code', successMessage: 'Check your inbox — your code is on its way.' }) },
  { id: 'marquee-offers', type: 'marquee', category: 'marketing', name: 'Scrolling offers', description: 'A moving strip of short messages', mock: 'marquee',
    build: () => ({ settings: { speed: 'medium', direction: 'left', pauseOnHover: true }, blocks: [
      { type: 'marquee_item', settings: { text: 'Free delivery on your first order' } },
      { type: 'marquee_item', settings: { text: 'Cash on delivery available' } },
      { type: 'marquee_item', settings: { text: 'Easy 7-day returns' } },
    ] }) },
  { id: 'faq-basics', type: 'faq', category: 'marketing', name: 'FAQ', description: 'Answers to the questions shoppers ask most', mock: 'faq',
    build: () => ({ settings: { heading: 'Frequently asked questions', source: 'blocks' }, blocks: [
      { type: 'faq_item', settings: { question: 'How long does delivery take?', answer: 'Most orders arrive in 2–5 working days.' } },
      { type: 'faq_item', settings: { question: 'Can I pay cash on delivery?', answer: 'Yes, cash on delivery is available across the country.' } },
      { type: 'faq_item', settings: { question: 'What is your return policy?', answer: 'You can return unused items within 7 days of delivery.' } },
    ] }) },

  // ── Appointments: the four looks of the Book an appointment section (each theme draws them in its own style; the services come from Appointments) ──
  { id: 'booking-cards', type: 'booking', category: 'booking', name: 'Service cards', description: 'Your services as cards, each with a Book now button', mock: 'tiles',
    build: only({ heading: 'Book an appointment', intro: 'Pick a service and choose a time that suits you.', layout: 'grid', limit: 6, buttonLabel: 'Book now', showPrice: true, showDuration: true, serviceIds: [] }) },
  { id: 'booking-list', type: 'booking', category: 'booking', name: 'Service list', description: 'A clean price list, one service per row', mock: 'rows',
    build: only({ heading: 'Our services', intro: 'Prices and times at a glance.', layout: 'list', limit: 8, buttonLabel: 'Book', showPrice: true, showDuration: true, serviceIds: [] }) },
  { id: 'booking-banner', type: 'booking', category: 'booking', name: 'Featured service banner', description: 'One service in a big banner (pick which one)', mock: 'banner-left',
    build: only({ heading: 'Our most booked service', intro: 'Reserve your spot in a minute.', layout: 'banner', limit: 1, buttonLabel: 'Book now', showPrice: true, showDuration: true, serviceIds: [] }) },
  { id: 'booking-quick', type: 'booking', category: 'booking', name: 'Quick booking bar', description: 'A slim bar: choose a service and start booking', mock: 'strip',
    build: only({ heading: 'Book in a minute', intro: '', layout: 'quick', limit: 6, buttonLabel: 'Book now', showPrice: false, showDuration: false, serviceIds: [] }) },

  // ── Forms (a ready form the seller can edit field by field) ──
  { id: 'form-blank', type: 'contact_form', category: 'forms', name: 'Blank form', description: 'Start from nothing and add only the fields you want', mock: 'form',
    build: only({ intro: '', formName: 'My form', buttonLabel: 'Submit', successMessage: 'Thank you! We received your answers.', fields: [] }) },
  { id: 'form-contact', type: 'contact_form', category: 'forms', name: 'Contact form', description: 'Name, email and message', mock: 'form',
    build: only({ intro: '', formName: 'Contact form', buttonLabel: 'Send message', successMessage: 'Thanks! We will get back to you soon.', fields: [
      { id: 'name', type: 'name', label: 'Name', required: true, width: 'half' },
      { id: 'email', type: 'email', label: 'Email', required: true, width: 'half' },
      { id: 'phone', type: 'phone', label: 'Phone', width: 'half' },
      { id: 'message', type: 'textarea', label: 'Message', required: true },
    ] }) },
  { id: 'form-contact-split', type: 'contact_form', category: 'forms', name: 'Contact page (info card + form)', description: 'Your address, phone, email and social icons beside a full contact form', mock: 'form',
    build: () => ({
      settings: {
        heading: '', intro: '', formName: 'Contact form', buttonLabel: 'Send', successMessage: 'Thanks! We will get back to you soon.',
        showInfo: true, infoPosition: 'left', infoWidth: 42, layoutGap: 24, cardHeading: 'Get in Touch !',
        cardText: 'We are here to help. Whether you have a question about our products, need support or want to work with us, our team is ready to assist you.',
        showIcons: true, showSocial: true, buttonFull: true,
        fields: [
          { id: 'name', type: 'name', label: 'Full Name', placeholder: 'Full Name', required: true },
          { id: 'email', type: 'email', label: 'Email Address', placeholder: 'Enter your email', required: true },
          { id: 'phone', type: 'phone', label: 'Phone Number', placeholder: 'Enter your phone number' },
          { id: 'category', type: 'dropdown', label: 'Category', options: ['General question', 'Order help', 'Wholesale', 'Other'] },
          { id: 'subject', type: 'text', label: 'Subject', placeholder: 'Subject' },
          { id: 'message', type: 'textarea', label: 'Comments', placeholder: 'Comments', required: true },
        ],
      },
      blocks: [
        { type: 'info_item', settings: { kind: 'address', label: '', value: '101, Business Plaza, Internet City' } },
        { type: 'info_item', settings: { kind: 'phone', label: '', value: '+92 300 1234 567' } },
        { type: 'info_item', settings: { kind: 'email', label: '', value: 'info@yourstore.com' } },
      ],
    }) },
  { id: 'form-wholesale', type: 'contact_form', category: 'forms', name: 'Wholesale request', description: 'Business details and what you want to buy', mock: 'form',
    build: only({ intro: '', formName: 'Wholesale request', buttonLabel: 'Send request', successMessage: 'Thanks! Our team will contact you about wholesale pricing.', fields: [
      { id: 'name', type: 'name', label: 'Contact name', required: true, width: 'half' },
      { id: 'email', type: 'email', label: 'Business email', required: true, width: 'half' },
      { id: 'company', type: 'text', label: 'Company name', required: true, width: 'half' },
      { id: 'phone', type: 'phone', label: 'Phone', width: 'half' },
      { id: 'qty', type: 'dropdown', label: 'Expected order size', options: ['Under 50 pieces', '50 to 200 pieces', '200 to 1,000 pieces', 'Over 1,000 pieces'] },
      { id: 'message', type: 'textarea', label: 'What are you looking for?', required: true },
    ] }) },
  { id: 'form-quote', type: 'contact_form', category: 'forms', name: 'Quote request', description: 'Ask for a price on a custom order', mock: 'form',
    build: only({ intro: '', formName: 'Quote request', buttonLabel: 'Request a quote', successMessage: 'Thanks! We will send your quote shortly.', fields: [
      { id: 'name', type: 'name', label: 'Name', required: true, width: 'half' },
      { id: 'email', type: 'email', label: 'Email', required: true, width: 'half' },
      { id: 'what', type: 'text', label: 'What do you need?', required: true },
      { id: 'budget', type: 'number', label: 'Budget (optional)', width: 'half' },
      { id: 'date', type: 'date', label: 'Needed by', width: 'half' },
      { id: 'files', type: 'file', label: 'Reference photo or file', fileKinds: 'both', maxSizeMb: 10 },
      { id: 'details', type: 'textarea', label: 'Details' },
    ] }) },
  { id: 'form-support', type: 'contact_form', category: 'forms', name: 'Support request', description: 'Order number, topic and the problem', mock: 'form',
    build: only({ intro: '', formName: 'Support request', buttonLabel: 'Submit request', successMessage: 'Thanks! Our support team will reply by email.', fields: [
      { id: 'name', type: 'name', label: 'Name', required: true, width: 'half' },
      { id: 'email', type: 'email', label: 'Email', required: true, width: 'half' },
      { id: 'order', type: 'text', label: 'Order number', width: 'half' },
      { id: 'topic', type: 'dropdown', label: 'Topic', required: true, width: 'half', options: ['Order status', 'Return or refund', 'Product question', 'Payment', 'Other'] },
      { id: 'problem', type: 'textarea', label: 'How can we help?', required: true },
      { id: 'shot', type: 'file', label: 'Screenshot or photo', fileKinds: 'images', maxSizeMb: 5 },
    ] }) },
  { id: 'form-feedback', type: 'contact_form', category: 'forms', name: 'Feedback form', description: 'A star rating and a few words', mock: 'form',
    build: only({ intro: '', formName: 'Feedback', buttonLabel: 'Send feedback', successMessage: 'Thank you for your feedback!', fields: [
      { id: 'rating', type: 'rating', label: 'How was your experience?', required: true },
      { id: 'liked', type: 'radio', label: 'What did you like most?', options: ['Products', 'Delivery', 'Price', 'Customer service'] },
      { id: 'comment', type: 'textarea', label: 'Tell us more' },
      { id: 'email', type: 'email', label: 'Email (optional)' },
    ] }) },
  { id: 'form-event', type: 'contact_form', category: 'forms', name: 'Event registration', description: 'Sign people up for an event or workshop', mock: 'form',
    build: only({ intro: '', formName: 'Event registration', buttonLabel: 'Register', successMessage: 'You are registered! We will email the details.', fields: [
      { id: 'name', type: 'name', label: 'Full name', required: true, width: 'half' },
      { id: 'email', type: 'email', label: 'Email', required: true, width: 'half' },
      { id: 'phone', type: 'phone', label: 'Phone', width: 'half' },
      { id: 'guests', type: 'number', label: 'Number of guests', width: 'half', min: 1, max: 10 },
      { id: 'diet', type: 'checkbox', label: 'Needs', options: ['Vegetarian meal', 'Wheelchair access', 'Child seat'] },
      { id: 'agree', type: 'consent', label: 'I agree to be contacted about this event.', required: true },
    ] }) },
  { id: 'form-job', type: 'contact_form', category: 'forms', name: 'Job application', description: 'Applicant details with a CV upload', mock: 'form',
    build: only({ intro: '', formName: 'Job application', buttonLabel: 'Apply now', successMessage: 'Thanks for applying! We will review your application.', fields: [
      { id: 'name', type: 'name', label: 'Full name', required: true, width: 'half' },
      { id: 'email', type: 'email', label: 'Email', required: true, width: 'half' },
      { id: 'phone', type: 'phone', label: 'Phone', width: 'half' },
      { id: 'role', type: 'text', label: 'Position you are applying for', required: true, width: 'half' },
      { id: 'cv', type: 'file', label: 'CV / resume', required: true, fileKinds: 'documents', maxSizeMb: 5 },
      { id: 'letter', type: 'textarea', label: 'Why should we hire you?' },
    ] }) },
];
