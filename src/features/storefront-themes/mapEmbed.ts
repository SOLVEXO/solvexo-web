type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored section settings

/** Max widths of the Map section (null = the full width of the theme's content area). */
export const MAP_WIDTH_PX: Record<string, number | null> = { narrow: 720, standard: 1100, wide: 1400, full: null };
export const MAP_RADIUS: Record<string, number> = { none: 0, small: 8, medium: 16, large: 28 };
export const MAP_CARD_POSITIONS = ['none', 'overlay-left', 'overlay-right', 'below', 'beside-left', 'beside-right'] as const;
export type MapCardPosition = typeof MAP_CARD_POSITIONS[number];

export function mapText(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

export function mapInt(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

/** Google's "Embed a map" src. The seller may have pasted the whole <iframe> code: take its src. Anything that is not a Google Maps embed link is refused. */
export function googleEmbedSrc(value: unknown): string | null {
  const raw = mapText(value);
  if (!raw) return null;
  const fromIframe = /<iframe\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/i.exec(raw);
  const src = (fromIframe ? fromIframe[1] : raw).trim().replace(/&amp;/g, '&');
  return /^https:\/\/www\.google\.com\/maps\/embed\?[^\s"'<>]+$/i.test(src) ? src : null;
}

/** The iframe src for the section: the pasted embed link, else a map of the typed address. null = nothing to show yet. */
export function mapEmbedSrc(s: S): string | null {
  const pasted = googleEmbedSrc(s.embedUrl);
  if (pasted) return pasted;
  const address = mapText(s.address);
  if (!address) return null;
  const zoom = mapInt(s.zoom, 15, 3, 20);
  const type = s.mapType === 'satellite' ? 'k' : 'm';
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=${zoom}&t=${type}&output=embed`;
}

/** "Get directions": opens Google Maps with the address as the destination (needs an address; an embed link alone has none). */
export function mapDirectionsUrl(s: S): string | null {
  const address = mapText(s.address);
  return address ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}` : null;
}

export function mapCardPosition(s: S): MapCardPosition {
  return (MAP_CARD_POSITIONS as readonly string[]).includes(s.cardPosition) ? s.cardPosition : 'none';
}

/** True when the card has something to show (so an empty card is never drawn). */
export function mapHasCardContent(s: S): boolean {
  return !!(mapText(s.cardTitle) || mapText(s.cardText) || mapText(s.address) || mapText(s.phone) || mapText(s.email) || mapText(s.hours) || (s.showDirections !== false && mapDirectionsUrl(s)));
}
