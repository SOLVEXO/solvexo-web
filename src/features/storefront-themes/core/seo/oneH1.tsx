import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react';

/** True while some OTHER element on the page already is an `<h1>` (a hero, a product name...). Follows pages that load late. */
function useOtherH1() {
  const ref = useRef<HTMLHeadingElement & HTMLDivElement>(null);
  const [other, setOther] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      setOther([...document.querySelectorAll('h1')].some((h) => h !== ref.current && !h.hasAttribute('data-sx-h1-auto')));
    };
    check();
    const observer = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(check); });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, []);
  return [ref, other] as const;
}

/** A theme's own page title: the `<h1>` when the page has no other one, otherwise a plain element with the same class. */
export function AutoHeading({ children, className, fallback = 'p' }: { children: ReactNode; className?: string; fallback?: ElementType }) {
  const [ref, other] = useOtherH1();
  const Tag: ElementType = other ? fallback : 'h1';
  return <Tag ref={ref} className={className} data-sx-h1-auto="">{children}</Tag>;
}

/** A hidden `<h1>` for a page whose sections draw none (nothing changes on screen). */
export function EnsureH1({ title }: { title: string }) {
  const [ref, other] = useOtherH1();
  if (other || !title) return null;
  return <h1 ref={ref} className="sr-only" data-sx-h1-auto="">{title}</h1>;
}
