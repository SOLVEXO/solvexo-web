/**
 * Cloudinary responsive-delivery helpers — build per-breakpoint transformed
 * URLs from a stored secure_url so hero banners are served at the resolution
 * each visitor's screen actually needs (mobile/tablet/desktop/retina) instead
 * of one fixed-size image being upscaled (blurry) or over-downloaded (slow)
 * everywhere.
 *
 * Safe no-op for non-Cloudinary URLs — e.g. an admin can paste an arbitrary
 * external image URL via the platform Banner's "create from URL" flow, which
 * has no Cloudinary transformation endpoint to splice into.
 */

const UPLOAD_MARKER = '/upload/';

function isCloudinaryUrl(url: string): boolean {
  return url.includes('res.cloudinary.com') && url.includes(UPLOAD_MARKER);
}

/** Pexels (stock pictures sellers paste in) sizes by a `w=` query value; the same width ladder works there. */
function isPexelsUrl(url: string): boolean {
  return /^https:\/\/images\.pexels\.com\//.test(url) && /[?&]w=\d+/.test(url);
}

function pexelsUrl(url: string, width: number): string {
  return url.replace(/([?&]w=)\d+/, `$1${width}`);
}

function withTransform(url: string, transform: string): string {
  const idx = url.indexOf(UPLOAD_MARKER);
  if (idx === -1) return url;
  const splicePoint = idx + UPLOAD_MARKER.length;
  // The storefront already sizes section pictures once (see utils/optimizeSectionImages.ts). A size asked for here REPLACES that
  // standard one instead of stacking a second transformation after it (same picture, shorter URL, one Cloudinary step).
  const rest = url.slice(splicePoint).replace(/^w_\d+,c_limit,q_auto,f_auto\//, '');
  return `${url.slice(0, splicePoint)}${transform}/${rest}`;
}

/** Width candidates covering mobile through 4K/retina hero banners. */
export const HERO_SRCSET_WIDTHS = [480, 768, 1024, 1440, 1920, 2560];

/** A single sized + format/quality-optimized delivery URL (the `src` fallback for browsers without `srcset` support). */
export function cloudinaryUrl(url: string, width: number): string {
  if (isPexelsUrl(url)) return pexelsUrl(url, width);
  if (!isCloudinaryUrl(url)) return url;
  return withTransform(url, `w_${width},c_limit,q_auto,f_auto`);
}

/**
 * A store logo / wordmark delivered at a sane size and format. Sellers upload full-size PNGs (300 KB+ for a 40 px-high logo);
 * this keeps the picture sharp (up to 2x on a 400 px box) but serves it as WebP/AVIF. Non-Cloudinary URLs and empty values pass through.
 */
export function logoSrc<T extends string | null | undefined>(url: T, width = 800): T {
  if (!url || !isCloudinaryUrl(url)) return url;
  return withTransform(url, `w_${width},c_limit,q_auto,f_auto`) as T;
}

/** `srcset` string across `widths` — `undefined` for non-Cloudinary URLs, in which case the caller should omit `srcSet`/`sizes` entirely and fall back to a plain `src`. */
export function cloudinarySrcSet(url: string, widths: number[] = HERO_SRCSET_WIDTHS): string | undefined {
  if (isPexelsUrl(url)) return widths.map((w) => `${pexelsUrl(url, w)} ${w}w`).join(', ');
  if (!isCloudinaryUrl(url)) return undefined;
  return widths.map((w) => `${withTransform(url, `w_${w},c_limit,q_auto,f_auto`)} ${w}w`).join(', ');
}

/** 1x/2x density `srcset` for a `<picture><source>` art-direction variant
 *  (e.g. a dedicated mobile crop) where a fixed viewport-width media query
 *  already scopes when it applies, so density descriptors are simpler and
 *  more correct here than width descriptors (which need a `sizes` attribute
 *  `<source>` doesn't meaningfully use the same way `<img>` does). */
export function cloudinaryDensitySrcSet(url: string, baseWidth: number): string | undefined {
  if (!isCloudinaryUrl(url)) return undefined;
  return `${withTransform(url, `w_${baseWidth},c_limit,q_auto,f_auto`)} 1x, ${withTransform(url, `w_${baseWidth * 2},c_limit,q_auto,f_auto`)} 2x`;
}
