import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { ts } from '@/utils/tStatic';
import { scrollRootRef, scrollRootToTop } from '@/utils/scrollRoot';
import { gravityCfg } from '../gravitySettings';
import '../gravity-chrome.css';

/** Round back-to-top button: appears after 150px of scroll, arrow bobs, scrolls smoothly to the top. */
export function GravityBackToTop() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const target: HTMLElement | Window = scrollRootRef.current ?? window;
    const read = () => setShown((scrollRootRef.current ? scrollRootRef.current.scrollTop : window.scrollY) > 150);
    target.addEventListener('scroll', read, { passive: true });
    read();
    return () => target.removeEventListener('scroll', read);
  }, []);
  if (!gravityCfg.scrollTop.show) return null;
  return (
    <button type="button" className={`gx-btt ${gravityCfg.scrollTop.dark ? '' : 'is-light'} ${shown ? 'is-visible' : ''}`} onClick={() => scrollRootToTop('smooth')} aria-label={ts('pg.back_to_top', 'Back to top')} tabIndex={shown ? 0 : -1}>
      <ArrowUp size={20} aria-hidden />
    </button>
  );
}
