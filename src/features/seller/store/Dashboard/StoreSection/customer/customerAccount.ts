import type { StoreCustomerAccountFilter } from '@/api/services/store';

/** Shopify's customer account status filter. */
export const ACCOUNT_OPTIONS: { value: StoreCustomerAccountFilter; label: string }[] = [
  { value: 'enabled', label: 'Account enabled' },
  { value: 'not_signed_in', label: 'Not signed in' },
];

export const isAccountFilter = (v: string | null): v is StoreCustomerAccountFilter => v === 'enabled' || v === 'not_signed_in';

const KNOWN_METHODS: Record<string, string> = { email: 'Email', google: 'Google', facebook: 'Facebook', apple: 'Apple' };

/** "Google", "Facebook", "Email"... A login method added later shows its own name (capitalised) with no code change here. */
export function signUpMethodLabel(method?: string | null): string | null {
  if (!method) return null;
  return KNOWN_METHODS[method] ?? method.charAt(0).toUpperCase() + method.slice(1);
}
