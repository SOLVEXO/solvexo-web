import type { PosScaleRule } from '@/api/services/posStore';

/** The same rules the server applies; '' when the rule is fine. */
export function scaleRuleError(r: PosScaleRule): string {
  if (!/^\d{2}$/.test(r.prefix)) return 'The prefix is two digits (for example 22).';
  if (r.itemDigits < 3 || r.itemDigits > 6) return 'Item digits are 3 to 6.';
  if (r.valueDigits < 4 || r.valueDigits > 6) return 'Value digits are 4 to 6.';
  if (2 + r.itemDigits + (r.innerCheck ? 1 : 0) + r.valueDigits + 1 !== 13) return 'Prefix, item digits, value digits and check digits must add up to 13.';
  if (!Number.isInteger(r.weightUnitGrams) || r.weightUnitGrams < 1 || r.weightUnitGrams > 1000) return 'Grams per unit is 1 to 1000.';
  if (!Number.isInteger(r.priceDecimals) || r.priceDecimals < 0 || r.priceDecimals > 3) return 'Price decimals are 0 to 3.';
  return '';
}

export function scaleRulesError(rules: PosScaleRule[]): string {
  if (rules.length > 6) return 'At most 6 rules.';
  if (new Set(rules.map((r) => r.prefix)).size !== rules.length) return 'Two rules use the same prefix.';
  return rules.map(scaleRuleError).find(Boolean) ?? '';
}
