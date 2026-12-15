import type { FieldSchema } from '@/features/seller/store/Dashboard/OnlineStore/builder/SchemaForm';

/**
 * Editor fields of the Brand List (and the theme brand strips). One list so every theme offers the same
 * options; what each theme does when a field is left on "Theme default" lives in brandList.tsx `base`.
 * The server checks the same keys in solvexo-api `section-settings.validator.ts` (`logo_list`).
 */
const isGrid = (s: Record<string, any>) => s.layout === 'grid';
const isMarquee = (s: Record<string, any>) => s.layout === 'marquee';

export function brandListFields(opts: { withLogoHeight?: boolean } = {}): FieldSchema[] {
  const f: FieldSchema[] = [
    { key: 'layout', kind: 'select', label: 'Layout', options: [
      { value: 'theme', label: 'Theme default' }, { value: 'row', label: 'Row' }, { value: 'grid', label: 'Grid' }, { value: 'marquee', label: 'Scrolling strip' },
    ] },
    { key: 'columns', kind: 'number', label: 'Columns', min: 2, max: 8, half: true, showIf: isGrid, hint: 'Leave empty to fit as many as the width allows.' },
    { key: 'gridStyle', kind: 'select', label: 'Grid look', half: true, showIf: isGrid, options: [
      { value: 'theme', label: 'Theme default' }, { value: 'lines', label: 'Lines between brands' }, { value: 'spaced', label: 'Spaced apart' },
    ] },
    { key: 'align', kind: 'select', label: 'Alignment', showIf: s => !isGrid(s) && !isMarquee(s), options: [
      { value: 'theme', label: 'Theme default' }, { value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }, { value: 'right', label: 'Right' },
    ] },
    { key: 'speedSeconds', kind: 'number', label: 'Seconds per loop', min: 5, max: 240, half: true, showIf: isMarquee, hint: 'Smaller = faster.' },
    { key: 'direction', kind: 'select', label: 'Direction', half: true, showIf: isMarquee, options: [{ value: 'left', label: 'Right to left' }, { value: 'right', label: 'Left to right' }] },
    { key: 'pauseOnHover', kind: 'checkbox', label: 'Pause when the mouse is over it', showIf: isMarquee },
  ];
  if (opts.withLogoHeight) f.push({ key: 'logoHeight', kind: 'number', label: 'Logo height (px)', min: 24, max: 120, step: 4, half: true });
  f.push(
    { key: 'logoWidth', kind: 'number', label: 'Logo max width (px)', min: 40, max: 400, step: 10, half: true },
    { key: 'gap', kind: 'number', label: 'Space between (px)', min: 0, max: 120, half: true },
    { key: 'opacity', kind: 'number', label: 'Logo opacity (%)', min: 20, max: 100, half: true },
    { key: 'hover', kind: 'select', label: 'On hover', half: true, options: [
      { value: 'colour', label: 'Show colour (if grayscale)' }, { value: 'zoom', label: 'Zoom in' }, { value: 'lift', label: 'Lift up' }, { value: 'none', label: 'Nothing' },
    ] },
    { key: 'grayscale', kind: 'checkbox', label: 'Show brands in grayscale (colour on hover)', defaultOff: true },
    { key: 'cellBg', kind: 'select', label: 'Behind each brand', options: [
      { value: 'theme', label: 'Theme default' }, { value: 'transparent', label: 'Nothing' }, { value: 'white', label: 'White' }, { value: 'dark', label: 'Dark (for white logos)' }, { value: 'custom', label: 'My colour' },
    ] },
    { key: 'cellColor', kind: 'color', label: 'Background colour', showIf: s => s.cellBg === 'custom' },
    { key: 'cellBorder', kind: 'checkbox', label: 'Border around each brand', defaultOff: true },
    { key: 'cardShadow', kind: 'checkbox', label: 'Soft shadow under each brand', defaultOff: true },
    { key: 'cellRadius', kind: 'number', label: 'Corner roundness (px)', min: 0, max: 80, hint: 'Leave empty for the theme default.' },
  );
  return f;
}
