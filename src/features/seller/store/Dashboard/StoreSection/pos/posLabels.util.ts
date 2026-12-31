import type { PosLabelSize, PosLabelTemplate } from '@/api/services/posStore';

const inRange = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi && Math.abs(v * 10 - Math.round(v * 10)) < 1e-6;

/** '' when the server will accept the lists. */
export function labelError(templates: PosLabelTemplate[], sizes: PosLabelSize[]): string {
  for (const t of templates) {
    if (!t.name.trim()) return 'Give every template a name.';
    if (!inRange(t.widthMm, 10, 110) || !inRange(t.heightMm, 10, 300)) return `"${t.name}": width is 10 to 110 mm and height 10 to 300 mm, in steps of 0.1.`;
  }
  for (const s of sizes) {
    if (!s.name.trim()) return 'Give every saved size a name.';
    if (!inRange(s.widthMm, 10, 110) || !inRange(s.heightMm, 10, 300) || !inRange(s.gapMm, 0, 10)) return `"${s.name}": width 10 to 110, height 10 to 300 and gap 0 to 10 mm, in steps of 0.1.`;
  }
  return '';
}
