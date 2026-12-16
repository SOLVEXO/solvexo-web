import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { RichContent, renderRichText } from './richText';
import { cleanPastedHtml } from '@/features/seller/store/Dashboard/StoreSection/products/ProductContentFields';

describe('RichContent', () => {
  it('draws editor HTML: paragraphs, headings, lists and links', () => {
    const { container } = render(<RichContent text={'<h2>Our story</h2><p>First.</p><p>Second <strong>bold</strong> <a href="https://a.com">link</a></p><ul><li>One</li></ul>'} />);
    expect(container.querySelectorAll('p')).toHaveLength(2);
    expect(container.querySelector('h2')?.textContent).toBe('Our story');
    expect(container.querySelector('li')?.textContent).toBe('One');
    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://a.com');
  });

  it('removes scripts, event handlers and javascript: links', () => {
    const { container } = render(<RichContent text={'<p onclick="x()">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">bad</a><img src=x onerror=alert(1)>'} />);
    expect(container.querySelector('script')).toBeNull();
    expect(container.innerHTML).not.toMatch(/onclick|onerror|javascript:/i);
  });

  it('older plain text: blank line = new paragraph, single new line = line break', () => {
    const { container } = render(<RichContent text={'Line one\nLine two\n\nSecond paragraph with **bold**'} />);
    const ps = container.querySelectorAll('p');
    expect(ps).toHaveLength(2);
    expect(ps[0].querySelectorAll('br')).toHaveLength(1);
    expect(ps[1].querySelector('strong')?.textContent).toBe('bold');
  });

  it('draws nothing for empty text', () => {
    expect(render(<RichContent text="  " />).container.innerHTML).toBe('');
  });
});

describe('renderRichText', () => {
  it('draws editor HTML as markup instead of printing the tags', () => {
    const { container } = render(<div>{renderRichText('<b>Gear Up.<br></b><br>At <strong>ALPHA</strong>, we<h3>Our Mission</h3><p>Quality gear.</p>')}</div>);
    expect(container.textContent).not.toMatch(/<|&lt;/);
    expect(container.querySelector('h3')?.textContent).toBe('Our Mission');
    expect(container.querySelector('strong')?.textContent).toBe('ALPHA');
  });

  it('strips scripts and event handlers from HTML', () => {
    const { container } = render(<div>{renderRichText('<p onclick="x()">Hi</p><script>alert(1)</script>')}</div>);
    expect(container.querySelector('script')).toBeNull();
    expect(container.innerHTML).not.toMatch(/onclick/i);
  });

  it('keeps the markdown-lite path for plain text', () => {
    const { container } = render(<div>{renderRichText('Hello **bold** and *it*')}</div>);
    expect(container.querySelector('strong')?.textContent).toBe('bold');
    expect(container.querySelector('em')?.textContent).toBe('it');
  });
});

describe('entities written by the editor without any tag', () => {
  it('RichContent shows &nbsp; as a space and &amp; as &, never the raw entity', () => {
    const { container } = render(<RichContent text="Mon - Sat&nbsp; &nbsp;9am - 6pm &amp; Sunday" />);
    expect(container.textContent).not.toMatch(/&nbsp;|&amp;/);
    expect(container.textContent).toContain('9am - 6pm & Sunday');
  });

  it('renderRichText does the same (Easy Exchange &amp; Returns)', () => {
    const { container } = render(<div>{renderRichText('Easy Exchange &amp; Returns')}</div>);
    expect(container.textContent).toBe('Easy Exchange & Returns');
  });

  it('heals text that an older editor escaped again on every keystroke', () => {
    const { container } = render(<RichContent text="Sat&amp;nbsp; &amp;amp;nbsp;9am &amp;amp;amp; more" />);
    expect(container.textContent).not.toMatch(/&nbsp;|&amp;/);
    expect(container.textContent).toContain('9am & more');
  });

  it('plain text with a lone & keeps working', () => {
    const { container } = render(<RichContent text="Tom & Jerry" />);
    expect(container.textContent).toBe('Tom & Jerry');
  });
});

describe('cleanPastedHtml', () => {
  it('keeps structure, drops colours/fonts/scripts and unsafe links', () => {
    const out = cleanPastedHtml('<div style="color:red"><h1 class="x">Title</h1><p><span style="font-size:30px">Hello <b>there</b></span></p><script>bad()</script><a href="javascript:alert(1)">x</a><a href="https://ok.com">ok</a></div>');
    expect(out).toContain('<h2>Title</h2>');
    expect(out).toContain('<p>Hello <strong>there</strong></p>');
    expect(out).not.toMatch(/style=|script|javascript:/i);
    expect(out).toContain('<a href="https://ok.com"');
  });
});
