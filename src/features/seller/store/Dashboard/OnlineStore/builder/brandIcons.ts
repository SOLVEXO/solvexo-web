import { isSafeIconPath } from '@/features/storefront/chrome/iconPath';

export interface BrandIcon { title: string; slug: string; path: string }
export interface PickedBrandIcon { icon: string; iconPath: string; title: string }

/** Shown before the seller types anything: the logos people ask for most. */
const POPULAR = [
  'whatsapp', 'facebook', 'instagram', 'x', 'tiktok', 'youtube', 'linkedin', 'snapchat', 'telegram', 'pinterest', 'threads',
  'discord', 'messenger', 'viber', 'wechat', 'line', 'signal', 'reddit', 'twitch', 'spotify', 'soundcloud', 'github', 'behance',
  'dribbble', 'medium', 'vimeo', 'tumblr', 'quora', 'patreon', 'etsy', 'shopify', 'google', 'googlemaps', 'googleplay', 'appstore',
  'applemusic', 'skype', 'slack', 'zoom', 'wordpress', 'blogger', 'substack', 'kickstarter', 'airbnb', 'tripadvisor', 'yelp',
];
export const MAX_SHOWN = 60;

let cache: Promise<BrandIcon[]> | null = null;
/** The brand-icon library is large, so it is fetched only when a seller opens a picker, once, and never reaches the storefront. */
export function loadBrandIcons(): Promise<BrandIcon[]> {
  if (!cache) {
    cache = import('simple-icons')
      .then(mod => (Object.values(mod) as unknown[])
        .filter((v): v is BrandIcon => !!v && typeof v === 'object' && typeof (v as BrandIcon).slug === 'string' && isSafeIconPath((v as BrandIcon).path))
        // A few names use underscores; the API only takes a-z, 0-9 and hyphens. Logos too detailed for the size limit are left out.
        .map(v => ({ title: v.title, slug: v.slug.replace(/_/g, '-'), path: v.path }))
        .filter(v => /^[a-z0-9-]{1,32}$/.test(v.slug))
        .sort((a, b) => a.title.localeCompare(b.title)))
      .catch(err => { cache = null; throw err; });
  }
  return cache;
}

/** Pure search used by the picker (and tests): title or slug contains every typed word; empty query = the popular list. */
export function searchBrandIcons(all: BrandIcon[], query: string): BrandIcon[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    const bySlug = new Map(all.map(i => [i.slug, i]));
    return POPULAR.map(s => bySlug.get(s)).filter((i): i is BrandIcon => !!i);
  }
  const words = q.split(/\s+/);
  const hits = all.filter(i => { const hay = `${i.title} ${i.slug}`.toLowerCase(); return words.every(w => hay.includes(w)); });
  // Names that start with what was typed come first.
  return hits.sort((a, b) => Number(b.title.toLowerCase().startsWith(q)) - Number(a.title.toLowerCase().startsWith(q)));
}

