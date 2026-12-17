// A product video is an uploaded file, a YouTube / Vimeo link, a direct link to a video file, or any other https link
// (opened in a new tab). One small parser tells the seller form and the storefront how to play it and which still
// image to show as its thumbnail.

export type ProductVideoKind = 'file' | 'youtube' | 'vimeo' | 'link';

/** Play range + progress bar the seller chose for this video (seconds; 0 = not set). */
export interface ProductVideoTrim {
  start: number; end: number; progress: boolean;
  /** Seller's player choices (only present when set): repeat, start by itself (muted), hide the player controls, show the whole video instead of filling the box. */
  loop?: boolean; autoplay?: boolean; hideControls?: boolean; fill?: boolean;
}

export interface ParsedProductVideo {
  kind: ProductVideoKind;
  /** What to put in a <video src> (file), an <iframe src> (youtube / vimeo) or an <a href> (link). */
  src: string;
  /** A still frame for the thumbnail / player poster (Vimeo's comes from the free vumbnail.com service). */
  poster: string | null;
  /** Start / stop second and progress bar. Stored inside the saved link itself (see `withVideoTrim`), so no product field is needed. */
  trim: ProductVideoTrim;
}

// The seller's play range travels in the link's own #fragment ("#sxv=30,90,1" = start 30 s, stop 90 s, progress bar on). A fragment is never
// sent to the video host, so the link keeps working everywhere and a product saved with it needs no new field.
// An optional 4th part holds the player choices as letters: l = repeat, a = play automatically (muted), n = no controls, f = fill the box.
const TRIM_RE = /#sxv=(\d{0,6}),(\d{0,6}),([01])(?:,([lanf]{0,4}))?$/;

function readOpts(code: string | undefined): Pick<ProductVideoTrim, 'loop' | 'autoplay' | 'hideControls' | 'fill'> {
  const o: Pick<ProductVideoTrim, 'loop' | 'autoplay' | 'hideControls' | 'fill'> = {};
  if (code?.includes('l')) o.loop = true;
  if (code?.includes('a')) o.autoplay = true;
  if (code?.includes('n')) o.hideControls = true;
  if (code?.includes('f')) o.fill = true;
  return o;
}
function writeOpts(t: ProductVideoTrim): string {
  return (t.loop ? 'l' : '') + (t.autoplay ? 'a' : '') + (t.hideControls ? 'n' : '') + (t.fill ? 'f' : '');
}

/** What a <video> of this product needs from the seller's choices (controls on unless hidden, muted when it starts by itself). */
export function productVideoPlayProps(trim: ProductVideoTrim | undefined): { props: { controls: boolean; autoPlay: boolean; muted: boolean; loop: boolean }; fitClass: string } {
  const autoPlay = !!trim?.autoplay;
  return { props: { controls: !trim?.hideControls, autoPlay, muted: autoPlay, loop: !!trim?.loop }, fitClass: trim?.fill ? 'object-cover' : 'object-contain' };
}

/** Splits a saved link into the plain link and the seller's play range. */
export function splitVideoTrim(raw: string | null | undefined): { url: string; trim: ProductVideoTrim } {
  const text = String(raw ?? '').trim();
  const m = text.match(TRIM_RE);
  if (!m) return { url: text, trim: { start: 0, end: 0, progress: false } };
  const start = Number(m[1] || 0);
  let end = Number(m[2] || 0);
  if (end && end <= start) end = 0;
  return { url: text.slice(0, m.index), trim: { start, end, progress: false, ...readOpts(m[4]) } }; // the progress bar option was removed; an older saved flag is ignored
}

/** Puts a play range into a link (an empty range removes it). Any old range on the link is replaced. */
export function withVideoTrim(raw: string, trim: ProductVideoTrim): string {
  const { url } = splitVideoTrim(raw);
  const start = Math.max(0, Math.min(86400, Math.floor(trim.start || 0)));
  let end = Math.max(0, Math.min(86400, Math.floor(trim.end || 0)));
  if (end && end <= start) end = 0;
  const opts = writeOpts(trim);
  if (!start && !end && !opts) return url;
  // a link that already has a #fragment of its own cannot carry ours
  return /#/.test(url) ? url : `${url}#sxv=${start || ''},${end || ''},0${opts ? `,${opts}` : ''}`;
}

function youtubeId(u: URL): string | null {
  const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
  if (host === 'youtu.be') return u.pathname.split('/')[1] || null;
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') return u.searchParams.get('v');
    const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/);
    if (m) return m[1];
  }
  return null;
}

function vimeoId(u: URL): string | null {
  const host = u.hostname.replace(/^www\./, '');
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;
  const m = u.pathname.match(/(\d{5,})/);
  return m ? m[1] : null;
}

export function parseProductVideo(raw: string | null | undefined): ParsedProductVideo | null {
  const { url, trim } = splitVideoTrim(raw);
  if (!url) return null;
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const fileSrc = trim.start ? `${url}#t=${trim.start}` : url; // the browser opens a file at this second

  const yt = youtubeId(u);
  if (yt && /^[\w-]{6,20}$/.test(yt)) {
    const range = `${trim.start ? `&start=${trim.start}` : ''}${trim.end ? `&end=${trim.end}` : ''}${trim.hideControls ? '&controls=0' : ''}${trim.loop ? `&loop=1&playlist=${yt}` : ''}${trim.autoplay ? '&autoplay=1&mute=1' : ''}`;
    return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt}?rel=0&modestbranding=1${range}`, poster: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, trim };
  }
  const vm = vimeoId(u);
  if (vm) {
    const q = [trim.loop ? 'loop=1' : '', trim.autoplay ? 'autoplay=1&muted=1' : ''].filter(Boolean).join('&');
    return { kind: 'vimeo', src: `https://player.vimeo.com/video/${vm}${q ? `?${q}` : ''}${trim.start ? `#t=${trim.start}s` : ''}`, poster: `https://vumbnail.com/${vm}.jpg`, trim };
  }

  if (u.hostname === 'res.cloudinary.com') {
    // Cloudinary serves a still frame of a video when the extension is swapped for .jpg
    return /\/video\/upload\//.test(u.pathname) ? { kind: 'file', src: fileSrc, poster: url.replace(/\.[a-z0-9]{2,4}(\?.*)?$/i, '.jpg'), trim } : null;
  }
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || /^[\d.]+$/.test(host) || host.includes(':')) return null;
  // A direct link to a video file plays in the page; any other https page opens in a new tab.
  if (/\.(mp4|webm|mov|m4v|ogv)$/i.test(u.pathname)) return { kind: 'file', src: fileSrc, poster: null, trim };
  return { kind: 'link', src: url, poster: null, trim };
}
