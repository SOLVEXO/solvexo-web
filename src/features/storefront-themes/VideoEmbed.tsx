import { Play } from 'lucide-react';
import { useInlineEditActive } from './inlineEdit';

/** YouTube/Vimeo player for the Video section.
 *
 *  The Customize preview lives in a sandboxed iframe without `allow-scripts`, and
 *  a nested player inherits that sandbox, so YouTube shows "An error occurred ...
 *  enable JavaScript". In the editor we therefore show the video's own poster
 *  (YouTube thumbnail) with a play badge; the real store renders the live player. */
export function VideoEmbed({ src, title, poster, referrerPolicy = 'strict-origin-when-cross-origin' }: { src: string; title: string; poster?: string; referrerPolicy?: React.HTMLAttributeReferrerPolicy }) {
  const editing = useInlineEditActive();
  if (!editing) {
    return <iframe src={src} title={title} className="size-full border-0" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy={referrerPolicy} loading="lazy" />;
  }
  const yt = src.match(/\/embed\/([\w-]{11})/);
  return (
    <div className="relative size-full bg-black" role="img" aria-label={title}>
      {(poster || yt) && <img src={poster || `https://i.ytimg.com/vi/${yt![1]}/hqdefault.jpg`} alt="" className="size-full object-cover" />}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-16 place-items-center rounded-full bg-black/65 text-white"><Play size={28} fill="currentColor" /></span>
      </span>
      <span className="absolute bottom-3 left-3 rounded bg-black/65 px-2 py-1 text-[11px] text-white">Video plays on your live store</span>
    </div>
  );
}

/** Adds a time fragment so the browser paints the first frame as the poster (a bare preload="metadata" video often stays a black box). */
export function videoStill(src: string): string {
  return /#/.test(src) ? src : src + '#t=0.1';
}

/** True for a link a <video> tag can actually play: a direct video file or an uploaded (Cloudinary) video. A web page such as a stock-video site page is not. */
export function isDirectVideo(url: string): boolean {
  if (!/^https:\/\//i.test(url)) return false;
  return /\.(mp4|webm|mov|m4v|ogv)$/i.test(url.split(/[?#]/)[0]) || /^https:\/\/res\.cloudinary\.com\/[^/]+\/video\//i.test(url);
}

/** Editor-only notice for a Video URL that is a web page, not a video. Nothing on the live store. */
export function VideoUnsupported() {
  const editing = useInlineEditActive();
  if (!editing) return null;
  return (
    <div className="mx-auto grid max-w-[960px] place-items-center rounded-xl border border-dashed border-current/30 p-8 text-center text-sm opacity-80" style={{ aspectRatio: '16 / 9' }}>
      <p className="m-0 max-w-[420px]">This link is a web page, not a video. Use a YouTube or Vimeo link, a direct .mp4 link, or upload the video file.</p>
    </div>
  );
}
