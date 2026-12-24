import type { SectionType } from '@/api/services/storefrontTypes';

export type CatalogueGroup = 'banners' | 'products' | 'collections' | 'trust' | 'story' | 'reviews' | 'forms' | 'advanced';

export const CATALOGUE_GROUPS: { id: CatalogueGroup; label: string }[] = [
  { id: 'banners', label: 'Banners' },
  { id: 'products', label: 'Products' },
  { id: 'collections', label: 'Collections' },
  { id: 'trust', label: 'Trust' },
  { id: 'story', label: 'Brand story' },
  { id: 'reviews', label: 'Reviews & social' },
  { id: 'forms', label: 'Forms & contact' },
  { id: 'advanced', label: 'Advanced' },
];

export interface CatalogueEntry {
  group: CatalogueGroup;
  /** Plain name a shop owner understands (replaces names like Multirow or Marquee). */
  name: string;
  /** One line: when to use it. */
  when: string;
  /** Extra search words. */
  words?: string;
}

/** Seller-facing names, group and "when to use" for every section type that can be added. A type missing here falls back to its registry label under "Advanced". */
export const SECTION_CATALOGUE: Partial<Record<SectionType, CatalogueEntry>> = {
  hero: { group: 'banners', name: 'Big banner / slideshow', when: 'The first thing visitors see at the top of your home page.', words: 'hero slider banner' },
  image_banner: { group: 'banners', name: 'Image banner', when: 'One picture with a headline and a button, anywhere on the page.' },
  promo_cards: { group: 'banners', name: 'Offer cards', when: 'Highlight a sale or a new arrival with a picture and a button.', words: 'promo sale' },
  collection_banner: { group: 'banners', name: 'Collection banner', when: 'A banner that leads to one of your collections.' },
  drop_countdown: { group: 'banners', name: 'Sale countdown timer', when: 'Create urgency for a sale or a launch date.', words: 'timer drop' },
  marquee: { group: 'banners', name: 'Scrolling text strip', when: 'A moving line of offers like "Free delivery over 3000".', words: 'marquee ticker' },
  featured_products: { group: 'products', name: 'Featured products', when: 'Show hand-picked or best-selling products on any page.', words: 'products grid' },
  product_catalog: { group: 'products', name: 'Product list with filters', when: 'A full shop grid that visitors can filter and sort.' },
  product_tabs: { group: 'products', name: 'Products in tabs', when: 'New arrivals, best sellers and sale items in one tabbed block.' },
  collection_columns: { group: 'products', name: 'Product columns', when: 'Short product lists side by side, e.g. New, Popular, On sale.' },
  spotlight_product: { group: 'products', name: 'Poster product (tilted photo, sticker, fact tiles)', when: 'A bestseller poster: big title, tilted photo card, round sticker, coloured facts, price and buttons.', words: 'bestseller sticker tiles tilt hero product' },
  featured_product: { group: 'products', name: 'Single product spotlight', when: 'Give one product a big, dedicated space.' },
  related_products: { group: 'products', name: 'You may also like', when: 'On product pages: suggest similar products.' },
  recently_viewed: { group: 'products', name: 'Recently viewed', when: 'Remind visitors of the products they looked at.' },
  featured_category_grid: { group: 'collections', name: 'Category tiles', when: 'Let visitors jump into a category with one tap.', words: 'categories' },
  collection_list: { group: 'collections', name: 'Collection cards', when: 'Show several of your collections with pictures.' },
  trust_badges: { group: 'trust', name: 'Trust icons row', when: 'Free delivery, secure payment, easy returns, in one line.', words: 'badges' },
  feature_list: { group: 'trust', name: 'Benefits list', when: 'Three or four reasons to buy from you.', words: 'features' },
  stats_counter: { group: 'trust', name: 'Numbers that impress', when: 'Happy customers, years in business, products sold.', words: 'counter stats' },
  logo_list: { group: 'trust', name: 'Brand logos', when: 'Brands you sell or places you were featured in.', words: 'logos brands' },
  image_with_text: { group: 'story', name: 'Picture + text', when: 'Tell a short story next to a photo.' },
  multirow: { group: 'story', name: 'Picture + text rows', when: 'Several picture-and-text stories one under another.', words: 'multirow' },
  multicolumn: { group: 'story', name: 'Columns of text', when: 'Explain 2 to 4 ideas side by side, like how it works.', words: 'steps columns' },
  rich_text: { group: 'story', name: 'Heading and text', when: 'A simple message or paragraph.', words: 'text paragraph' },
  team_grid: { group: 'story', name: 'Meet the team', when: 'Photos and names of the people behind the shop.', words: 'team about' },
  collage: { group: 'story', name: 'Photo collage', when: 'A creative mix of photos with captions.' },
  image_mosaic: { group: 'story', name: 'Photo mosaic', when: 'Photos of different sizes fitted together.' },
  gallery_grid: { group: 'story', name: 'Photo gallery', when: 'A neat grid of pictures, e.g. from Instagram.', words: 'instagram' },
  video: { group: 'story', name: 'Video', when: 'Play a brand film or a product video.' },
  testimonials: { group: 'reviews', name: 'Customer reviews', when: 'Quotes you write yourself from happy customers.', words: 'testimonials' },
  customer_reviews: { group: 'reviews', name: 'Live customer reviews', when: 'Shows the reviews you approve in Reviews.', words: 'reviews stars ratings feedback' },
  blog_posts: { group: 'reviews', name: 'Latest blog posts', when: 'Show your newest articles.', words: 'blog news' },
  faq: { group: 'forms', name: 'Common questions', when: 'Answer delivery, returns and payment questions.', words: 'faq' },
  newsletter: { group: 'forms', name: 'Email sign-up', when: 'Collect emails for offers and news.', words: 'subscribe' },
  contact_form: { group: 'forms', name: 'Contact form', when: 'Let customers send you a message.' },
  review_form: { group: 'forms', name: 'Review form', when: 'Lets anyone review your store without an account.', words: 'review feedback rating stars' },
  contact_info: { group: 'forms', name: 'Phone, email and address', when: 'Your contact details in one place.' },
  store_locations: { group: 'forms', name: 'Shop locations', when: 'Addresses and opening hours of your shops.' },
  map: { group: 'forms', name: 'Map', when: 'Show where your shop is.' },
  booking: { group: 'forms', name: 'Book an appointment', when: 'Needs a service first: add one under Appointments.' },
  documents_grid: { group: 'story', name: 'Downloads', when: 'Brochures, catalogues and price lists to download.', words: 'documents pdf' },
  metaobject_list: { group: 'advanced', name: 'Custom data list', when: 'A list built from your own custom data entries.' },
  hero_split: { group: 'banners', name: 'Slider + side banners', when: 'Big slider on the left, 1 to 3 banners on the right.' },
  layout_grid: { group: 'advanced', name: 'Free layout (columns)', when: 'Place headings, text and buttons exactly where you want.' },
  custom_html: { group: 'advanced', name: 'Custom HTML', when: 'For developers: paste your own code.', words: 'code embed' },
  divider: { group: 'advanced', name: 'Divider line', when: 'A thin line or space between two sections.', words: 'spacer' },
};

/** Sections that draw nothing until real visitors or data exist, so a live preview would be blank: the card explains instead. */
export const NO_LIVE_PREVIEW: Partial<Record<SectionType, string>> = {
  recently_viewed: 'Fills in with the products each visitor has looked at.',
  booking: 'Shows your services and free time slots once you add a service.',
  metaobject_list: 'Shows the entries you create under custom data.',
  related_products: 'Shows similar products on a product page.',
  documents_grid: 'Shows the files you upload for download.',
};

/** Section types suggested first for each kind of store (what the seller chose while setting up). */
export const SUGGESTED_FOR: Record<string, SectionType[]> = {
  physical_products: ['featured_products', 'product_tabs', 'trust_badges', 'testimonials', 'newsletter'],
  digital_downloads: ['feature_list', 'featured_products', 'faq', 'testimonials', 'newsletter'],
  educational_resources: ['feature_list', 'team_grid', 'faq', 'testimonials', 'newsletter'],
  services_bookings: ['booking', 'feature_list', 'testimonials', 'faq', 'contact_form'],
  in_person_pos: ['store_locations', 'featured_products', 'contact_info', 'testimonials'],
};

export function suggestedTypesFor(productTypes: readonly string[] | undefined | null): SectionType[] {
  const out: SectionType[] = [];
  for (const pt of productTypes?.length ? productTypes : ['physical_products']) for (const t of SUGGESTED_FOR[pt] ?? []) if (!out.includes(t)) out.push(t);
  return out.slice(0, 6);
}

/** Types whose card needs something the seller must create first; the card says so. */
export const NEEDS_SETUP: Partial<Record<SectionType, string>> = {
  booking: 'First add a service under Appointments.',
  metaobject_list: 'First create your custom data entries.',
};
