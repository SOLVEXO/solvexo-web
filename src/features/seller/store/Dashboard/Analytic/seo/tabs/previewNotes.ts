import type { PagePreviewData } from '@/api/services/seo/seller/preview.service';

export interface PreviewNote { level: 'error' | 'warning' | 'ok'; text: string }

/** Plain-language findings about one page as a search engine sees it. */
export function pagePreviewNotes(page: PagePreviewData | null | undefined): PreviewNote[] {
  if (!page) return [];
  if (!page.found) return [{ level: 'error', text: page.message || 'No page exists at this address.' }];
  if (page.redirectTo) return [{ level: 'warning', text: `This address is redirected (${page.statusCode ?? 301}) to ${page.redirectTo}. Search engines follow it and show the other page.` }];
  const notes: PreviewNote[] = [];
  const title = (page.title ?? '').trim();
  const description = (page.description ?? '').trim();
  if (page.noindex) notes.push({ level: 'error', text: 'This page is hidden from search engines (noindex).' });
  if (!title) notes.push({ level: 'error', text: 'The page has no title.' });
  else if (title.length > 60) notes.push({ level: 'warning', text: `The title is ${title.length} characters; Google usually shows about 60.` });
  if (!description) notes.push({ level: 'warning', text: 'The page has no description, so Google picks a piece of the page text.' });
  else if (description.length > 160) notes.push({ level: 'warning', text: `The description is ${description.length} characters; Google usually shows about 160.` });
  if (!page.ogImage) notes.push({ level: 'warning', text: 'No share picture: links to this page show without an image on social media.' });
  if (!page.jsonLd || page.jsonLd.length === 0) notes.push({ level: 'warning', text: 'No structured data (JSON-LD) for this page.' });
  if (notes.length === 0) notes.push({ level: 'ok', text: 'Title, description, picture and structured data are all present.' });
  return notes;
}

/** Address of a page on the storefront for the picker; always starts with "/". */
export function previewPathFromInput(input: string): string {
  const raw = input.trim();
  if (!raw) return '/';
  let path = raw;
  try { if (/^https?:\/\//i.test(raw)) { const u = new URL(raw); path = u.pathname; } } catch { /* keep as typed */ }
  return path.startsWith('/') ? path : `/${path}`;
}
