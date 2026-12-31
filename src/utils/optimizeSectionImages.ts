/**
 * Public storefront only: every picture a seller uploaded to Cloudinary and placed in a section or block is delivered at a
 * sane size and in a modern format (WebP/AVIF), instead of the original upload (often 1-5 MB straight from a camera or design tool).
 *
 * It rewrites the stored section data on the way to the renderers, so every theme and every section type benefits without each one
 * having to size its own <img>. The editor never goes through here, so a seller always sees and saves the original URLs.
 * A URL that already carries a transformation (the seller's own crop, or a size added elsewhere) is left exactly as it is.
 */

const MAX_WIDTH = 2000;
const TRANSFORM = `w_${MAX_WIDTH},c_limit,q_auto,f_auto`;
// "<cloud>/image/upload/" followed directly by a version ("v123/") or the path itself: no transformation segment yet.
const PLAIN_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/i;
// A PDF kept under image/upload must stay a PDF: f_auto would turn it into a picture.
const KEEP_AS_IS = /\.(gif|svg|ico|pdf)(\?.*)?$/i;

export function optimizeImageUrl(value: string): string {
  if (value.length > 600) return value;
  const m = PLAIN_UPLOAD.exec(value);
  if (!m || KEEP_AS_IS.test(value)) return value;
  return `${m[1]}${TRANSFORM}/${m[2]}`;
}

const cache = new WeakMap<object, unknown>();

/** Deep copy-on-write: returns the SAME object when nothing inside needed changing (keeps React memoisation stable). */
export function optimizeImages<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return optimizeImageUrl(value) as unknown as T;
  if (!value || typeof value !== 'object' || depth > 8) return value;
  const obj = value as unknown as object;
  const hit = cache.get(obj);
  if (hit !== undefined) return hit as T;

  let out: unknown = value;
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map(v => { const n = optimizeImages(v, depth + 1); if (n !== v) changed = true; return n; });
    if (changed) out = next;
  } else {
    let next: Record<string, unknown> | null = null;
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const n = optimizeImages(v, depth + 1);
      if (n !== v) { if (!next) next = { ...(value as Record<string, unknown>) }; next[k] = n; }
    }
    if (next) out = next;
  }
  cache.set(obj, out);
  return out as T;
}
