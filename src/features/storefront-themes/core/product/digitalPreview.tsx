import { useState, type CSSProperties } from 'react';
import { useProductPreview } from '../../../../hooks/marketplace/useProductPreview';
import { ts } from '../../../../utils/tStatic';
import { ImageLightbox } from '../../ImageLightbox';

/**
 * "Preview before you buy" for digital products. The logic lives here; the LOOK belongs to each theme, which passes
 * its own skin (see components/product/previewSkin.ts of a theme). The server only ever sends a watermarked / trimmed copy.
 */
export interface PreviewSkin {
  box?: { className?: string; style?: CSSProperties };
  heading?: { className?: string; style?: CSSProperties };
  button: { className?: string; style?: CSSProperties };
  /** The pages: thumbnails (click to enlarge). */
  list: { className: string; style?: CSSProperties };
  page: { className: string; style?: CSSProperties };
  /** Label under each page, e.g. "01". Left out when undefined. */
  pageLabel?: { className?: string; style?: CSSProperties; format: (n: number) => string };
}

export interface PreviewSettings { heading?: unknown; label?: unknown; open?: unknown }

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v : '');

/** `getSkin` is a function because a theme's tokens change at runtime with the seller's settings. */
export function makeProductPreview(getSkin: () => PreviewSkin) {
  function Panel({ productId, settings }: { productId: string; settings: PreviewSettings }) {
    const skin = getSkin();
    const alwaysOpen = settings.open === true;
    const { data, loading, error, load, reset } = useProductPreview(productId);
    const [open, setOpen] = useState(false);
    const [zoom, setZoom] = useState<number | null>(null);
    // A PDF shorter than the preview page count has no picture for the missing pages: those are dropped.
    const [broken, setBroken] = useState<string[]>([]);
    const [started, setStarted] = useState(false);
    // "Always open" loads once the panel is on the page (a ref callback keeps it out of an effect).
    const autoLoad = (node: HTMLDivElement | null) => {
      if (node && alwaysOpen && !started) { setStarted(true); load(); }
    };

    const toggle = () => {
      setOpen(!open);
      setBroken([]);
      // the links expire, so every opening asks for new ones
      if (open) reset();
      else load();
    };

    const images = data?.type === 'pdf' ? data.pages : data?.type === 'image' ? [data.url] : [];
    const shown = images.filter((u) => !broken.includes(u));
    const failed = !!error || (images.length > 0 && shown.length === 0);
    const previewWord = ts('product.preview', 'Preview');

    return (
      <div ref={autoLoad} className={skin.box?.className ?? 'my-3'} style={skin.box?.style}>
        {text(settings.heading) && <h3 className={skin.heading?.className ?? 'mt-0 mb-3 text-base font-semibold'} style={skin.heading?.style}>{text(settings.heading)}</h3>}
        {!alwaysOpen && (
          <button type="button" onClick={toggle} aria-expanded={open} className={skin.button.className} style={skin.button.style}>
            {open ? ts('common.close', 'Close') : text(settings.label) || ts('product.previewBefore', 'Preview before you buy')}
          </button>
        )}
        {(open || alwaysOpen) && (
          <div className={alwaysOpen ? '' : 'mt-3'}>
            {loading && <p role="status" className="m-0 text-sm opacity-70">{ts('product.loadingPreview', 'Loading preview…')}</p>}
            {failed && <p role="alert" className="m-0 text-sm">{ts('product.previewFailed', 'The preview could not be loaded. Please try again.')}</p>}
            {shown.length > 0 && (
              <ul className={`m-0 list-none p-0 ${skin.list.className}`} style={skin.list.style} data-lenis-prevent>
                {shown.map((url, i) => (
                  <li key={url} className="min-w-0 shrink-0 snap-start">
                    <button type="button" onClick={() => setZoom(i)} aria-label={`${previewWord} ${i + 1}`} className={`block w-full cursor-zoom-in overflow-hidden p-0 ${skin.page.className}`} style={skin.page.style}>
                      <img src={url} alt="" onError={() => setBroken((b) => [...b, url])} className="block h-auto w-full" />
                    </button>
                    {skin.pageLabel && <span aria-hidden="true" className={skin.pageLabel.className} style={skin.pageLabel.style}>{skin.pageLabel.format(i + 1)}</span>}
                  </li>
                ))}
              </ul>
            )}
            {data?.type === 'video' && <video src={data.url} controls controlsList="nodownload" playsInline className="w-full" style={skin.page.style} />}
            {data?.type === 'audio' && <audio src={data.url} controls controlsList="nodownload" className="w-full" />}
          </div>
        )}
        {zoom !== null && shown[zoom] && <ImageLightbox images={shown} index={zoom} alt={previewWord} onIndexChange={setZoom} onClose={() => setZoom(null)} />}
      </div>
    );
  }

  return function ProductPreview({ product, settings = {} }: { product: any; settings?: PreviewSettings }) {
    if (!product?._id || !product.digital?.previewAvailable) return null;
    // keyed: another product starts closed, without the previous one's pictures
    return <Panel key={product._id} productId={String(product._id)} settings={settings} />;
  };
}
