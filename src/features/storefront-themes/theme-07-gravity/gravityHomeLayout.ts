import { GRAVITY_CUSTOM_SECTIONS } from './gravityManifestSections';

type Built = { type: 'theme_section'; settings: Record<string, unknown>; blocks: { type: string; settings: Record<string, unknown> }[] };

const DEFS = new Map(GRAVITY_CUSTOM_SECTIONS.map(d => [d.key, d]));

export function sec(key: string, settings: Record<string, unknown> = {}, blocks: Record<string, unknown>[] = []): Built {
  const def = DEFS.get(key);
  return {
    type: 'theme_section',
    settings: { ...(def?.defaults ?? {}), ...settings, sectionKey: key },
    blocks: blocks.map(b => ({ type: 'theme_block', settings: { ...b, blockKey: `${key}.${def?.block?.key ?? 'item'}` } })),
  };
}

export const items = (n: number, extra: Record<string, unknown> = {}) => Array.from({ length: n }, () => ({ ...extra }));

/**
 * The home page of the Gravity theme, in the same order as the original: hero, category list, trending, collection
 * slider, featured collection, scroll list, banner, tabs, testimonials, multicolumn, newsletter, scroll list, gallery.
 * Texts are neutral; collections/photos stay empty so the seller picks their own (empty ones fall back to the store's products).
 */
export function buildGravityHome(): Built[] {
  return [
    sec('gravity.hero_banner', {}, [{ heading: 'Shop what you love', text: 'New arrivals picked for you.', buttonLabel: 'Shop now', bgColor: '#252525', textColor: '#ffffff' }]),
    sec('gravity.collection_list', {}, items(6)),
    sec('gravity.trending', {}),
    sec('gravity.stair_slider', {}, items(5)),
    sec('gravity.featured_collection', { heading: 'BEST // SELLERS' }),
    sec('gravity.scroll_list', { textSize: 30, speed: 100 }, [
      { text: 'Free delivery over a set amount' }, { text: 'Easy returns', stroke: 'yes' }, { text: 'Secure checkout' }, { text: 'New arrivals every week', stroke: 'yes' },
    ]),
    sec('gravity.image_banner', { heading: 'Discover the latest', subheading: 'New season', buttonLabel: 'Shop now' }),
    sec('gravity.collection_tabs', {}, items(3)),
    sec('gravity.testimonials', {}, [
      { rating: 5, text: 'Great quality and fast delivery. I will order again.', author: 'Customer', location: '' },
      { rating: 5, text: 'Exactly as described. Very happy.', author: 'Customer', location: '' },
      { rating: 5, text: 'Lovely service from start to finish.', author: 'Customer', location: '' },
    ]),
    sec('gravity.multicolumn', {}, items(4, { buttonLabel: 'Shop' })),
    sec('gravity.newsletter', {}),
    sec('gravity.scroll_list', { look: 'light', direction: 'right', textSize: 30, speed: 120 }, [
      { text: 'Follow us' }, { text: 'New drops', stroke: 'yes' }, { text: 'Join the family' }, { text: 'Style daily', stroke: 'yes' },
    ]),
    sec('gravity.gallery', {}, items(5)),
  ];
}
