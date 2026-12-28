import type { VariantInput, VariantOption } from '@/api/services/product';

/**
 * Only what the seller actually changed goes back to the server. Sending every field would put stale stock back after a
 * sale, and would stamp one variant's weight / customs data over all the others.
 */
export function changedVariantFields(next: VariantInput, base: VariantInput): Partial<VariantInput> {
  const out: Record<string, unknown> = {};
  const before = base as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined || JSON.stringify(value) === JSON.stringify(before[key])) continue;
    out[key] = value;
  }
  return out as Partial<VariantInput>;
}

export interface ExistingVariant { id: string; options: VariantOption[] }
export interface DesiredVariant { key: string; options: VariantOption[] }

const names = (options: VariantOption[]) => options.map((o) => o.name).sort().join('|');

/**
 * When the option NAMES change (a single product gets "Color", a second option is added, one is renamed or removed),
 * decides which saved variant becomes which new row, so it keeps its stock, SKU and orders. Returns null when the names
 * are unchanged. Saved variants with no matching row are removed by the server.
 */
export function planRestructure(
  existing: ExistingVariant[],
  desired: DesiredVariant[],
): { variantId: string; key: string; options: VariantOption[] }[] | null {
  if (!existing.length || !desired.length) return null;
  if (names(existing[0].options) === names(desired[0].options)) return null;

  const used = new Set<string>();
  const plan: { variantId: string; key: string; options: VariantOption[] }[] = [];
  const take = (variantId: string, row: DesiredVariant) => {
    used.add(row.key);
    plan.push({ variantId, key: row.key, options: row.options });
  };
  for (const variant of existing) {
    const values = variant.options.map((o) => o.value);
    const row = desired.find((d) => !used.has(d.key) && values.length > 0 && values.every((v) => d.options.some((o) => o.value === v)));
    if (row) take(variant.id, row);
  }
  // Nothing lines up (a single product getting its first option, or all options removed): the first variant carries over.
  if (!plan.length) take(existing[0].id, desired[0]);
  return plan;
}
