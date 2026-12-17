import { useState } from 'react';
import { TextStylePanel } from './TextStylePanel';
import { CardLookPanel } from './CardLookPanel';
import { BadgeStylePanel } from './BadgeStylePanel';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { SectionType } from '@/api/services/storefrontTypes';
import type { MetafieldOwnerResource } from '@/api/services/metafields';
import { SchemaForm, type FieldSchema } from './SchemaForm';
import { SECTION_META_BY_TYPE } from './sectionRegistry';
import { resolveSectionMeta } from './themeSectionMeta';
import type { PageOption } from './BlockFields';
import { ContentItemsEditor } from './ContentItemsEditor';
import { videoTrimFields } from './videoTrimFields';

/** Settings every (non-core) section has, Shopify-style — rendered by each
 *  theme's section wrapper (`storefront-themes/sectionSpacing.ts`). */
const COMMON_SECTION_SCHEMA: FieldSchema[] = [
  { key: 'spacingTop', kind: 'number', label: 'Space above (px)', min: -160, max: 160, step: 4, half: true, hint: 'A minus number pulls the section closer to (or over) the one above.' },
  { key: 'spacingBottom', kind: 'number', label: 'Space below (px)', min: -160, max: 160, step: 4, half: true },
  { key: 'paddingTop', kind: 'number', label: 'Inner space top (px)', min: 0, max: 160, step: 4, half: true },
  { key: 'paddingBottom', kind: 'number', label: 'Inner space bottom (px)', min: 0, max: 160, step: 4, half: true },
  {
    key: 'visibility', kind: 'select', label: 'Show on',
    options: [
      { value: 'all', label: 'All devices' },
      { value: 'desktop', label: 'Desktop and tablet only' },
      { value: 'mobile', label: 'Mobile only' },
      { value: 'tablet', label: 'Tablet only' },
      { value: 'large', label: 'Large screens only (1024px and up)' },
      { value: 'mobile-tablet', label: 'Mobile and tablet only' },
    ],
  },
  { key: 'fullWidth', kind: 'checkbox', label: 'Full width', hint: 'Content spans the whole screen instead of the centred page width.', defaultOff: true },
  { key: 'backgroundImageUrl', kind: 'image', label: 'Background image', hint: 'Shown behind this section. Wide images (1920px+) work best.' },
  { key: 'backgroundOverlay', kind: 'number', label: 'Image overlay darkness (%)', min: 0, max: 80, step: 5, showIf: s => !!s.backgroundImageUrl, hint: 'Darkens the image so text stays readable.' },
  { key: 'sectionBgColor', kind: 'color', label: 'Background colour', hint: 'Gives this section its own colour. Empty keeps the theme colour.' },
  { key: 'borderWidth', kind: 'number', label: 'Border thickness (px)', min: 0, max: 8, step: 1, half: true },
  { key: 'borderColor', kind: 'color', label: 'Border colour', showIf: s => Number(s.borderWidth) > 0, hint: 'Empty uses the text colour.' },
  { key: 'borderRadius', kind: 'number', label: 'Rounded corners (px)', min: 0, max: 80, step: 4, half: true },
  {
    key: 'shadow', kind: 'select', label: 'Shadow', half: true,
    options: [
      { value: 'none', label: 'None' },
      { value: 'soft', label: 'Soft' },
      { value: 'medium', label: 'Medium' },
      { value: 'strong', label: 'Strong' },
    ],
  },
  { key: 'anchorId', kind: 'text', label: 'Section ID', maxLength: 40, placeholder: 'e.g. our-story', hint: 'Link straight to this section with #our-story. Letters, numbers, - and _ only.' },
  { key: 'customCss', kind: 'textarea', label: 'Custom CSS', rows: 4, maxLength: 5000, placeholder: 'h2 { letter-spacing: 0.02em; }', hint: 'Applies to this section only. Plain properties style the section itself. Theme colours are set on each element, so add !important to override them (e.g. h2 { color: red !important; }).' },
];

/** Design v2: phone values, gradient/video background, text style, motion and "show when" rules. All optional, unset = the theme's look. */
const ALIGN_OPTIONS = [
  { value: 'default', label: 'Theme default' },
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];
const V2_FIELDS: FieldSchema[] = [
  { key: 'spacingTopMobile', kind: 'number', label: 'Space above on phone (px)', min: -160, max: 160, step: 4, half: true, hint: 'Empty = same as the value above.' },
  { key: 'spacingBottomMobile', kind: 'number', label: 'Space below on phone (px)', min: -160, max: 160, step: 4, half: true },
  { key: 'paddingTopMobile', kind: 'number', label: 'Inner space top on phone (px)', min: 0, max: 160, step: 4, half: true },
  { key: 'paddingBottomMobile', kind: 'number', label: 'Inner space bottom on phone (px)', min: 0, max: 160, step: 4, half: true },
  { key: 'gradientFrom', kind: 'color', label: 'Gradient: from colour', half: true, hint: 'Pick both colours to turn the gradient on.' },
  { key: 'gradientTo', kind: 'color', label: 'Gradient: to colour', half: true },
  { key: 'gradientAngle', kind: 'number', label: 'Gradient direction (degrees)', min: 0, max: 360, step: 15, showIf: s => !!s.gradientFrom && !!s.gradientTo, hint: '180 = top to bottom, 90 = left to right.' },
  { key: 'backgroundVideoUrl', kind: 'video', allowLink: true, label: 'Background video', hint: 'Plays muted on a loop behind the section. Keep it short and small (under 5 MB). Hidden for visitors who asked their device for less motion; the background image is shown instead.' },
  ...videoTrimFields({ start: 'backgroundVideoStart', end: 'backgroundVideoEnd' }, { videoKeys: ['backgroundVideoUrl'], showIf: s => !!s.backgroundVideoUrl }),
  { key: 'backgroundVideoLoop', kind: 'checkbox', label: 'Repeat the background video', hint: 'Off = it plays once and stops on the last picture.', showIf: s => !!s.backgroundVideoUrl },
  { key: 'backgroundVideoFit', kind: 'select', label: 'Background video fit', showIf: s => !!s.backgroundVideoUrl, options: [{ value: 'cover', label: 'Fill the section' }, { value: 'contain', label: 'Show whole video' }] },
  { key: 'textAlign', kind: 'select', label: 'Text alignment', options: ALIGN_OPTIONS, half: true },
  { key: 'textAlignMobile', kind: 'select', label: 'Text alignment on phone', options: ALIGN_OPTIONS, half: true },
  { key: 'textColor', kind: 'color', label: 'Text colour', half: true, hint: 'Paragraph and list text. Buttons keep their own colours.' },
  { key: 'elHeadingSize', kind: 'number', label: 'Heading size (px)', min: 10, max: 160, step: 2, hint: 'Empty = the theme size.' },
  { key: 'elHeadingSizeMobile', kind: 'number', label: 'Heading size on phone (px)', min: 10, max: 160, step: 2, },
  { key: 'elTextSize', kind: 'number', label: 'Text size (px)', min: 8, max: 60, step: 1, hint: 'Paragraphs and lists in this section.' },
  { key: 'elTextSizeMobile', kind: 'number', label: 'Text size on phone (px)', min: 8, max: 60, step: 1, },
  { key: 'elBtnBg', kind: 'color', label: 'Button colour', half: true },
  { key: 'elBtnColor', kind: 'color', label: 'Button text colour', half: true },
  { key: 'elBtnFontSize', kind: 'number', label: 'Button text size (px)', min: 8, max: 48, step: 1, half: true },
  { key: 'elBtnHeight', kind: 'number', label: 'Button height (px)', min: 24, max: 120, step: 2, half: true },
  { key: 'elBtnWidth', kind: 'number', label: 'Button width (px)', min: 60, max: 700, step: 10, half: true, showIf: s => s.elBtnFull !== true, hint: 'Empty = fits the text.' },
  { key: 'elBtnRadius', kind: 'number', label: 'Button corner roundness (px)', min: 0, max: 100, step: 2, half: true, hint: '0 = square, 100 = pill.' },
  { key: 'elBtnFull', kind: 'checkbox', label: 'Button takes the full width', defaultOff: true },
  { key: 'headingColor', kind: 'color', label: 'Heading colour', half: true, hint: 'Empty = follows the Text colour.' },
  { key: 'catalogLabelColor', kind: 'color', label: 'Small label colour', half: true, hint: 'The small line above the heading.' },
  { key: 'eyebrowSize', kind: 'number', label: 'Small label size (px)', min: 4, max: 400, step: 1, half: true },
  { key: 'eyebrowSizeMobile', kind: 'number', label: 'Small label size on phone (px)', min: 4, max: 400, step: 1, half: true },
  { key: 'eyebrowWeight', kind: 'number', label: 'Small label weight', min: 100, max: 900, step: 100, half: true },
  { key: 'eyebrowSpacing', kind: 'number', label: 'Small label letter spacing (px)', min: -10, max: 100, step: 0.5, half: true },
  {
    key: 'eyebrowCase', kind: 'select', label: 'Small label letters',
    options: [{ value: 'default', label: 'Theme default' }, { value: 'uppercase', label: 'UPPERCASE' }, { value: 'lowercase', label: 'lowercase' }, { value: 'capitalize', label: 'Capitalize Each Word' }, { value: 'none', label: 'As typed' }],
  },
  {
    key: 'headingWeight', kind: 'select', label: 'Heading weight', half: true,
    options: [{ value: 'default', label: 'Theme default' }, { value: 'normal', label: 'Regular' }, { value: 'medium', label: 'Medium' }, { value: 'semibold', label: 'Semibold' }, { value: 'bold', label: 'Bold' }, { value: 'black', label: 'Black' }],
  },
  {
    key: 'headingCase', kind: 'select', label: 'Heading letters', half: true,
    options: [{ value: 'default', label: 'Theme default' }, { value: 'uppercase', label: 'UPPERCASE' }, { value: 'lowercase', label: 'lowercase' }, { value: 'capitalize', label: 'Capitalize Each Word' }, { value: 'sentence', label: 'Sentence case' }, { value: 'none', label: 'As typed' }],
  },
  {
    key: 'animation', kind: 'select', label: 'Entrance animation',
    options: [
      { value: 'none', label: 'None' },
      { value: 'fade', label: 'Fade in' },
      { value: 'slide-up', label: 'Slide up' },
      { value: 'slide-left', label: 'Slide from left' },
      { value: 'slide-right', label: 'Slide from right' },
      { value: 'zoom', label: 'Zoom in' },
    ],
    hint: 'Plays once, when the visitor scrolls to this section. Not shown to visitors who asked their device for less motion.',
  },
  {
    key: 'animationSpeed', kind: 'select', label: 'Animation speed', half: true,
    options: [{ value: 'normal', label: 'Normal' }, { value: 'fast', label: 'Fast' }, { value: 'slow', label: 'Slow' }],
    showIf: s => !!s.animation && s.animation !== 'none',
  },
  { key: 'animationDuration', kind: 'number', label: 'Or your own animation time (ms)', min: 20, max: 60000, step: 50, slide: [100, 4000], placeholder: 'Uses the speed above', hint: 'Replaces Normal / Fast / Slow with any time you like.', showIf: s => !!s.animation && s.animation !== 'none' },
  { key: 'animationDelay', kind: 'number', label: 'Delay (ms)', min: 0, max: 60000, step: 50, slide: [0, 3000], half: true, showIf: s => !!s.animation && s.animation !== 'none' },
  { key: 'sticky', kind: 'checkbox', label: 'Stick to the top while scrolling', defaultOff: true, hint: 'The section stays visible at the top of the screen while the page scrolls past it.' },
  { key: 'stickyOffset', kind: 'number', label: 'Distance from the top (px)', min: 0, max: 300, step: 4, showIf: s => s.sticky === true, hint: 'Use your header height if the section hides behind a sticky header.' },
  {
    key: 'showTo', kind: 'select', label: 'Show to',
    options: [{ value: 'all', label: 'Everyone' }, { value: 'guests', label: 'Visitors who are not signed in' }, { value: 'customers', label: 'Signed-in customers' }],
  },
  { key: 'showFrom', kind: 'datetime', label: 'Show from', half: true, hint: 'Empty = no start date.' },
  { key: 'showUntil', kind: 'datetime', label: 'Hide after', half: true, hint: 'Empty = never hide. Times are in your own time zone.' },
  { key: 'showCountries', kind: 'text', label: 'Show only in these countries', maxLength: 200, placeholder: 'PK, AE, GB', hint: 'Two-letter country codes, separated by commas. Empty = every country.' },
  { key: 'hideCountries', kind: 'text', label: 'Hide in these countries', maxLength: 200, placeholder: 'US, CA' },
  { key: 'showLanguages', kind: 'text', label: 'Show only in these languages', maxLength: 100, placeholder: 'en, ur', hint: 'Language codes, separated by commas. Empty = every language.' },
];
const ALL_DESIGN_FIELDS: FieldSchema[] = [...COMMON_SECTION_SCHEMA, ...V2_FIELDS];
const pick = (keys: string[]): FieldSchema[] => keys.map(k => {
  const f = ALL_DESIGN_FIELDS.find(x => x.key === k);
  if (!f) throw new Error('Unknown design field ' + k);
  return f;
});

/** The "Design & visibility" panel, split into small groups (each opens by itself when it already holds a value). */
const DESIGN_GROUPS: { id: string; title: string; fields: FieldSchema[] }[] = [
  { id: 'spacing', title: 'Spacing & width', fields: pick(['spacingTop', 'spacingBottom', 'paddingTop', 'paddingBottom', 'spacingTopMobile', 'spacingBottomMobile', 'paddingTopMobile', 'paddingBottomMobile', 'fullWidth']) },
  { id: 'background', title: 'Background', fields: pick(['sectionBgColor', 'gradientFrom', 'gradientTo', 'gradientAngle', 'backgroundImageUrl', 'backgroundVideoUrl', 'backgroundVideoStart', 'backgroundVideoLoop', 'backgroundVideoFit', 'backgroundOverlay']) },
  { id: 'border', title: 'Border & shadow', fields: pick(['borderWidth', 'borderColor', 'borderRadius', 'shadow']) },
  { id: 'text', title: 'Text', fields: pick(['textAlign', 'textAlignMobile', 'textColor', 'headingColor', 'headingWeight', 'headingCase']) },
  { id: 'elements', title: 'Sizes & buttons', fields: pick(['elHeadingSize', 'elHeadingSizeMobile', 'elTextSize', 'elTextSizeMobile', 'elBtnBg', 'elBtnColor', 'elBtnFontSize', 'elBtnHeight', 'elBtnWidth', 'elBtnFull', 'elBtnRadius']) },
  { id: 'motion', title: 'Motion', fields: pick(['animation', 'animationSpeed', 'animationDuration', 'animationDelay', 'sticky', 'stickyOffset']) },
  { id: 'rules', title: 'Show when', fields: pick(['visibility', 'showTo', 'showFrom', 'showUntil', 'showCountries', 'hideCountries', 'showLanguages']) },
  { id: 'advanced', title: 'Advanced', fields: pick(['anchorId', 'customCss']) },
];

/** A group counts as "in use" when one of its fields holds a real (non-default) value, so it opens by itself. */
function groupInUse(fields: FieldSchema[], settings: Record<string, unknown> | undefined): boolean {
  return fields.some(f => {
    const v = settings?.[f.key];
    return v !== undefined && v !== null && v !== '' && v !== false && v !== 'default' && v !== 'none' && v !== 'all';
  });
}

function DesignGroup({ defaultOpen, title, fields, settings, onChange, storeId, pageOptions, ownerResource }: {
  title: string;
  defaultOpen?: boolean;
  fields: FieldSchema[];
  settings: Record<string, unknown>;
  onChange: Parameters<typeof SchemaForm>[0]['onChange'];
  storeId: string;
  pageOptions?: PageOption[];
  ownerResource?: MetafieldOwnerResource | null;
}) {
  const [open, setOpen] = useState(() => !!defaultOpen || groupInUse(fields, settings));
  return (
    <div className="border-b border-bone">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center gap-2 bg-transparent border-none cursor-pointer p-0 py-3 text-left text-[14px] font-semibold text-charcoal">
        {title}
        {!open && groupInUse(fields, settings) && <span className="size-1.5 rounded-full bg-brand-orange" aria-label="In use" />}
        <span className="ml-auto text-slate">{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
      </button>
      {open && (
        <div className="pb-2 pt-1">
          <SchemaForm schema={fields} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />
        </div>
      )}
    </div>
  );
}

/** Section-wide text style (sliders): every heading, paragraph and link of the section (cards keep their own look). Stored in `settings.textStyle`. */
function SectionTextStyle({ settings, onChange, field = 'textStyle', title = 'Text style (size, bold, italic, font…)' }: { settings: Record<string, any>; onChange: (next: Record<string, any>) => void; field?: 'textStyle' | 'headingStyle'; title?: string }) {
  const ts: Record<string, any> = settings[field] && typeof settings[field] === 'object' ? settings[field] : {};
  const [open, setOpen] = useState(() => Object.keys(ts).length > 0);
  const setKey = (key: string, v: unknown) => {
    const next = { ...ts };
    if (v === undefined || v === '') delete next[key]; else next[key] = v;
    const rest = { ...settings };
    if (Object.keys(next).length) rest[field] = next; else delete rest[field];
    onChange(rest);
  };
  return (
    <div className="border-b border-bone">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center gap-2 bg-transparent border-none cursor-pointer p-0 py-3 text-left text-[14px] font-semibold text-charcoal">
        {title}
        {!open && Object.keys(ts).length > 0 && <span className="size-1.5 rounded-full bg-brand-orange" aria-label="In use" />}
        <span className="ml-auto text-slate">{open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
      </button>
      {open && (
        <div className="pb-3 pt-1">
          <TextStylePanel style={ts} setKey={setKey} scope="section" />
          {Object.keys(ts).length > 0 && <button type="button" className="mt-2 text-[11px] underline text-slate" onClick={() => { const r = { ...settings }; delete r[field]; onChange(r); }}>Reset</button>}
        </div>
      )}
    </div>
  );
}

/** A section's own settings form (separate from its blocks) — thin wrapper
 *  around `SchemaForm`, driven by `SECTION_META_BY_TYPE[type].settingsSchema`,
 *  plus the shared "Design & visibility" groups every section gets. */
export function SectionFields({ type, settings, onChange, storeId, pageOptions, ownerResource }: {
  type: SectionType;
  settings: Record<string, any>;
  onChange: (next: Record<string, any>) => void;
  storeId: string;
  pageOptions?: PageOption[];
  /** Phase 9 — Dynamic Sources; see `SchemaForm`'s own doc comment. */
  ownerResource?: MetafieldOwnerResource | null;
}) {
  const meta = type === 'theme_section' ? resolveSectionMeta({ type, settings }) : SECTION_META_BY_TYPE[type];
  const schema = meta?.settingsSchema ?? [];
  const isLocked = meta?.locked;
  return (
    <div className="flex flex-col gap-3">
      {isLocked || schema.length === 0 ? (
        <SchemaForm schema={schema} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />
      ) : (
        <DesignGroup defaultOpen title="Content" fields={schema} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />
      )}
      {!isLocked && (
        <ContentItemsEditor value={settings.contentItems} onChange={contentItems => onChange({ ...settings, contentItems })} storeId={storeId} pageOptions={pageOptions} />
      )}
      {!isLocked && (
        <div>
          <SectionTextStyle settings={settings} onChange={onChange} />
          <SectionTextStyle settings={settings} onChange={onChange} field="headingStyle" title="Heading style (big, bold, outline, gradient…)" />
          <CardLookPanel value={settings.cardLook} onChange={v => { const r = { ...settings }; if (v) r.cardLook = v; else delete r.cardLook; onChange(r); }} />
          <div className="border-b border-bone pb-3"><BadgeStylePanel title="Badge & small text: look and position" startOpen={!!settings.eyebrow} extra={<SchemaForm schema={pick(['catalogLabelColor', 'eyebrowSize', 'eyebrowSizeMobile', 'eyebrowWeight', 'eyebrowSpacing', 'eyebrowCase'])} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />} hint={settings.eyebrow ? 'Choose where it sits (above, below, left, right of the heading), then colours, shape and icon.' : 'Nothing shows yet: type your text in "Badge / small text" in Content first.'} warn={!settings.eyebrow && !!settings.eyebrowBadge} value={settings.eyebrowBadge} onChange={badge => { const next = { ...settings }; if (badge) next.eyebrowBadge = badge; else delete next.eyebrowBadge; onChange(next); }} /></div>
          {DESIGN_GROUPS.map(g => (
            <DesignGroup key={g.id} title={g.title} fields={g.fields} settings={settings} onChange={onChange} storeId={storeId} pageOptions={pageOptions} ownerResource={ownerResource} />
          ))}
        </div>
      )}
    </div>
  );
}
