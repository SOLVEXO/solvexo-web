/**
 * The server render cannot run the in-browser check of `AutoHeading` / `EnsureH1` (core/seo/oneH1.tsx), so a page with its own
 * `<h1>` (a product name, a hero) went out with a second, automatic one. When another h1 exists, the automatic ones become `<p>`.
 */
export function oneServerH1(html: string): string {
  if (!/<h1(?![^>]*data-sx-h1-auto)[\s>]/.test(html)) return html;
  return html.replace(/<h1([^>]*data-sx-h1-auto=""[^>]*)>([\s\S]*?)<\/h1>/g, '<p$1>$2</p>');
}
