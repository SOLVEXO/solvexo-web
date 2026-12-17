import { useEffect, useState } from 'react';
import { isDirectVideo } from './VideoEmbed';
import { TrimVideo, readTrim, HERO_TRIM_KEYS, type VideoTrim } from './videoTrim';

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
  const trim = readTrim(s, HERO_TRIM_KEYS);
  return (
    <>
      {reserveSpace && <div aria-hidden className="block w-full" style={{ aspectRatio: '16 / 9' }} />}
      {!reduced && desktop && <SlideVideo src={desktop} poster={s.imageUrl} active={active} trim={trim} className={phone ? 'hidden md:block' : ''} />}
      {!reduced && phone && <SlideVideo src={phone} poster={s.imageUrl} active={active} trim={trim} className={desktop ? 'md:hidden' : 'md:hidden'} />}
    </>
  );
}

function SlideVideo({ src, poster, active, className, trim }: { src: string; poster?: string; active: boolean; className: string; trim: VideoTrim }) {
  return (
    <TrimVideo
      src={trim.start ? `${src}#t=${trim.start}` : src}
      trim={trim}
      active={active}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay={active}
      preload={active ? 'auto' : 'metadata'}
      aria-hidden
      tabIndex={-1}
      wrapperClassName={`absolute inset-0 ${className}`}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
    />
  );
}
