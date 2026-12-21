import { useEffect } from 'react';

/** The schema.org `@type` values of a block, as a list (a block can carry one type or several). */
function typesOf(data: unknown): string[] {
  const t = (data as { '@type'?: unknown } | null)?.['@type'];
  return (Array.isArray(t) ? t : [t]).filter((x): x is string => typeof x === 'string');
}

/**
 * The server already wrote JSON-LD into the page (`data-sx-ld="server"`). When the page's own code adds a block of the same
 * type, that server block is removed first, so a page never carries two Product or two BreadcrumbList blocks.
 */
export function replaceServerJsonLd(data: unknown): void {
  const wanted = typesOf(data);
  if (!wanted.length) return;
  document.head.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"][data-sx-ld="server"]').forEach((el) => {
    let existing: string[] = [];
    try { existing = typesOf(JSON.parse(el.text)); } catch { /* unreadable block: leave it alone */ }
    if (existing.some((t) => wanted.includes(t))) el.remove();
  });
}

/** Puts a schema.org JSON-LD block in <head> (search engines read it for rich results) and removes it when the page changes. */
export function useJsonLd(id: string, data: Record<string, unknown> | null) {
  const json = data ? JSON.stringify(data) : null;
  useEffect(() => {
    if (!json) return;
    replaceServerJsonLd(JSON.parse(json));
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = `ld-${id}`;
    el.text = json.replace(/</g, '\\u003c'); // never lets text close the script tag
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, [id, json]);
}
