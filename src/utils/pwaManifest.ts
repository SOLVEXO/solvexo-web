/**
 * "Add to Home Screen" for every site on its own: a store gets its own name + logo, the seller dashboard and the
 * admin panel get the Solvexo ones. The manifest is built in the browser (a store's name and logo are not known
 * until its data arrives) and linked as a blob address.
 */
export interface PwaManifestInput {
  name: string;
  shortName?: string;
  /** Square icon (https). Cloudinary pictures are resized to the sizes phones ask for. */
  iconUrl?: string | null;
  themeColor?: string | null;
  backgroundColor?: string | null;
  startUrl?: string;
  description?: string;
}

const HEX = /^#[0-9a-f]{3,8}$/i;
let currentUrl: string | null = null;
let lastKey = '';

function sized(url: string, size: number): string {
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', `/upload/w_${size},h_${size},c_pad,b_white,f_png/`);
  }
  return url;
}

export function setPwaManifest(input: PwaManifestInput): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL.createObjectURL !== 'function') return;
  const name = (input.name || '').trim().slice(0, 45);
  if (!name) return;
  const key = JSON.stringify(input);
  if (key === lastKey) return;
  lastKey = key;

  const icons = input.iconUrl && /^https:\/\//.test(input.iconUrl)
    ? [
        { src: sized(input.iconUrl, 192), sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: sized(input.iconUrl, 512), sizes: '512x512', type: 'image/png', purpose: 'any' },
      ]
    : [
        { src: `${window.location.origin}/brand/solvexo-icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `${window.location.origin}/brand/solvexo-icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      ];

  const manifest = {
    name,
    short_name: (input.shortName || name).slice(0, 12),
    description: input.description,
    start_url: input.startUrl ?? `${window.location.origin}/`,
    scope: `${window.location.origin}/`,
    display: 'standalone',
    background_color: input.backgroundColor && HEX.test(input.backgroundColor) ? input.backgroundColor : '#ffffff',
    theme_color: input.themeColor && HEX.test(input.themeColor) ? input.themeColor : '#ffffff',
    icons,
  };

  const next = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
  let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
  if (!link) { link = document.createElement('link'); link.rel = 'manifest'; document.head.appendChild(link); }
  link.href = next;
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = next;
}
