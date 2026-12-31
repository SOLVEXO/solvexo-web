import { useEffect, useRef, useState, type PointerEvent, type UIEvent } from 'react';

/**
 * Pointer and scroll motion shared by the store and super-admin sidebars:
 * a soft highlight that glides between rows marked `data-nav-row`, a hairline
 * once the list is scrolled, and bringing a freshly opened group into view.
 * The highlight is moved through the DOM so hovering never re-renders the sidebar.
 */
export function useNavMotion() {
  const navRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLSpanElement>(null);
  const [scrolled, setScrolled] = useState(false);

  // After a reload the menu starts at the top: bring the open page's entry into view (once per entry, so scrolling stays free).
  const revealed = useRef<Element | null>(null);
  useEffect(() => {
    const box = navRef.current;
    const el = box?.querySelector('[aria-current="page"]');
    if (!box || !el || el === revealed.current) return;
    revealed.current = el;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.bottom > b.bottom || a.top < b.top) box.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  });

  const hideGlow = () => { if (glowRef.current) glowRef.current.style.opacity = '0'; };

  const onPointerOver = (e: PointerEvent<HTMLElement>) => {
    const box = navRef.current;
    const glow = glowRef.current;
    if (!box || !glow || e.pointerType !== 'mouse') return;
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-nav-row]');
    if (!row || row.getAttribute('aria-current') === 'page') { hideGlow(); return; }
    const a = row.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    glow.style.opacity = '1';
    glow.style.height = `${a.height}px`;
    glow.style.width = `${a.width}px`;
    glow.style.transform = `translate(${a.left - b.left + box.scrollLeft}px, ${a.top - b.top + box.scrollTop}px)`;
  };

  /** Call with the group's header when it is about to open. */
  const revealGroup = (header: HTMLElement) => {
    window.setTimeout(() => {
      const box = navRef.current;
      const wrap = header.parentElement;
      if (!box || !wrap) return;
      const hidden = wrap.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom;
      const room = header.getBoundingClientRect().top - box.getBoundingClientRect().top;
      if (hidden > 0) box.scrollBy({ top: Math.min(hidden + 8, room), behavior: 'smooth' });
    }, 420);
  };

  return {
    scrolled,
    glowRef,
    revealGroup,
    navProps: {
      ref: navRef,
      onPointerOver,
      onPointerLeave: hideGlow,
      onScroll: (e: UIEvent<HTMLElement>) => setScrolled(e.currentTarget.scrollTop > 0),
    },
  };
}
