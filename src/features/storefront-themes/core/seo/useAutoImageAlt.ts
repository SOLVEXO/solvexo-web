import { useEffect } from 'react';

const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, 125);

/** The words that belong to a picture: its card / link / figure first, then the section's heading, then the page's. */
export function altFromContext(img: Element): string {
  const card = img.closest('figure, li, article, a[href]');
  if (card) {
    const own = clean(card.querySelector('figcaption, h1, h2, h3, h4')?.textContent) || clean(card.getAttribute('aria-label')) || clean(card.getAttribute('title'));
    if (own) return own;
    const linkText = clean(card.closest('a[href]')?.textContent);
    if (linkText) return linkText;
  }
  for (let box: Element | null = img.parentElement, depth = 0; box && depth < 6; box = box.parentElement, depth++) {
    const heading = clean(box.querySelector('h1, h2, h3')?.textContent);
    if (heading) return heading;
    if (box.tagName === 'SECTION') break;
  }
  return clean(document.querySelector('h1')?.textContent) || clean(document.title);
}

function fill(img: HTMLImageElement) {
  // A picture marked aria-hidden is decoration (blur backdrops, hover copies) and keeps its empty alt.
  if (img.closest('[aria-hidden="true"]')) return;
  if (img.getAttribute('alt') && !img.hasAttribute('data-sx-alt')) return;
  const alt = altFromContext(img);
  if (!alt || img.getAttribute('alt') === alt) return;
  img.setAttribute('alt', alt);
  img.setAttribute('data-sx-alt', '');
}

/**
 * Every theme, one rule: a content picture the seller gave no alt text is described by the text next to it (the product,
 * collection or section it belongs to). A written alt is never touched.
 */
export function useAutoImageAlt(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const run = () => { frame = 0; document.querySelectorAll('img').forEach(fill); };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(run); };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'alt'] });
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [enabled]);
}
