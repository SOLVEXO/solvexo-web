import type { ThemeCustomSectionDef } from '../themeManifest';

export const APP_DOWNLOAD_KEY = 'app.download';

export const APP_DOWNLOAD_DEF: ThemeCustomSectionDef = {
  key: APP_DOWNLOAD_KEY, label: 'App download (badges + QR)', color: '#111827',
  description: 'Real App Store and Google Play buttons, an optional QR code and a phone photo. Three layouts.',
  fields: [
    { key: 'eyebrow', kind: 'text', label: 'Small label above', maxLength: 60 },
    { key: 'heading', kind: 'text', label: 'Heading', maxLength: 120 },
    { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 300 },
    { key: 'iosUrl', kind: 'text', label: 'App Store link (https)', maxLength: 300, placeholder: 'https://apps.apple.com/...' },
    { key: 'androidUrl', kind: 'text', label: 'Google Play link (https)', maxLength: 300, placeholder: 'https://play.google.com/store/apps/...' },
    { key: 'showQr', kind: 'select', label: 'QR code', options: [{ value: 'yes', label: 'Show' }, { value: 'no', label: 'Hide' }] },
    { key: 'qrUrl', kind: 'text', label: 'QR points to (empty = first store link)', maxLength: 300 },
    { key: 'qrLabel', kind: 'text', label: 'Text under the QR', maxLength: 60 },
    { key: 'imageUrl', kind: 'image', label: 'Phone / app photo' },
    { key: 'layout', kind: 'select', label: 'Layout', options: [{ value: 'split', label: 'Text + photo side by side' }, { value: 'banner', label: 'Centred banner card' }, { value: 'strip', label: 'Slim strip (footer-like)' }] },
    { key: 'tone', kind: 'select', label: 'Colours', options: [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'plain', label: 'Page background' }, { value: 'custom', label: 'My colours' }] },
    { key: 'bgColor', kind: 'color', label: 'Background (My colours)' },
    { key: 'textColor', kind: 'color', label: 'Text (My colours)' },
    { key: 'badgeTone', kind: 'select', label: 'Button colour', options: [{ value: 'black', label: 'Black' }, { value: 'white', label: 'White' }] },
  ],
  defaults: { heading: 'Shop faster in our app', text: 'Scan the code or tap a button to get the app.', showQr: 'yes', qrLabel: 'Scan to download', layout: 'split', tone: 'dark', badgeTone: 'black' },
};
