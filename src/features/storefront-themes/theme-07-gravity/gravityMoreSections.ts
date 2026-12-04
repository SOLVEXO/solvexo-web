import type { ThemeManifest } from '../themeManifest';

type CustomSection = NonNullable<ThemeManifest['customSections']>[number];

const COLOR = '#252525';
const opt = (...v: [string, string][]) => v.map(([value, label]) => ({ value, label }));
const SPACING = [
  { key: 'spacingTop', kind: 'number', label: 'Space above (px)', min: 0, max: 300 },
  { key: 'spacingBottom', kind: 'number', label: 'Space below (px)', min: 0, max: 300 },
] as const;
const ALIGN = { key: 'headingAlign', kind: 'select', label: 'Heading alignment', options: opt(['left', 'Left'], ['center', 'Center'], ['right', 'Right']) } as const;

/** More of Gravity's preset sections (key namespace `gravity.`). */
export const GRAVITY_MORE_SECTIONS: CustomSection[] = [
  {
    key: 'gravity.section_heading', label: 'Section heading', color: COLOR,
    description: 'A heading with an eyebrow line and a short text, to open a part of the page.',
    fields: [
      { key: 'eyebrow', kind: 'text', label: 'Eyebrow (small line above)', maxLength: 60 },
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 120 },
      { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 300 },
      { key: 'align', kind: 'select', label: 'Alignment', options: opt(['center', 'Center'], ['left', 'Left'], ['right', 'Right']) },
      { key: 'width', kind: 'number', label: 'Content width (px)', min: 300, max: 1600 },
      ...SPACING,
    ],
    defaults: { heading: 'Our collections', align: 'center', width: 900, spacingTop: 60, spacingBottom: 20 },
  },
  {
    key: 'gravity.feature_grid', label: 'Feature grid', color: COLOR,
    description: 'Numbered cards with a title and a short text (2-4 per row).',
    fields: [{ key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 }, ALIGN, { key: 'columns', kind: 'number', label: 'Columns', min: 1, max: 4 }, ...SPACING],
    defaults: { columns: 4, spacingTop: 60, spacingBottom: 60 },
    block: { key: 'item', label: 'Feature', fields: [{ key: 'mark', kind: 'text', label: 'Number or mark (optional)', maxLength: 6 }, { key: 'title', kind: 'text', label: 'Title', maxLength: 60 }, { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 220 }] },
    initialBlocks: 4,
  },
  {
    key: 'gravity.hover_grid', label: 'Hover-expand grid', color: COLOR,
    description: 'A row of tall photo panels. The one under the pointer grows and shows its text and button.',
    fields: [{ key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 }, ALIGN, { key: 'height', kind: 'number', label: 'Height (px)', min: 240, max: 900 }, ...SPACING],
    defaults: { height: 560, spacingTop: 60, spacingBottom: 60 },
    block: {
      key: 'panel', label: 'Panel',
      fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'heading', kind: 'text', label: 'Heading', maxLength: 70 },
        { key: 'text', kind: 'textarea', label: 'Text', rows: 2, maxLength: 200 },
        { key: 'buttonLabel', kind: 'text', label: 'Button label', maxLength: 30 },
        { key: 'link', kind: 'link', label: 'Button link' },
      ],
    },
    initialBlocks: 4,
  },
  {
    key: 'gravity.accordion_banner', label: 'Accordion banner', color: COLOR,
    description: 'Photo panels side by side. Click one and it opens wide while the others fold.',
    fields: [{ key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 }, ALIGN, { key: 'height', kind: 'number', label: 'Height (px)', min: 240, max: 900 }, ...SPACING],
    defaults: { height: 520, spacingTop: 60, spacingBottom: 60 },
    block: {
      key: 'panel', label: 'Panel',
      fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'heading', kind: 'text', label: 'Title', maxLength: 60 },
        { key: 'text', kind: 'textarea', label: 'Text (shown when open)', rows: 2, maxLength: 200 },
      ],
    },
    initialBlocks: 3,
  },
  {
    key: 'gravity.quick_links', label: 'Quick links banner', color: COLOR,
    description: 'A dark band with a row of large links, for collections or pages.',
    fields: [{ key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 }, ...SPACING],
    defaults: { heading: 'Shop by', spacingTop: 50, spacingBottom: 50 },
    block: { key: 'link', label: 'Link', fields: [{ key: 'label', kind: 'text', label: 'Label', maxLength: 40 }, { key: 'link', kind: 'link', label: 'Link' }] },
    initialBlocks: 5,
  },
];
