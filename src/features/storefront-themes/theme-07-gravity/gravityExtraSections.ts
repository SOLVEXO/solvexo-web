import type { ThemeManifest } from '../themeManifest';

type CustomSection = NonNullable<ThemeManifest['customSections']>[number];

const COLOR = '#252525';
const opt = (...v: [string, string][]) => v.map(([value, label]) => ({ value, label }));
const SPACING = [
  { key: 'spacingTop', kind: 'number', label: 'Space above (px)', min: 0, max: 300 },
  { key: 'spacingBottom', kind: 'number', label: 'Space below (px)', min: 0, max: 300 },
] as const;

/** More Gravity sections (key namespace `gravity.`), added to the "Add section" list after the first set. */
export const GRAVITY_EXTRA_SECTIONS: CustomSection[] = [
  {
    key: 'gravity.before_after', label: 'Before / after slider', color: COLOR,
    description: 'Two photos of the same size with a draggable divider to compare them.',
    fields: [
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 },
      { key: 'beforeImage', kind: 'image', label: 'Before photo' },
      { key: 'afterImage', kind: 'image', label: 'After photo' },
      { key: 'beforeLabel', kind: 'text', label: 'Before label', maxLength: 30 },
      { key: 'afterLabel', kind: 'text', label: 'After label', maxLength: 30 },
      { key: 'start', kind: 'number', label: 'Divider start position (%)', min: 5, max: 95 },
      { key: 'ratio', kind: 'select', label: 'Shape', options: opt(['16 / 9', 'Wide (16:9)'], ['4 / 3', 'Landscape (4:3)'], ['1 / 1', 'Square']) },
      ...SPACING,
    ],
    defaults: { heading: '', beforeLabel: 'Before', afterLabel: 'After', start: 50, ratio: '16 / 9', spacingTop: 60, spacingBottom: 60 },
  },
  {
    key: 'gravity.map', label: 'Map', color: COLOR,
    description: 'An embedded map of your shop with an optional dark info card on top.',
    fields: [
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 },
      { key: 'address', kind: 'text', label: 'Address', maxLength: 200 },
      { key: 'lat', kind: 'text', label: 'Latitude (optional, exact pin)', maxLength: 20 },
      { key: 'lng', kind: 'text', label: 'Longitude (optional, exact pin)', maxLength: 20 },
      { key: 'card', kind: 'text', label: 'Card title (optional)', maxLength: 60 },
      { key: 'zoom', kind: 'number', label: 'Zoom (3-19)', min: 3, max: 19 },
      { key: 'height', kind: 'number', label: 'Map height (px)', min: 200, max: 900 },
      ...SPACING,
    ],
    defaults: { zoom: 15, height: 460, spacingTop: 60, spacingBottom: 60 },
  },
  {
    key: 'gravity.press', label: 'Press coverage', color: COLOR,
    description: 'A row of publication logos with the quote each one gave about you.',
    fields: [
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 },
      { key: 'columns', kind: 'number', label: 'Columns', min: 2, max: 6 },
      { key: 'grayscale', kind: 'checkbox', label: 'Show logos in grayscale (colour on hover)', defaultOff: true },
      ...SPACING,
    ],
    defaults: { heading: 'As seen in', columns: 4, spacingTop: 60, spacingBottom: 60 },
    block: {
      key: 'item', label: 'Publication',
      fields: [
        { key: 'logo', kind: 'image', label: 'Logo' },
        { key: 'name', kind: 'text', label: 'Name (used when there is no logo)', maxLength: 40 },
        { key: 'quote', kind: 'textarea', label: 'Quote', rows: 3, maxLength: 220 },
        { key: 'link', kind: 'link', label: 'Link (optional)' },
      ],
    },
    initialBlocks: 4,
  },
  {
    key: 'gravity.promo_tiles', label: 'Promo tiles', color: COLOR,
    description: '2-4 big photo tiles with a headline, short text and a button over the photo.',
    fields: [
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 },
      { key: 'columns', kind: 'number', label: 'Columns', min: 1, max: 4 },
      { key: 'height', kind: 'number', label: 'Tile height (px)', min: 240, max: 900 },
      ...SPACING,
    ],
    defaults: { columns: 3, height: 520, spacingTop: 60, spacingBottom: 60 },
    block: {
      key: 'tile', label: 'Tile',
      fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'heading', kind: 'text', label: 'Heading', maxLength: 80 },
        { key: 'text', kind: 'textarea', label: 'Text', rows: 2, maxLength: 200 },
        { key: 'buttonLabel', kind: 'text', label: 'Button label', maxLength: 30 },
        { key: 'link', kind: 'link', label: 'Button link' },
      ],
    },
    initialBlocks: 3,
  },
  {
    key: 'gravity.faq_group', label: 'FAQ group with photo', color: COLOR,
    description: 'A heading and questions beside a tall photo. Add one per topic and switch the photo side.',
    fields: [
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 },
      { key: 'imageUrl', kind: 'image', label: 'Photo (optional)' },
      { key: 'imageSide', kind: 'select', label: 'Photo side', options: opt(['left', 'Left'], ['right', 'Right']) },
      ...SPACING,
    ],
    defaults: { heading: 'Products', imageSide: 'left', spacingTop: 30, spacingBottom: 30 },
    block: {
      key: 'item', label: 'Question',
      fields: [
        { key: 'question', kind: 'text', label: 'Question', maxLength: 160 },
        { key: 'answer', kind: 'textarea', label: 'Answer', rows: 4, maxLength: 900 },
      ],
      defaults: { question: 'What size should I order?', answer: '' },
    },
    initialBlocks: 4,
  },
  {
    key: 'gravity.contact_info', label: 'Contact info cards', color: COLOR,
    description: 'Three cards for phone, opening hours and address. Any card can be dark.',
    fields: [...SPACING],
    defaults: { spacingTop: 60, spacingBottom: 40 },
    block: {
      key: 'card', label: 'Card',
      fields: [
        { key: 'icon', kind: 'select', label: 'Icon', options: opt(['phone', 'Phone'], ['clock', 'Clock'], ['pin', 'Location pin'], ['mail', 'Mail']) },
        { key: 'title', kind: 'text', label: 'Title', maxLength: 60 },
        { key: 'lines', kind: 'textarea', label: 'Lines (one per line)', rows: 4, maxLength: 300 },
        { key: 'dark', kind: 'select', label: 'Dark card', options: opt(['no', 'No'], ['yes', 'Yes']) },
      ],
      defaults: { icon: 'phone', dark: 'no' },
    },
    initialBlocks: 3,
  },
  {
    key: 'gravity.rich_text', label: 'Rich text', color: COLOR,
    description: 'A heading, a paragraph and an optional button on a white, grey or dark band.',
    fields: [
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 120 },
      { key: 'text', kind: 'textarea', label: 'Text', rows: 6, maxLength: 3000 },
      { key: 'buttonLabel', kind: 'text', label: 'Button label', maxLength: 30 },
      { key: 'link', kind: 'link', label: 'Button link' },
      { key: 'background', kind: 'select', label: 'Background', options: opt(['white', 'White'], ['grey', 'Grey'], ['dark', 'Dark']) },
      { key: 'align', kind: 'select', label: 'Text alignment', options: opt(['center', 'Center'], ['left', 'Left'], ['right', 'Right']) },
      { key: 'width', kind: 'number', label: 'Content width (px)', min: 400, max: 1600 },
      ...SPACING,
    ],
    defaults: { background: 'white', align: 'center', width: 900, spacingTop: 80, spacingBottom: 80 },
  },
];
