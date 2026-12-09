import { useEffect, useState } from 'react';

/**
 * The photos of the appointment service the visitor picked: one large picture and small
 * thumbnails to switch between them. Shared by every theme's booking page, so a seller's
 * trip / treatment / class photos show up whichever theme the store uses. It has no colours
 * of its own: the active thumbnail is outlined with the surrounding text colour, and the
 * theme passes its own corner radius.
 */
export function ServicePhotos({ images, name, radius = 12, className = '' }: { images?: string[] | null; name: string; radius?: number; className?: string }) {
  const list = (images ?? []).filter((u) => typeof u === 'string' && u.trim()).slice(0, 8);
  const [i, setI] = useState(0);
  // A different service has a different set of pictures: start from the first one again.
  const key = list.join('|');
  useEffect(() => { setI(0); }, [key]);
  if (!list.length) return null;
  const current = list[Math.min(i, list.length - 1)];
  return (
    <div className={className} data-service-photos>
      <img src={current} alt={name} loading="lazy" className="block w-full object-cover" style={{ aspectRatio: '16 / 9', borderRadius: radius }} />
      {list.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto" role="group" aria-label={name}>
          {list.map((src, n) => (
            <button
              key={src + n}
              type="button"
              onClick={() => setI(n)}
              aria-label={`${name} ${n + 1}`}
              aria-pressed={n === i}
              className="shrink-0 cursor-pointer border-0 bg-transparent p-0"
              style={{ borderRadius: Math.min(radius, 10), outline: n === i ? '2px solid currentColor' : '2px solid transparent', outlineOffset: 2, opacity: n === i ? 1 : 0.7 }}
            >
              <img src={src} alt="" loading="lazy" className="block size-14 object-cover" style={{ borderRadius: Math.min(radius, 10) }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** One cover picture for a service card (the first photo). Nothing is drawn when the service has no photo. */
export function ServiceCover({ images, radius = 12, className = '' }: { images?: string[] | null; radius?: number; className?: string }) {
  const src = (images ?? []).find((u) => typeof u === 'string' && u.trim());
  if (!src) return null;
  return <img src={src} alt="" loading="lazy" className={`block w-full object-cover ${className}`} style={{ aspectRatio: '16 / 9', borderRadius: radius }} />;
}
