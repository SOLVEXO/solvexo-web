import { useEffect, useState } from 'react';
import { isDirectVideo } from './VideoEmbed';
import { TrimVideo, readTrim, readBackdrop, HERO_TRIM_KEYS, type VideoTrim } from './videoTrim';

type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored block settings

/** True when this hero slide carries a playable background video (desktop or phone). */
/** A link the <video> tag can try: a direct video file, or a storage / CDN link with no file ending at all (many upload and drive
 *  links look like that). Web pages (a trailing slash, .html), pictures and YouTube / Vimeo pages are not. If a link still cannot
 *  play, the slide's own image stays. */
function playableLink(url: string): boolean {
  if (isDirectVideo(url)) return true;
  if (!/^https:\/\/[^\s"'<>\\]+$/i.test(url) || /(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(url)) return false;
  let path: string;
  try { path = new URL(url).pathname; } catch { return false; }
  if (path === '' || path.endsWith('/')) return false;
  const last = path.split('/').pop() ?? '';
  return !/\.[a-z0-9]{1,5}$/i.test(last); // any other ending (.html, .jpg, ...) means it is not a video
}

export function slideHasVideo(s: S): boolean {
  return playableLink(String(s.videoUrl ?? '')) || playableLink(String(s.mobileVideoUrl ?? ''));
}

/** Background video of a hero slide, shared by every theme. Sits over the slide's image (which stays as the poster and as the
 *  fallback for visitors who asked for less motion) and under the text. A separate phone video can be chosen; with only one
 *  video it is used on every screen. Plays only while its slide is the visible one. */
export function HeroSlideVideo({ settings: s, active, reserveSpace }: { settings: S; active: boolean; reserveSpace?: boolean }) {
  const desktop = playableLink(String(s.videoUrl ?? '')) ? String(s.videoUrl) : null;
  const phone = playableLink(String(s.mobileVideoUrl ?? '')) ? String(s.mobileVideoUrl) : null;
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
  const look = readBackdrop(s, 'video');
  return (
    <>
      {reserveSpace && <div aria-hidden className="block w-full" style={{ aspectRatio: '16 / 9' }} />}
      {!reduced && desktop && <SlideVideo src={desktop} poster={s.imageUrl} active={active} trim={trim} look={look} className={phone ? 'hidden md:block' : ''} />}
      {!reduced && phone && <SlideVideo src={phone} poster={s.imageUrl} active={active} trim={trim} look={look} className={desktop ? 'md:hidden' : 'md:hidden'} />}
    </>
  );
}

function SlideVideo({ src, poster, active, className, trim, look }: { src: string; poster?: string; active: boolean; className: string; trim: VideoTrim; look: ReturnType<typeof readBackdrop> }) {
  return (
    <TrimVideo
      src={trim.start ? `${src}#t=${trim.start}` : src}
      trim={trim}
      active={active && look.autoplay}
      poster={poster}
      muted
      loop={look.loop}
      controls={look.controls}
      playsInline
      autoPlay={active && look.autoplay}
      preload={active ? 'auto' : 'metadata'}
      aria-hidden={!look.controls}
      tabIndex={look.controls ? 0 : -1}
      wrapperClassName={`absolute inset-0 ${className}`}
      className={`absolute inset-0 h-full w-full ${look.fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
    />
  );
}
