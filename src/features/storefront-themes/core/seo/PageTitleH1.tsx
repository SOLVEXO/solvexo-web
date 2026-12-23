import { sectionsProvideH1 } from './pageText';

/**
 * Every page needs exactly one `<h1>` for screen readers and search engines. A seller page made only of text/image sections has none,
 * so this draws the page title as a visually hidden heading (nothing changes on screen). Headless on purpose: no theme styling.
 */
export function PageTitleH1({ title, sections }: { title?: string | null; sections?: unknown }) {
  if (!title || sectionsProvideH1(sections)) return null;
  return <h1 className="sr-only">{title}</h1>;
}
