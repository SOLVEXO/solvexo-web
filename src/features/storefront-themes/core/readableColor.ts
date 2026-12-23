/**
 * Keeps an automatically derived "secondary text" colour readable. A theme mixes the text colour towards the page
 * colour to get a quiet grey; on a warm or tinted page that grey can fall below the 4.5:1 contrast that WCAG AA asks
 * for. `readableOn` moves such a colour towards black (light page) or white (dark page) just far enough.
 * A colour the seller picked on purpose is never passed through here.
 */

function parse(hex: string): [number, number, number] | null {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

function lum([r, g, b]: [number, number, number]): number {
  const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(a: [number, number, number], b: [number, number, number]): number {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const toHex = (c: [number, number, number]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** `fg` unchanged when it already reaches `min` on every background; otherwise the closest shade that does. */
export function readableOn(fg: string, backgrounds: string[], min = 4.5): string {
  const f = parse(fg);
  const bgs = backgrounds.map(parse).filter((b): b is [number, number, number] => !!b);
  if (!f || bgs.length === 0) return fg;
  const ok = (c: [number, number, number]) => bgs.every((b) => ratio(c, b) >= min);
  if (ok(f)) return fg;
  const avg = bgs.reduce((s, b) => s + lum(b), 0) / bgs.length;
  const target = avg >= 0.4 ? 0 : 255;
  for (let step = 1; step <= 40; step++) {
    const k = step / 40;
    const c: [number, number, number] = [f[0] + (target - f[0]) * k, f[1] + (target - f[1]) * k, f[2] + (target - f[2]) * k];
    if (ok(c)) return toHex(c);
  }
  return toHex([target, target, target]);
}
