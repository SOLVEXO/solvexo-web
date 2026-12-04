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
    key: 'gravity.timeline_slider', label: 'Timeline slider', color: COLOR,
    description: 'A row of dated steps (year, title, text, photo) with arrows, for your story or milestones.',
    fields: [{ key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 }, ...SPACING],
    defaults: { heading: 'Our story', spacingTop: 60, spacingBottom: 60 },
    block: { key: 'step', label: 'Step', fields: [{ key: 'year', kind: 'text', label: 'Year or label', maxLength: 20 }, { key: 'title', kind: 'text', label: 'Title', maxLength: 70 }, { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 260 }, { key: 'imageUrl', kind: 'image', label: 'Photo (optional)' }] },
    initialBlocks: 4,
  },
  {
    key: 'gravity.premium_hero', label: 'Premium hero banner', color: COLOR,
    description: 'A full-width photo with a dark layer, a big heading, text and up to two buttons.',
    fields: [
      { key: 'imageUrl', kind: 'image', label: 'Photo' },
      { key: 'eyebrow', kind: 'text', label: 'Eyebrow', maxLength: 60 },
      { key: 'heading', kind: 'text', label: 'Heading', maxLength: 120 },
      { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 300 },
      { key: 'button1', kind: 'text', label: 'Button 1 label', maxLength: 30 },
      { key: 'link1', kind: 'link', label: 'Button 1 link' },
      { key: 'button2', kind: 'text', label: 'Button 2 label', maxLength: 30 },
      { key: 'link2', kind: 'link', label: 'Button 2 link' },
      { key: 'overlay', kind: 'number', label: 'Dark layer (%)', min: 0, max: 90 },
      { key: 'height', kind: 'select', label: 'Height', options: opt(['full', 'Full screen'], ['80', 'Four-fifths'], ['two_third', 'Two-thirds'], ['half', 'Half'], ['adapt', 'Adapt to content']) },
      { key: 'align', kind: 'select', label: 'Text alignment', options: opt(['left', 'Left'], ['center', 'Center'], ['right', 'Right']) },
    ],
    defaults: { heading: 'Premium collection', overlay: 35, height: '80', align: 'left' },
  },
  {
    key: 'gravity.luxury_marquee', label: 'Luxury marquee hero', color: COLOR,
    description: 'Giant words scrolling across a photo band, with a line of copy and a button underneath.',
    fields: [
      { key: 'imageUrl', kind: 'image', label: 'Background photo' },
      { key: 'words', kind: 'text', label: 'Scrolling words', maxLength: 80 },
      { key: 'speed', kind: 'number', label: 'Speed (seconds per loop)', min: 10, max: 200 },
      { key: 'text', kind: 'textarea', label: 'Text', rows: 2, maxLength: 220 },
      { key: 'button', kind: 'text', label: 'Button label', maxLength: 30 },
      { key: 'link', kind: 'link', label: 'Button link' },
      ...SPACING,
    ],
    defaults: { words: 'Luxury // Fabric //', speed: 40, spacingTop: 100, spacingBottom: 100 },
  },
  {
    key: 'gravity.testimonial_image', label: 'Testimonial with image', color: COLOR,
    description: 'One big quote with a portrait beside it.',
    fields: [
      { key: 'imageUrl', kind: 'image', label: 'Portrait' },
      { key: 'quote', kind: 'textarea', label: 'Quote', rows: 4, maxLength: 400 },
      { key: 'name', kind: 'text', label: 'Name', maxLength: 60 },
      { key: 'role', kind: 'text', label: 'Role or place', maxLength: 60 },
      ...SPACING,
    ],
    defaults: { spacingTop: 60, spacingBottom: 60 },
  },
  {
    key: 'gravity.featured_blog', label: 'Featured blog', color: COLOR,
    description: 'The latest posts of your blog as cards with a "View full story" button.',
    fields: [{ key: 'heading', kind: 'text', label: 'Heading', maxLength: 90 }, ALIGN, { key: 'count', kind: 'number', label: 'Number of posts (1-6)', min: 1, max: 6 }, ...SPACING],
    defaults: { heading: 'FROM THE BLOG', count: 3, spacingTop: 60, spacingBottom: 60 },
  },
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
