import { ts } from '@/utils/tStatic';

/**
 * The first thing a keyboard reaches: hidden until focused, jumps past the header. The colours come from the theme.
 * The page scrolls inside its own box, so the jump is done in code and leaves the address alone.
 */
export function SkipToContent({ background, color, radius }: { background: string; color: string; radius: string }) {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[2000] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
      style={{ background, color, borderRadius: radius }}
      onClick={(e) => {
        e.preventDefault();
        const main = document.getElementById('main-content');
        main?.focus({ preventScroll: true });
        main?.scrollIntoView?.({ block: 'start' });
      }}
    >
      {ts('pg.skip_to_content', 'Skip to content')}
    </a>
  );
}
