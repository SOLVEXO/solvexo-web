import { Play } from 'lucide-react';
import { useInlineEditActive } from './inlineEdit';

/** YouTube/Vimeo player for the Video section.
 *
 *  The Customize preview lives in a sandboxed iframe without `allow-scripts`, and
 *  a nested player inherits that sandbox, so YouTube shows "An error occurred ...
 *  enable JavaScript". In the editor we therefore show the video's own poster
 *  (YouTube thumbnail) with a play badge; the real store renders the live player. */
export function VideoEmbed({ src, title, referrerPolicy = 'strict-origin-when-cross-origin' }: { src: string; title: string; referrerPolicy?: React.HTMLAttributeReferrerPolicy }) {
  const editing = useInlineEditActive();
  if (!editing) {
    return <iframe src={src} title={title} className="size-full border-0" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy={referrerPolicy} loading="lazy" />;
  }
  const yt = src.match(/\/embed\/([\w-]{11})/);
  return (
    <div className="relative size-full bg-black" role="img" aria-label={title}>
      {yt && <img src={`https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`} alt="" className="size-full object-cover" />}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-16 place-items-center rounded-full bg-black/65 text-white"><Play size={28} fill="currentColor" /></span>
      </span>
      <span className="absolute bottom-3 left-3 rounded bg-black/65 px-2 py-1 text-[11px] text-white">Video plays on your live store</span>
    </div>
  );
}
