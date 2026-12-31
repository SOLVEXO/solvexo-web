// Programmer and transport wording that means nothing to a person. Messages the server wrote for people pass through.
const NETWORK = /network error|timeout of \d+ ?ms|\beconn|failed to fetch|dynamically imported module/i;
const TECHNICAL = /cannot read propert|cannot destructure|is not a function|is not defined|is not iterable|\b(type|reference|syntax|range)error\b|^internal server error|request failed with status code|cast to objectid|e11000|unexpected token|\bat .+:\d+:\d+/i;

export const GENERIC_LOAD_ERROR = 'Something didn’t work. Please try again.';
export const NETWORK_LOAD_ERROR = 'We couldn’t reach Solvexo. Check your internet connection and try again.';

/** A message that is safe to show: never a stack-trace style line. */
export function friendlyError(message: string | null | undefined): string {
  const text = (message ?? '').trim();
  if (NETWORK.test(text)) return NETWORK_LOAD_ERROR;
  return !text || TECHNICAL.test(text) ? GENERIC_LOAD_ERROR : text;
}
