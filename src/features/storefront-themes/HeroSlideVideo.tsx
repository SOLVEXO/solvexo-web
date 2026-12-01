import { useEffect, useRef, useState } from 'react';
import { isDirectVideo } from './VideoEmbed';

type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored block settings

/** True when this hero slide carries a playable background video (desktop or phone). */
export function slideHasVideo(s: S): boolean {
  return isDirectVideo(String(s.videoUrl ?? '')) || isDirectVideo(String(s.mobileVideoUrl ?? ''));
}

/** Background video of a hero slide, shared by every theme. Sits over the slide's image (which stays as the poster and as the
 *  fallback for visitors who asked for less motion) and under the text. A separate phone video can be chosen; with only one
 *  video it is used on every screen. Plays only while its slide is the visible one. */
export function HeroSlideVideo({ settings: s, active, reserveSpace }: { settings: S; active: boolean; reserveSpace?: boolean }) {
  const desktop = isDirectVideo(String(s.videoUrl ?? '')) ? String(s.videoUrl) : null;
  const phone = isDirectVideo(String(s.mobileVideoUrl ?? '')) ? String(s.mobileVideoUrl) : null;
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!q) return;
    setReduced(q.matches);
    const on = () => setReduced(q.matches);
    q.addEventListener?.('change', on);
    return () => q.removeEventListener?.('change', on);
  }, []);
  if (!desktop && !phone) return null;
  return (
    <>
      {reserveSpace && <div aria-hidden className="block w-full" style={{ aspectRatio: '16 / 9' }} />}
      {!reduced && desktop && <SlideVideo src={desktop} poster={s.imageUrl} active={active} className={phone ? 'hidden md:block' : ''} />}
      {!reduced && phone && <SlideVideo src={phone} poster={s.imageUrl} active={active} className={desktop ? 'md:hidden' : 'md:hidden'} />}
    </>
  );
}

function SlideVideo({ src, poster, active, className }: { src: string; poster?: string; active: boolean; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (active) {
      const started = v.play() as Promise<void> | undefined; // older browsers return nothing
      started?.catch?.(() => { /* autoplay blocked: the poster image stays */ });
    } else v.pause();
  }, [active]);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay={active}
      preload={active ? 'auto' : 'metadata'}
      aria-hidden
      tabIndex={-1}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
    />
  );
}
