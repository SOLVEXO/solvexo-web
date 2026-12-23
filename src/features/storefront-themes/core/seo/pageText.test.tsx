import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { descriptionFromSections, sectionsProvideH1 } from './pageText';
import { PageTitleH1 } from './PageTitleH1';

const rich = (text: string) => ({ type: 'rich_text', settings: {}, blocks: [{ type: 'paragraph', settings: { text } }] });

describe('descriptionFromSections (same rule as the API twin)', () => {
  it('takes the first real text of the page and strips tags', () => {
    expect(descriptionFromSections([rich('<p>We are a family run <b>pet shop</b> in Lahore.</p>')])).toBe('We are a family run pet shop in Lahore.');
  });
  it('skips hidden sections and very short text', () => {
    const sections = [{ ...rich('This hidden text must never be used.'), enabled: false }, rich('Hi'), { type: 'image_with_text', settings: { text: 'Fresh groceries delivered to your door every morning.' } }];
    expect(descriptionFromSections(sections)).toBe('Fresh groceries delivered to your door every morning.');
  });
  it('cuts long text at 160 characters', () => {
    const out = descriptionFromSections([rich('word '.repeat(100))]);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('…')).toBe(true);
  });
  it('is empty for a page with no text', () => {
    expect(descriptionFromSections([])).toBe('');
    expect(descriptionFromSections(undefined)).toBe('');
  });
});

describe('page heading', () => {
  it('recognises hero sections (also theme-defined ones) as the page heading', () => {
    expect(sectionsProvideH1([{ type: 'hero' }])).toBe(true);
    expect(sectionsProvideH1([{ type: 'theme_section', settings: { sectionKey: 'gravity.hero_banner' } }])).toBe(true);
    expect(sectionsProvideH1([{ type: 'hero', enabled: false }, rich('x')])).toBe(false);
    expect(sectionsProvideH1([rich('text only')])).toBe(false);
  });
  it('draws a hidden h1 only when no section provides one', () => {
    const withText = render(<PageTitleH1 title="About us" sections={[rich('Some text here for the page.')]} />);
    expect(withText.container.querySelector('h1.sr-only')?.textContent).toBe('About us');
    const withHero = render(<PageTitleH1 title="About us" sections={[{ type: 'hero' }]} />);
    expect(withHero.container.querySelector('h1')).toBeNull();
    const noTitle = render(<PageTitleH1 title="" sections={[]} />);
    expect(noTitle.container.querySelector('h1')).toBeNull();
  });
});
