import { cleanup, render, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AutoHeading, EnsureH1 } from './oneH1';
import { useAutoImageAlt } from './useAutoImageAlt';
import { oneServerH1 } from './oneServerH1';

afterEach(() => { cleanup(); document.body.innerHTML = ''; });

describe('one h1 per page', () => {
  it('a banner title is the h1 only when nothing else is', async () => {
    const alone = render(<AutoHeading>Meat</AutoHeading>);
    expect(alone.container.querySelectorAll('h1')).toHaveLength(1);
    alone.unmount();
    const two = render(<><AutoHeading>Product</AutoHeading><h1>Brown Eggs</h1></>);
    await waitFor(() => expect(two.container.querySelectorAll('h1')).toHaveLength(1));
    expect(two.container.querySelector('h1')!.textContent).toBe('Brown Eggs');
  });

  it('adds a hidden h1 only when the page has none', async () => {
    const none = render(<EnsureH1 title="Alpha Grocery" />);
    expect(none.container.querySelector('h1')!.textContent).toBe('Alpha Grocery');
    none.unmount();
    const has = render(<><EnsureH1 title="Alpha Grocery" /><h1>Fresh food</h1></>);
    await waitFor(() => expect(has.container.querySelectorAll('h1')).toHaveLength(1));
  });
});

describe('one h1 in the server render', () => {
  it('turns the automatic heading into plain text when the page has its own', () => {
    const banner = '<h1 class="gx-pb-title" data-sx-h1-auto="">Product</h1>';
    expect(oneServerH1(banner + '<h1 class="gxp-title">Eggs</h1>')).toBe('<p class="gx-pb-title" data-sx-h1-auto="">Product</p><h1 class="gxp-title">Eggs</h1>');
    expect(oneServerH1(banner + '<h2>Eggs</h2>')).toContain('<h1 class="gx-pb-title"');
  });
});

describe('automatic image alt text', () => {
  it('fills from the card, keeps a written alt and leaves decoration alone', async () => {
    document.body.innerHTML = `
      <ul><li><img id="card" alt=""><h3>Brown Eggs</h3></li></ul>
      <section><h2>Fresh fruit</h2><div><img id="section" alt=""></div></section>
      <img id="written" alt="My words">
      <div aria-hidden="true"><img id="deco" alt=""></div>`;
    renderHook(() => useAutoImageAlt());
    const alt = (id: string) => document.getElementById(id)!.getAttribute('alt');
    await waitFor(() => expect(alt('card')).toBe('Brown Eggs'));
    expect(alt('section')).toBe('Fresh fruit');
    expect(alt('written')).toBe('My words');
    expect(alt('deco')).toBe('');
  });
});
