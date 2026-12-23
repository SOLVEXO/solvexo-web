/**
 * Search-engine text of a page the seller built from sections. Pure, no React.
 * `descriptionFromSections` is the browser twin of the API's `seo/services/page-text.util.ts`: the text a crawler reads in the
 * first HTML and the text the browser sets after loading must be the same, so keep the two in step.
 */
import { composeStorefrontDescription } from '../hooks/useStorefrontSeo';

interface LooseSection {
  type?: string;
  enabled?: boolean;
  isActive?: boolean;
  visible?: boolean;
  settings?: Record<string, unknown>;
  blocks?: Array<{ type?: string; settings?: Record<string, unknown> }>;
}

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');
const isHidden = (s: LooseSection) => s.enabled === false || s.isActive === false || s.visible === false;

/** The first real sentence(s) of the page's own text, for the meta description ('' when the page has no text). */
export function descriptionFromSections(sections: unknown): string {
  if (!Array.isArray(sections)) return '';
  for (const section of sections as LooseSection[]) {
    if (!section || typeof section !== 'object' || isHidden(section)) continue;
    const fromBlocks = (section.blocks ?? [])
      .filter((b) => b && (b.type === 'paragraph' || b.type === 'text'))
      .map((b) => composeStorefrontDescription(asText(b.settings?.text ?? b.settings?.content)))
      .filter(Boolean)
      .join(' ');
    const s = section.settings ?? {};
    const own = composeStorefrontDescription(asText(s.text ?? s.content ?? s.body ?? s.description ?? s.subheading ?? s.subtitle));
    const text = (fromBlocks || own).trim();
    if (text.length >= 20) return composeStorefrontDescription(text);
  }
  return '';
}

/** True when one of the visible sections already draws the page's `<h1>` (a hero / banner). A page without one gets a hidden `<h1>` with its title. */
export function sectionsProvideH1(sections: unknown): boolean {
  if (!Array.isArray(sections)) return false;
  return (sections as LooseSection[]).some((s) => {
    if (!s || typeof s !== 'object' || isHidden(s)) return false;
    const key = `${asText(s.type)} ${asText(s.settings?.sectionKey)}`;
    return /hero/i.test(key);
  });
}
