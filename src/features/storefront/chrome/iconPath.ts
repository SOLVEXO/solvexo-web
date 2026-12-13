/**
 * A seller-picked brand icon is saved as its SVG path data (the `d` of one <path>, 24x24 grid), so the storefront draws it
 * without loading any icon library. Only path-data characters are accepted: there is no way to smuggle markup in, and
 * we build the <svg>/<path> ourselves. The API applies the same rule.
 */
export const ICON_PATH_MAX = 20000;
const PATH_CHARS = /^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/;

export function isSafeIconPath(d: unknown): d is string {
  return typeof d === 'string' && d.length > 0 && d.length <= ICON_PATH_MAX && PATH_CHARS.test(d);
}

/** What a screen reader / tooltip calls a social button: the seller's label, else the icon's name, else the platform. */
export function socialLabel(settings: Record<string, unknown> | undefined): string {
  if (settings?.platform === 'custom') return String(settings?.label || settings?.icon || 'link');
  return String(settings?.platform || 'link');
}
