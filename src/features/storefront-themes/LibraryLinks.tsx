import type { LibraryLink } from '@/api/services/digitalLibrary';

/**
 * Private links a seller attached to a product (community, Discord / WhatsApp invite, Notion page, ...).
 * Headless-ish: inherits the page colours (currentColor), so every theme and the default page can reuse it.
 * The server only returns them to a buyer who owns the product; https is enforced there too.
 */
export function LibraryLinks({ links }: { links?: LibraryLink[] }) {
  const safe = (links ?? []).filter((l) => /^https:\/\//i.test(l.url));
  if (!safe.length) return null;
  const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  return (
    <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0" aria-label="Access links">
      {safe.map((l, i) => (
        <li key={i} className="flex flex-wrap items-center gap-3 py-2 text-sm" style={{ borderTop: '1px solid currentColor', borderTopColor: 'color-mix(in srgb, currentColor 18%, transparent)' }}>
          <span className="min-w-0 flex-1">
            <bdi>{l.label}</bdi>
            <bdi className="opacity-60"> {host(l.url)}</bdi>
          </span>
          <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-lg border px-3 py-1.5 no-underline" style={{ borderColor: 'color-mix(in srgb, currentColor 40%, transparent)', color: 'inherit' }}>
            Open link
          </a>
        </li>
      ))}
    </ul>
  );
}
