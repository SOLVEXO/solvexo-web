export interface ValueSetting {
  filter: string;
  logic?: 'and';
  order: string[];
  groups: { label: string; values: string[] }[];
  swatches: { value: string; color: string }[];
}

/** One product value as the seller edits it: the group it belongs to ('' = shown on its own) and its swatch colour. */
export interface ValueRow { value: string; group: string; color: string }

const shown = (r: ValueRow) => r.group.trim() || r.value;

/** Rows in the order shoppers see them, from the values products have and what was saved. */
export function toRows(values: string[], saved?: ValueSetting): ValueRow[] {
  const groupOf = new Map((saved?.groups ?? []).flatMap((g) => g.values.map((v) => [v, g.label] as const)));
  const colorOf = new Map((saved?.swatches ?? []).map((s) => [s.value, s.color]));
  const order = new Map((saved?.order ?? []).map((v, i) => [v, i] as const));
  const rows = values.map((value) => ({ value, group: groupOf.get(value) ?? '', color: colorOf.get(groupOf.get(value) ?? value) ?? '' }));
  return rows.sort((a, b) => (order.get(shown(a)) ?? Infinity) - (order.get(shown(b)) ?? Infinity));
}

export function toSetting(filter: string, rows: ValueRow[], and: boolean, manualOrder: boolean): ValueSetting {
  const groups = new Map<string, string[]>();
  for (const r of rows) if (r.group.trim()) groups.set(r.group.trim(), [...(groups.get(r.group.trim()) ?? []), r.value]);
  const swatches = new Map<string, string>();
  for (const r of rows) if (r.color) swatches.set(shown(r), r.color);
  return {
    filter,
    ...(and ? { logic: 'and' as const } : {}),
    order: manualOrder ? [...new Set(rows.map(shown))] : [],
    groups: [...groups].map(([label, values]) => ({ label, values })),
    swatches: [...swatches].map(([value, color]) => ({ value, color })),
  };
}
