import type { FieldSchema } from './SchemaForm';

/**
 * Editor fields for the "Contact info" card and for a form's own look. Used by the `contact_info` section and by the
 * `contact_form` section (info card beside the form). Keys match core/contact/contactCard.ts and the API validator.
 * Every colour/number is optional: leave it empty and the theme's own look is used.
 */
const SHADOWS = [{ value: 'none', label: 'None' }, { value: 'soft', label: 'Soft' }, { value: 'strong', label: 'Strong' }];

/** Shows these fields only while `pred` holds (a field's own `showIf` still has to hold too). */
export function when(fields: FieldSchema[], pred: (s: Record<string, any>) => boolean): FieldSchema[] { // eslint-disable-line @typescript-eslint/no-explicit-any
  return fields.map(f => {
    const own = (f as { showIf?: (s: Record<string, any>) => boolean }).showIf; // eslint-disable-line @typescript-eslint/no-explicit-any
    return { ...f, showIf: own ? (s: Record<string, any>) => pred(s) && own(s) : pred } as FieldSchema; // eslint-disable-line @typescript-eslint/no-explicit-any
  });
}

/** The text of the card and its social icons. */
export function contactCardContentFields(): FieldSchema[] {
  return [
    { key: 'cardEyebrow', kind: 'text', label: 'Small label above the card heading (optional)', maxLength: 60, placeholder: 'e.g. CONTACT INFO' },
    { key: 'cardHeading', kind: 'text', label: 'Card heading', maxLength: 80, placeholder: 'Get in touch' },
    { key: 'cardText', kind: 'textarea', label: 'Card text', rows: 4, maxLength: 600, placeholder: 'A short welcome line above your address, phone and email.' },
    { key: 'showIcons', kind: 'checkbox', label: 'Show an icon before each line' },
    { key: 'showSocial', kind: 'checkbox', label: 'Show social icons', hint: 'Uses the social links you added in Header & Footer.' },
    { key: 'socialShape', kind: 'select', label: 'Social icon shape', half: true, showIf: s => s.showSocial !== false, options: [{ value: '', label: 'Same as footer' }, { value: 'circle', label: 'Round' }, { value: 'rounded', label: 'Square' }, { value: 'plain', label: 'Plain (no background)' }] },
    { key: 'socialSize', kind: 'number', label: 'Social icon size (px)', half: true, min: 12, max: 200, step: 2, showIf: s => s.showSocial !== false, hint: 'Empty = same as footer.' },
    { key: 'socialColor', kind: 'select', label: 'Social icon colour', half: true, showIf: s => s.showSocial !== false, options: [{ value: '', label: 'Same as footer' }, { value: 'brand', label: 'Each brand\'s own colour' }, { value: 'custom', label: 'One colour I choose' }] },
    { key: 'socialCustomColor', kind: 'color', label: 'Your colour', half: true, showIf: s => s.showSocial !== false && s.socialColor === 'custom' },
    { key: 'socialFilled', kind: 'checkbox', label: 'Solid buttons (full colour) instead of a soft tint', defaultOff: true, showIf: s => s.showSocial !== false && s.socialShape !== 'plain' },
  ];
}

/** The card's box: colours, border, corners, spacing, shadow, text size. */
export function contactCardLookFields(): FieldSchema[] {
  return [
    { key: 'cardBg', kind: 'color', label: 'Card background', half: true },
    { key: 'cardTextColor', kind: 'color', label: 'Card text colour', half: true },
    { key: 'iconColor', kind: 'color', label: 'Icon colour', half: true, showIf: s => s.showIcons !== false },
    { key: 'cardBorderColor', kind: 'color', label: 'Card border colour', half: true },
    { key: 'cardBorderWidth', kind: 'number', label: 'Card border width (px)', half: true, min: 0, max: 40, step: 1 },
    { key: 'cardRadius', kind: 'number', label: 'Card corner radius (px)', half: true, min: 0, max: 300, step: 2 },
    { key: 'cardPadding', kind: 'number', label: 'Card inner space (px)', half: true, min: 0, max: 300, step: 2 },
    { key: 'cardShadow', kind: 'select', label: 'Card shadow', half: true, options: SHADOWS },
  ];
}

/** Text of the card and of the heading above the form: sizes, weights, colours. Empty = the theme's own look. */
export function contactTextLookFields(): FieldSchema[] {
  return [
    { key: 'eyebrowSize', kind: 'number', label: 'Small label size (px)', half: true, min: 8, max: 80, step: 1 },
    { key: 'eyebrowWeight', kind: 'number', label: 'Small label boldness (100-900)', half: true, min: 100, max: 900, step: 100 },
    { key: 'eyebrowTracking', kind: 'number', label: 'Small label letter spacing (px)', half: true, min: 0, max: 30, step: 0.5 },
    { key: 'eyebrowUpper', kind: 'checkbox', label: 'Small label in CAPITAL LETTERS' },
    { key: 'cardHeadingColor', kind: 'color', label: 'Heading colour', half: true },
    { key: 'cardHeadingWeight', kind: 'number', label: 'Heading boldness (100-900)', half: true, min: 100, max: 900, step: 100 },
    { key: 'cardHeadingSize', kind: 'number', label: 'Card heading size (px)', half: true, min: 8, max: 200, step: 1 },
    { key: 'cardTextSize', kind: 'number', label: 'Card intro text size (px)', half: true, min: 8, max: 80, step: 1 },
    { key: 'itemValueSize', kind: 'number', label: 'Line text size (px)', half: true, min: 8, max: 80, step: 1 },
    { key: 'itemLabelSize', kind: 'number', label: 'Line label size (px)', half: true, min: 8, max: 60, step: 1 },
    { key: 'itemGap', kind: 'number', label: 'Space between lines (px)', half: true, min: 0, max: 120, step: 1 },
    { key: 'showDividers', kind: 'checkbox', label: 'Draw a line between the lines', defaultOff: true },
    { key: 'dividerColor', kind: 'color', label: 'Line colour', half: true, showIf: s => s.showDividers === true },
    { key: 'dividerWidth', kind: 'number', label: 'Line thickness (px)', half: true, min: 1, max: 20, step: 1, showIf: s => s.showDividers === true },
  ];
}

/** How the icon before each line is drawn: bare, or inside a filled square / circle. */
export function contactIconFields(): FieldSchema[] {
  return [
    { key: 'iconStyle', kind: 'select', label: 'Icon look', half: true, showIf: s => s.showIcons !== false, options: [{ value: 'plain', label: 'Just the icon' }, { value: 'square', label: 'In a filled square' }, { value: 'circle', label: 'In a filled circle' }] },
    { key: 'iconSize', kind: 'number', label: 'Icon size (px)', half: true, min: 8, max: 120, step: 1, showIf: s => s.showIcons !== false },
    { key: 'iconBg', kind: 'color', label: 'Icon box colour', half: true, showIf: s => s.showIcons !== false && (s.iconStyle === 'square' || s.iconStyle === 'circle') },
    { key: 'iconBoxSize', kind: 'number', label: 'Icon box size (px)', half: true, min: 16, max: 240, step: 2, showIf: s => s.showIcons !== false && (s.iconStyle === 'square' || s.iconStyle === 'circle') },
    { key: 'iconBoxRadius', kind: 'number', label: 'Icon box corner radius (px)', half: true, min: 0, max: 120, step: 1, showIf: s => s.showIcons !== false && s.iconStyle === 'square' },
  ];
}

/** Where the card sits beside the form. */
export function contactLayoutFields(): FieldSchema[] {
  return [
    { key: 'showInfo', kind: 'checkbox', label: 'Show a contact info card beside the form', defaultOff: true, hint: 'Add the card\'s lines (address, phone, email) with "Add Info line" below.' },
    { key: 'infoPosition', kind: 'select', label: 'Card position', half: true, showIf: s => s.showInfo === true, options: [{ value: 'left', label: 'Card on the left' }, { value: 'right', label: 'Card on the right' }] },
    { key: 'infoWidth', kind: 'number', label: 'Card width (% of the row)', half: true, min: 10, max: 90, step: 1, showIf: s => s.showInfo === true },
    { key: 'layoutGap', kind: 'number', label: 'Space between card and form (px)', half: true, min: 0, max: 400, step: 2, showIf: s => s.showInfo === true },
    { key: 'layoutAlign', kind: 'select', label: 'Card and form line up at', half: true, showIf: s => s.showInfo === true, options: [{ value: 'stretch', label: 'Same height' }, { value: 'start', label: 'Top' }, { value: 'center', label: 'Middle' }, { value: 'end', label: 'Bottom' }] },
    { key: 'formHeadingSize', kind: 'number', label: 'Form heading size (px)', half: true, min: 8, max: 200, step: 1, showIf: s => s.showInfo === true, hint: 'Empty = same as the card heading.' },
    { key: 'formEyebrow', kind: 'text', label: 'Small label above the form (optional)', maxLength: 60, placeholder: 'e.g. CONTACT US', showIf: s => s.showInfo === true },
    { key: 'formHeading', kind: 'text', label: 'Heading above the form (optional)', maxLength: 80, placeholder: 'e.g. If you have any question, contact us', showIf: s => s.showInfo === true },
    { key: 'eyebrowColor', kind: 'color', label: 'Small label colour', showIf: s => s.showInfo === true },
  ];
}

/** The form's own look (works with or without the card). */
export function contactFormLookFields(): FieldSchema[] {
  return [
    { key: 'formBg', kind: 'color', label: 'Form background', half: true },
    { key: 'formBorderColor', kind: 'color', label: 'Form border colour', half: true },
    { key: 'formBorderWidth', kind: 'number', label: 'Form border width (px)', half: true, min: 0, max: 40, step: 1 },
    { key: 'formRadius', kind: 'number', label: 'Form corner radius (px)', half: true, min: 0, max: 300, step: 2 },
    { key: 'formPadding', kind: 'number', label: 'Form inner space (px)', half: true, min: 0, max: 300, step: 2 },
    { key: 'fieldBg', kind: 'color', label: 'Input background', half: true },
    { key: 'fieldBorderColor', kind: 'color', label: 'Input border colour', half: true },
    { key: 'fieldRadius', kind: 'number', label: 'Input corner radius (px)', half: true, min: 0, max: 300, step: 1 },
    { key: 'labelColor', kind: 'color', label: 'Label colour', half: true },
    { key: 'labelSize', kind: 'number', label: 'Label size (px)', half: true, min: 8, max: 48, step: 1 },
    { key: 'buttonBg', kind: 'color', label: 'Button colour', half: true },
    { key: 'buttonColor', kind: 'color', label: 'Button text colour', half: true },
    { key: 'buttonRadius', kind: 'number', label: 'Button corner radius (px)', half: true, min: 0, max: 300, step: 1 },
    { key: 'buttonFull', kind: 'checkbox', label: 'Make the button full width', defaultOff: true },
  ];
}

/** One line of the info card. */
export const INFO_ITEM_FIELDS: FieldSchema[] = [
  { key: 'kind', kind: 'select', label: 'Type', options: [
    { value: 'address', label: 'Address' }, { value: 'phone', label: 'Phone' }, { value: 'email', label: 'Email' },
    { value: 'hours', label: 'Opening hours' }, { value: 'website', label: 'Website' }, { value: 'custom', label: 'Other text' },
  ] },
  { key: 'label', kind: 'text', label: 'Small label (optional)', maxLength: 40, placeholder: 'e.g. Head office' },
  { key: 'value', kind: 'textarea', label: 'Text', required: true, rows: 3, maxLength: 300, hint: 'A phone number dials, an email writes, a website (https://…) opens when tapped.' },
];

export const INFO_ITEM_DEFAULTS: Record<string, unknown> = { kind: 'address', label: '', value: 'Your address here' };
