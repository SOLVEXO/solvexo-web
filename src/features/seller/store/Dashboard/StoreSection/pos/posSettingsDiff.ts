/** Only the keys that differ from the saved values; undefined when nothing changed (the server refuses an empty change). */
export function changedKeys<T extends object>(saved: T, edited: T): Partial<T> | undefined {
  const out: Partial<T> = {};
  for (const key of Object.keys(edited) as (keyof T)[]) if (edited[key] !== saved[key]) out[key] = edited[key];
  return Object.keys(out).length ? out : undefined;
}

export const toMajor = (minor: number, exponent: number) => String(minor / 10 ** exponent);

/** A typed major amount -> whole minor units; null when it is not a number of zero or more. */
export function toMinor(text: string, exponent: number): number | null {
  const n = Number(text);
  if (text.trim() === '' || !Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 10 ** exponent);
}
