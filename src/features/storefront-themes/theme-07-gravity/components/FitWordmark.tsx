import { useEffect, useRef } from 'react';

const MAX_PX = 300;

/** The giant footer wordmark: sized so the store's whole name fits the width, whatever its length or font. */
export function FitWordmark({ text }: { text: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const fit = () => {
      el.style.fontSize = '100px';
      const width = el.getBoundingClientRect().width;
      if (width > 0) el.style.fontSize = `${Math.min(MAX_PX, (box.clientWidth * 98) / width)}px`;
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    // watching the name itself too: a web font that arrives late changes its width, not the box's
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);
  // letter-spacing is repeated here: inherited, it stays a fixed length from the parent's font size and the width no longer scales
  return <bdi ref={ref} style={{ display: 'inline-block', letterSpacing: '-.045em', paddingBottom: '.14em' }}>{text}</bdi>;
}
