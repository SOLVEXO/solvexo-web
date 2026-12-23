import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { VideoEmbed, isDirectVideo } from './VideoEmbed';
import { useInlineEditActive } from './inlineEdit';
import { TrimVideo, readTrim, whole } from './videoTrim';

type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- seller-authored section settings

/** YouTube / Vimeo watch link -> player embed URL (null for anything else). */
export function videoEmbedUrl(url: string): { src: string; kind: 'youtube' | 'vimeo' } | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { src: `https://www.youtube-nocookie.com/embed/${yt[1]}`, kind: 'youtube' };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return vm ? { src: `https://player.vimeo.com/video/${vm[1]}`, kind: 'vimeo' } : null;
}

/** What the section can play: an embed, a direct/uploaded file, or nothing. */
export function resolveVideo(s: S): { embed: ReturnType<typeof videoEmbedUrl>; file: string | null } {
  const url = String(s.videoUrl ?? '');
  const embed = !s.videoFileUrl && url ? videoEmbedUrl(url) : null;
  const file = s.videoFileUrl ? String(s.videoFileUrl) : (!embed && isDirectVideo(url) ? url : null);
  return { embed, file };
}

/** True once the box is within `margin` px of the screen (or at once when the browser cannot tell). A big video file must not
 *  start downloading while the visitor is still at the top of the page; it makes the first paint and the cache wait for megabytes. */
function useNearViewport(margin = 500): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (near || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: `${margin}px` });
    io.observe(el);
    return () => io.disconnect();
  }, [near, margin]);
  return [ref, near];
}

const WIDTH_PX: Record<string, number | null> = { narrow: 720, standard: 960, wide: 1200, full: null };
const RATIO: Record<string, string> = { '16:9': '16 / 9', '4:3': '4 / 3', '1:1': '1 / 1', '21:9': '21 / 9', '9:16': '9 / 16' };
const RADIUS: Record<string, number> = { none: 0, small: 8, medium: 16, large: 28 };

/** The player box of the Video section, shared by every theme (the theme only passes its own corner radius and colours).
 *  Options: width, aspect ratio, corners, cover image (click to play), autoplay (muted), loop, controls, fit, caption. */
export function VideoBody({ settings: s, radius, background, captionColor }: { settings: S; radius: number | string; background: string; captionColor: string }) {
  const editing = useInlineEditActive();
  const { embed, file } = resolveVideo(s);
  const [started, setStarted] = useState(false);
  const [boxRef, near] = useNearViewport();
  if (!embed && !file) return null;

  const widthKey = s.fullWidth === true ? 'full' : String(s.width ?? 'standard');
  let maxWidth = widthKey in WIDTH_PX ? WIDTH_PX[widthKey] : 960;
  const ratioKey = RATIO[String(s.aspectRatio)] ? String(s.aspectRatio) : '16:9';
  if (ratioKey === '9:16' && (maxWidth === null || maxWidth > 420)) maxWidth = 420; // a portrait video must not fill a desktop screen
  const ownCorner = typeof s.cornersPx === 'number' && Number.isFinite(s.cornersPx) && s.cornersPx >= 0 && s.cornersPx <= 500 ? s.cornersPx : null;
  const corner = ownCorner ?? (widthKey === 'full' && s.corners === undefined ? 0 : (RADIUS[String(s.corners)] ?? radius));
  const autoplay = s.autoplay === true;
  const loop = s.loop === true;
  const controls = s.showControls !== false;
  const cover = typeof s.coverImageUrl === 'string' && s.coverImageUrl ? s.coverImageUrl : '';
  const caption = typeof s.caption === 'string' ? s.caption.trim() : '';
  const title = String(s.heading || 'Video');
  const trim = readTrim(s);

  let player;
  if (embed) {
    const id = embed.src.split('/').pop() ?? '';
    const q = new URLSearchParams();
    if (embed.kind === 'youtube') {
      q.set('rel', '0');
      if (trim.start) q.set('start', String(whole(trim.start)));
      if (trim.end) q.set('end', String(whole(trim.end)));
      if (!controls) q.set('controls', '0');
      if (loop) { q.set('loop', '1'); q.set('playlist', id); }
      if (autoplay) { q.set('autoplay', '1'); q.set('mute', '1'); }
    } else {
      if (loop) q.set('loop', '1');
      if (autoplay) { q.set('autoplay', '1'); q.set('muted', '1'); }
    }
    const wantsCover = !!cover && !autoplay && !editing && !started;
    if (wantsCover) {
      player = (
        <button type="button" onClick={() => setStarted(true)} aria-label={`Play ${title}`} className="relative block size-full cursor-pointer border-0 bg-black p-0">
          <img src={cover} alt="" className="size-full object-cover" />
          <span className="absolute inset-0 grid place-items-center"><span className="grid size-16 place-items-center rounded-full bg-black/65 text-white"><Play size={28} fill="currentColor" /></span></span>
        </button>
      );
    } else {
      // Starting from the cover means the visitor asked for it: play at once.
      if (started && !autoplay) q.set('autoplay', '1');
      const qs = q.toString();
      // Vimeo has a start time (no end time) through the link's #t= part.
      const hash = embed.kind === 'vimeo' && trim.start ? `#t=${whole(trim.start)}s` : '';
      player = <VideoEmbed src={embed.src + (qs ? `?${qs}` : '') + hash} title={title} poster={cover || undefined} />;
    }
  } else {
    player = !near && !editing ? (
      <div className="size-full" style={{ background: '#000', ...(cover ? { backgroundImage: `url(${cover})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}) }} aria-hidden />
    ) : (
      <TrimVideo
        src={String(file) + (/#/.test(String(file)) ? '' : `#t=${trim.start || 0.1}`)}
        trim={trim}
        loop={loop}
        poster={cover || undefined}
        controls={controls}
        autoPlay={autoplay && !editing}
        muted={autoplay || s.muted === true}
        playsInline
        preload="metadata"
        className={`size-full ${s.fit === 'contain' ? 'object-contain' : 'object-cover'}`}
      ><track kind="captions" /></TrimVideo>
    );
  }

  return (
    <figure className="m-0">
      <div ref={boxRef} className="mx-auto overflow-hidden" style={{ ...(maxWidth ? { maxWidth } : {}), aspectRatio: RATIO[ratioKey], borderRadius: corner, background }}>
        {player}
      </div>
      {caption && <figcaption className="mx-auto mt-3 text-center text-sm" style={{ ...(maxWidth ? { maxWidth } : {}), color: captionColor }}>{caption}</figcaption>}
    </figure>
  );
}
