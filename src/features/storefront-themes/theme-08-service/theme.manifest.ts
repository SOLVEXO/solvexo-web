import { registerThemeManifest, type ThemeManifest, type ThemeSettingsFieldDef, type ThemeStylePreset } from '../themeManifest';
import { BUILT_IN_SCHEMES } from '../themeSchemes';
import { brandListFields } from '../brandListFields';
import { baseManifest } from './manifestBase';
import { SVC_ICON_SETS } from './headerIconSets';
import { FEATURE_ICON_OPTIONS } from '../featureIcons';
import { SERVICE_ICON_OPTIONS } from './serviceIcons';
import type { StorefrontColors } from '@/api/services/storeTheme';
import { APP_DOWNLOAD_DEF } from '../storeSections/appDownloadDef';

const SHOW_HIDE = [{ value: 'show', label: 'Show' }, { value: 'hide', label: 'Hide' }];

/** Every Svc setting at its out-of-the-box value (matches `theme.config.ts`). Colour values come from the design frames. */
const DEFAULTS: Partial<StorefrontColors> = {
  ...baseManifest.defaultSettings,
  bgColor: '#FBFAF6', textColor: '#0B1B3A', primaryColor: '#0B7A5A', mutedColor: null, borderColor: null, saleColor: null, starColor: null, successColor: null,
  font: 'Plus Jakarta Sans', headingFont: 'Sora', headingWeight: 'semibold', buttonStyle: 'solid',
  cardTag: 'hide', cardStyle: 'flat', cardHover: 'none', productImageRatio: 'square',
};

const STYLES: ThemeStylePreset[] = [
  { id: 'clean', name: 'Mint Ink (default)', description: 'Deep navy ink, a warm off-white page and a fresh mint-lime highlight. Works for any service.',
    settings: { ...DEFAULTS, themeSettings: { svcShape: 'svc', svcCardStyle: 'outlined', svcDarkColor: '#0B1B3A' } } },
  { id: 'fresh', name: 'Fresh (cleaning, home care)', description: 'Light mint pages, teal accent, round friendly shapes.',
    settings: { ...DEFAULTS, bgColor: '#F6FFFD', textColor: '#0B2B2A', primaryColor: '#0D9488', font: 'Nunito', headingFont: 'Nunito', headingWeight: 'bold', cardStyle: 'flat', themeSettings: { svcShape: 'pill', svcCardStyle: 'shadow', svcDarkColor: '#0B2B2A' } } },
  { id: 'calm', name: 'Calm care (clinic, pharmacy, wellness)', description: 'Soft green-white, a calm serif headline, gentle corners.',
    settings: { ...DEFAULTS, bgColor: '#F8FBF9', textColor: '#1F2D2A', primaryColor: '#2F8F6B', font: 'DM Sans', headingFont: 'Fraunces', headingWeight: 'regular', cardStyle: 'flat', themeSettings: { svcShape: 'rounded', svcCardStyle: 'outlined', svcDarkColor: '#17332B' } } },
  { id: 'warm', name: 'Warm (coach, tutor, creator)', description: 'Cream pages, a deep orange accent, friendly rounded type.',
    settings: { ...DEFAULTS, bgColor: '#FFF8F1', textColor: '#2B1B12', primaryColor: '#C2410C', saleColor: '#B91C1C', font: 'Nunito', headingFont: 'Fraunces', headingWeight: 'semibold', cardStyle: 'flat', themeSettings: { svcShape: 'rounded', svcCardStyle: 'shadow', svcDarkColor: '#2B1B12' } } },
  { id: 'studio', name: 'Studio (agency, tech, consulting)', description: 'Dark navy pages, a violet accent and sharp corners.',
    settings: { ...DEFAULTS, bgColor: '#0B0F1A', textColor: '#F1F5F9', primaryColor: '#8B5CF6', borderColor: '#232A3D', saleColor: '#F87171', font: 'Inter', headingFont: 'Space Grotesk', headingWeight: 'bold', headingTracking: 'tight', cardStyle: 'outlined', themeSettings: { svcShape: 'square', svcCardStyle: 'outlined', svcDarkColor: '#05070D' } } },
  { id: 'clinic', name: 'Aesthetic clinic (skin, beauty, dental)', description: 'Warm cream pages, a bronze accent, an elegant serif headline and soft rounded shapes. The look of the Noor Skin & Aesthetics demo store.',
    settings: { ...DEFAULTS, bgColor: '#FBF7F2', textColor: '#2B2320', primaryColor: '#9C6B4F', accentColor: '#9C6B4F', borderColor: '#E8DDD3', saleColor: '#B4453A', starColor: '#C9A24D', headingColor: '#2B2320',
      font: 'DM Sans', headingFont: 'Cormorant Garamond', headingWeight: 'medium', headingTracking: 'tight', headingScale: 'large', buttonStyle: 'solid', buttonRadius: 'full', inputRadius: 'medium', sectionRadius: 'large',
      cardStyle: 'flat', cardHover: 'lift', themeSettings: { svcShape: 'rounded', svcCardStyle: 'flat', svcDarkColor: '#2B2320', svcHighlight: '#E9D5C3', svcFooterTone: 'dark', svcTopBar: 'hide', svcBookPosition: 'right' } } },
  { id: 'dental', name: 'Dental clinic (dentist, orthodontist)', description: 'Fresh white and pale-blue pages, a teal accent, a clean geometric headline and pill buttons. The look of the Pearl Dental Care demo store.',
    settings: { ...DEFAULTS, bgColor: '#F6FBFC', textColor: '#10233A', primaryColor: '#0E7C86', accentColor: '#0E7C86', borderColor: '#D7E7EB', saleColor: '#C2410C', starColor: '#F2B135', headingColor: '#10233A',
      font: 'Plus Jakarta Sans', headingFont: 'Sora', headingWeight: 'semibold', headingTracking: 'tight', headingScale: 'large', buttonStyle: 'solid', buttonRadius: 'full', inputRadius: 'large', sectionRadius: 'large',
      cardStyle: 'flat', cardHover: 'lift', themeSettings: { svcShape: 'pill', svcCardStyle: 'shadow', svcDarkColor: '#10233A', svcHighlight: '#BDEFF0', svcFooterTone: 'dark', svcTopBar: 'show', svcBookPosition: 'right' } } },
  { id: 'gym', name: 'Gym (fitness club, boxing, crossfit)', description: 'Near-black pages, a hot orange accent, bold condensed uppercase headlines and square corners. The look of the Forge Fitness Club demo store.',
    settings: { ...DEFAULTS, bgColor: '#0F1115', textColor: '#F3F4F6', primaryColor: '#F97316', accentColor: '#F97316', borderColor: '#262A33', saleColor: '#F87171', starColor: '#FBBF24', headingColor: '#FFFFFF',
      font: 'Inter', headingFont: 'Bebas Neue', headingWeight: 'regular', headingCase: 'uppercase', headingTracking: 'wide', headingScale: 'large', buttonStyle: 'solid', buttonRadius: 'small', buttonCase: 'uppercase', inputRadius: 'small', sectionRadius: 'medium',
      cardStyle: 'outlined', cardHover: 'lift', themeSettings: { svcShape: 'square', svcCardStyle: 'outlined', svcDarkColor: '#05070A', svcHighlight: '#F97316', svcFooterTone: 'dark', svcTopBar: 'show', svcBookPosition: 'right' } } },
  { id: 'salon', name: 'Salon (hair, beauty, spa)', description: 'Blush-white pages, a rose accent with a gold star, an elegant serif headline and soft rounded shapes. The look of the Mehr Salon & Spa demo store.',
    settings: { ...DEFAULTS, bgColor: '#FFF9F7', textColor: '#2A1F1D', primaryColor: '#B5566B', accentColor: '#C89B6D', borderColor: '#F0E1DC', saleColor: '#B4453A', starColor: '#C89B6D', headingColor: '#2A1F1D',
      font: 'DM Sans', headingFont: 'Playfair Display', headingWeight: 'medium', headingTracking: 'tight', headingScale: 'large', buttonStyle: 'solid', buttonRadius: 'full', inputRadius: 'medium', sectionRadius: 'large',
      cardStyle: 'flat', cardHover: 'lift', themeSettings: { svcShape: 'rounded', svcCardStyle: 'shadow', svcDarkColor: '#2A1F1D', svcHighlight: '#F6D6DC', svcFooterTone: 'dark', svcTopBar: 'show', svcBookPosition: 'right' } } },
  { id: 'mono', name: 'Mono', description: 'Black and white, square corners, no frames. Quiet and fast.',
    settings: { ...DEFAULTS, bgColor: '#FFFFFF', textColor: '#111111', primaryColor: '#111111', headingWeight: 'medium', cardStyle: 'flat', themeSettings: { svcShape: 'square', svcCardStyle: 'flat', svcDarkColor: '#111111' } } },
];
const SECTION_HEADING = { key: 'heading', kind: 'text', label: 'Heading', maxLength: 120 } as const;

// Settings the shared panel lists but Svc does not read (Maison's mega-menu columns, pill hover styles...) are dropped; Svc's own are added.
const DROPPED = new Set(['buttonRadius', 'inputRadius', 'productCardRadius', 'imageRadius', 'sectionRadius', 'custom.megaFeatured', 'custom.megaColumns', 'custom.megaHeading', 'custom.megaPhoto', 'cardViewLink', 'colorSwatches', 'quickView', 'productImageHover']);
const inherited = baseManifest.themeSettingsFields.filter(f => !DROPPED.has(f.key));
const svcFields: ThemeSettingsFieldDef[] = [
  { key: 'custom.svcFilterLayout', label: 'Filters on product lists', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'sidebar', label: 'Sidebar (default)' }, { value: 'drawer', label: 'Slide-in panel only' }] }, helpText: 'A filter sidebar beside the products, or just a Filter button that opens a panel. Phones always use the panel.' },
  { key: 'custom.svcProductTabs', label: 'Description sections', group: 'Product page', control: { kind: 'select', options: [{ value: 'tabs', label: 'Tabs (default)' }, { value: 'accordion', label: 'Open and close sections' }] }, helpText: 'How the description, specs and extra product tabs are shown when there is more than one.' },
  { key: 'custom.svcCartUpsell', label: 'Suggestions in the mini cart', group: 'Cart', control: { kind: 'select', options: [{ value: 'show', label: 'Show (default)' }, { value: 'hide', label: 'Hide' }] }, helpText: 'Shows up to two of your best-selling products that are not in the cart yet, with an Add button.' },
  { key: 'custom.svcGallery', label: 'Product thumbnails', group: 'Product page', control: { kind: 'select', options: [{ value: 'bottom', label: 'Below the photo (default)' }, { value: 'left', label: 'In a column beside the photo' }] }, helpText: 'Where the small product photos sit on large screens.' },
  { key: 'custom.svcCheckoutSummary', label: 'Order summary position', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'right', label: 'Right of the steps (default)' }, { value: 'left', label: 'Left of the steps' }] }, helpText: 'Where the order summary sits at checkout on large screens. Only the position changes.' },
  { key: 'custom.svcCompare', label: 'Compare products', group: 'Product cards', control: { kind: 'select', options: [{ value: 'hide', label: 'Hide (default)' }, { value: 'show', label: 'Show' }] }, helpText: 'A compare button on product cards. Shoppers can compare up to four products; only fields your products really have are listed.' },
  { key: 'custom.svcHeader', label: 'Header layout', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'standard', label: 'Standard (logo, menu, icons)' }, { value: 'compact', label: 'Compact (slimmer)' }, { value: 'centered', label: 'Centered logo, menu below' }, { value: 'search-first', label: 'Search first (wide search bar)' }] }, helpText: 'How the header is arranged on large screens. Phones always get the menu button and search icon.' },
  { key: 'custom.svcTopHours', label: 'Top bar: opening hours', group: 'Layout & Spacing', control: { kind: 'text', maxLength: 80, placeholder: 'Mon-Fri 9:00 AM - 5:30 PM' }, helpText: 'Shown at the left of the top bar on larger screens. Leave empty to hide it. Nothing is made up.' },
  { key: 'custom.svcTopShowroom', label: 'Top bar: showroom line', group: 'Layout & Spacing', control: { kind: 'text', maxLength: 80, placeholder: 'Visit our showroom at ...' }, helpText: 'Added after the top bar text in the middle. Leave empty to hide it.' },
  { key: 'custom.svcFooterColumns', label: 'Footer columns', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'auto', label: 'As many as fit (default)' }, { value: '2', label: '2 columns' }, { value: '3', label: '3 columns' }, { value: '4', label: '4 columns' }] }, helpText: 'How many columns the footer links are laid out in on large screens. Phones always show 1 or 2.' },
  { key: 'custom.svcFooterTone', label: 'Footer colours', group: 'Colors', control: { kind: 'select', options: [{ value: 'dark', label: 'Dark band (default)' }, { value: 'light', label: 'Light (soft panel colour)' }] }, helpText: 'A dark footer band or a light one. Footer colours you set in Header & Footer win over this.' },
  { key: 'custom.svcShape', label: 'Shape', group: 'Buttons', control: { kind: 'select', options: [{ value: 'svc', label: 'Soft (pill buttons, rounded cards) - default' }, { value: 'pill', label: 'Pill (soft, rounded everywhere)' }, { value: 'rounded', label: 'Rounded' }, { value: 'square', label: 'Square' }, { value: 'brand', label: 'Brand Kit (use my Brand Kit corners)' }] }, helpText: 'The corners of buttons, form fields, product cards, images and badges, all together. Brand Kit uses the corner sizes you set in Online Store > Brand Kit.' },
  { key: 'custom.svcWarning', label: 'Low-stock & notice colour', group: 'Colors', control: { kind: 'color', optional: { fallback: '#B45309' } }, helpText: 'Only N left, pre-order and similar heads-up text. Errors use the Sale & alert colour.' },
  { key: 'custom.svcHighlight', label: 'Highlight colour', group: 'Colors', control: { kind: 'color', optional: { fallback: '#C6F36B' } }, helpText: 'The bright accent behind the header Book button and small badges. Auto uses mint-lime.' },
  { key: 'custom.svcDarkColor', label: 'Dark band colour', group: 'Colors', control: { kind: 'color', optional: { fallback: '#0B1B3A' } }, helpText: 'The top bar, the footer and the dark feature bands. Auto uses near-black.' },
  { key: 'custom.svcTopBar', label: 'Top bar', group: 'Layout & Spacing', control: { kind: 'select', options: SHOW_HIDE }, helpText: 'The slim strip above the header. It shows the text, phone and email you set in the Header settings.' },
  { key: 'custom.svcBookPosition', label: 'Header "Book now" position', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'auto', label: 'Automatic (default)' }, { value: 'menu', label: 'Next to the menu' }, { value: 'right', label: 'On the right, next to the icons' }] }, helpText: 'Where the button sits in the header on large screens. Automatic puts it next to the menu, or on the right when you chose your own header layout. The text and link are in Header > Button.' },
  { key: 'custom.svcBookButton', label: 'Header "Book now" button', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'show', label: 'Show (default)' }, { value: 'hide', label: 'Hide' }] }, helpText: 'A bright button at the end of the header that opens your booking page. A button you set in Header settings replaces it.' },
  { key: 'custom.svcFooterCta', label: 'Footer headline', group: 'Layout & Spacing', control: { kind: 'text', maxLength: 80, placeholder: 'Ready when you are?' }, helpText: 'The big line with the Book now button at the top of the footer. Clear it to hide the row, or hide the Book now button to remove it.' },
  { key: 'custom.svcStickyHeader', label: 'Header stays on top', group: 'Layout & Spacing', control: { kind: 'select', options: [{ value: 'on', label: 'Yes (default)' }, { value: 'off', label: 'No' }] }, helpText: 'Keeps the header visible while shoppers scroll.' },
  { key: 'custom.svcCardStyle', label: 'Card style', group: 'Product cards', control: { kind: 'select', options: [{ value: 'flat', label: 'Flat' }, { value: 'outlined', label: 'Border' }, { value: 'shadow', label: 'Shadow on hover' }] }, helpText: 'How product cards are framed in grids and rows.' },
  { key: 'custom.svcMegaStyle', label: 'Mega menu layout', group: 'Mega menu', control: { kind: 'select', options: [{ value: 'sidebar', label: 'List on the left, links on hover (default)' }, { value: 'columns', label: 'Every group as a column' }] }, helpText: 'Columns shows all sub-links at once, one column per first-level link, with no hovering needed.' },
  { key: 'custom.svcMegaColumns', label: 'Mega menu columns', group: 'Mega menu', control: { kind: 'select', options: [{ value: 'auto', label: 'One per group (default)' }, { value: '3', label: '3 per row' }, { value: '4', label: '4 per row' }, { value: '5', label: '5 per row' }] }, helpText: 'Only for the column layout: how many groups sit in one row. More groups wrap onto the next row.' },
  { key: 'custom.svcMegaFeatured', label: 'Featured photo', group: 'Mega menu', control: { kind: 'select', options: SHOW_HIDE }, helpText: "Shows the menu item's own photo beside its mega menu." },
];

export const svcThemeManifest: ThemeManifest = {
  id: 'theme-08-service',
  name: 'Service',
  supportsAnnouncementBar: true,
  headerOptionChoices: { iconSets: SVC_ICON_SETS },
  supportedHeaderOptions: ['logoPosition', 'iconsPosition', 'ctaPosition', 'menuPosition', 'menuAlignment', 'searchBar', 'sticky', 'transparent', 'button', 'topBar', 'colours', 'menuStyle', 'menuOverflow', 'icons', 'dropdown'],
  supportedFooterOptions: ['spacing', 'newsletterTop', 'mobileAccordion', 'colours', 'headings', 'socialStyle', 'socialColour', 'socialSize', 'policyLinks', 'currency', 'logo', 'defaultColumns', 'wordmark', 'bottomLayout', 'poweredBy'],
  defaultSettings: DEFAULTS,
  builtInColorSchemes: BUILT_IN_SCHEMES['theme-08-service'],
  styles: STYLES,

  // Sections only Svc has: stored as theme_section, rendered by sections/svcSections.tsx. Nothing here is real data: the seller types or uploads every value.
  customSections: [
    APP_DOWNLOAD_DEF,
    {
      key: 'svc.services', label: 'Services', color: '#2563EB',
      description: 'Cards that explain what you do: an icon or photo, a title, a short text, a price line and a link. For the live bookable list use "Book an appointment".',
      fields: [
        SECTION_HEADING,
        { key: 'intro', kind: 'textarea', label: 'Intro text', rows: 2, maxLength: 300 },
        { key: 'columns', kind: 'select', numeric: true, label: 'Columns on desktop', options: [{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      ],
      defaults: { heading: 'Our services', columns: 3 },
      block: { key: 'service', label: 'Service', fields: [
        { key: 'icon', kind: 'select', label: 'Icon', options: SERVICE_ICON_OPTIONS, hint: 'Shown when there is no photo.' },
        { key: 'imageUrl', kind: 'image', label: 'Photo (optional)' },
        { key: 'title', kind: 'text', label: 'Title', required: true, maxLength: 70 },
        { key: 'text', kind: 'textarea', label: 'Short text', rows: 3, maxLength: 240 },
        { key: 'price', kind: 'text', label: 'Price line', maxLength: 40, half: true, hint: 'For example From $49' },
        { key: 'duration', kind: 'text', label: 'Duration', maxLength: 40, half: true, hint: 'For example 2 hours' },
        { key: 'buttonLabel', kind: 'text', label: 'Link text', maxLength: 30 },
        { key: 'link', kind: 'link', label: 'Link' },
      ] },
      initialBlocks: 3,
      presets: [
        { id: 'cleaning', name: 'Cleaning services', description: 'Home, office and deep cleaning.', blocks: [
          { icon: 'sparkles', title: 'Home cleaning', text: 'Regular cleaning for every room, with the products you prefer.', price: 'From $49', duration: '2-3 hours', buttonLabel: 'Book now' },
          { icon: 'home', title: 'Deep cleaning', text: 'A top-to-bottom clean for moving in or out, or a fresh start.', price: 'From $129', duration: '5-6 hours', buttonLabel: 'Book now' },
          { icon: 'briefcase', title: 'Office cleaning', text: 'Keep your workplace tidy before the team arrives.', price: 'Get a quote', buttonLabel: 'Request a quote' },
        ] },
        { id: 'coaching', name: 'Coaching programs', description: 'A call, a program and a group.', blocks: [
          { icon: 'phone', title: 'Discovery call', text: 'A free chat to talk about your goals and see if we fit.', price: 'Free', duration: '20 min', buttonLabel: 'Book a call' },
          { icon: 'users', title: '1:1 coaching', text: 'Personal sessions built around your plan.', price: 'From $120', duration: '60 min', buttonLabel: 'Book a session' },
          { icon: 'target', title: '12-week program', text: 'A guided program with weekly check-ins.', price: '$990', duration: '12 weeks', buttonLabel: 'Learn more' },
        ] },
        { id: 'agency', name: 'Agency services', description: 'Web, brand and marketing.', blocks: [
          { icon: 'globe', title: 'Websites', text: 'Fast, clear websites that turn visitors into customers.', price: 'From $1,500', buttonLabel: 'See our work' },
          { icon: 'palette', title: 'Branding', text: 'A logo, colours and a voice people remember.', price: 'From $900', buttonLabel: 'See our work' },
          { icon: 'megaphone', title: 'Marketing', text: 'Search, social and email that bring steady leads.', price: 'From $600/mo', buttonLabel: 'Talk to us' },
        ] },
      ],
    },
    {
      key: 'svc.process', label: 'How it works', color: '#0D9488',
      description: 'Numbered steps that show how you work with a customer, from the first message to the finished job.',
      fields: [
        SECTION_HEADING,
        { key: 'intro', kind: 'textarea', label: 'Intro text', rows: 2, maxLength: 300 },
        { key: 'layout', kind: 'select', label: 'Layout', options: [{ value: 'horizontal', label: 'Side by side' }, { value: 'vertical', label: 'One under another' }] },
      ],
      defaults: { heading: 'How it works', layout: 'horizontal' },
      block: { key: 'step', label: 'Step', fields: [
        { key: 'title', kind: 'text', label: 'Title', required: true, maxLength: 60 },
        { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 220 },
      ] },
      initialBlocks: 3,
      presets: [
        { id: 'three', name: 'Three steps', description: 'Book, we do it, you enjoy.', blocks: [
          { title: 'Choose a service', text: 'Pick what you need and a time that suits you.' },
          { title: 'We do the work', text: 'Our team arrives on time and takes care of everything.' },
          { title: 'You relax', text: 'Check the result. If it is not right, we fix it.' },
        ] },
        { id: 'four', name: 'Four steps', description: 'Talk, plan, deliver, support.', blocks: [
          { title: 'Tell us your goal', text: 'A short call or form is all we need to begin.' },
          { title: 'We make a plan', text: 'A clear scope, timeline and price, before any work starts.' },
          { title: 'We deliver', text: 'Regular updates, so you always know where things stand.' },
          { title: 'We stay with you', text: 'Support after launch, as long as you need it.' },
        ] },
      ],
    },
    {
      key: 'svc.pricing', label: 'Pricing plans', color: '#7C3AED',
      description: 'Packages side by side with a price, what is included and a button. One plan can be highlighted.',
      fields: [
        SECTION_HEADING,
        { key: 'intro', kind: 'textarea', label: 'Intro text', rows: 2, maxLength: 300 },
        { key: 'note', kind: 'text', label: 'Note under the plans', maxLength: 200, hint: 'For example: Prices exclude tax.' },
      ],
      defaults: { heading: 'Simple pricing' },
      block: { key: 'plan', label: 'Plan', fields: [
        { key: 'name', kind: 'text', label: 'Plan name', required: true, maxLength: 40 },
        { key: 'text', kind: 'text', label: 'Short line', maxLength: 100 },
        { key: 'price', kind: 'text', label: 'Price', maxLength: 20, half: true, hint: 'For example $99' },
        { key: 'period', kind: 'text', label: 'Per', maxLength: 20, half: true, hint: 'For example per visit' },
        { key: 'features', kind: 'textarea', label: 'What is included', rows: 6, maxLength: 800, hint: 'One item per line.' },
        { key: 'buttonLabel', kind: 'text', label: 'Button text', maxLength: 30 },
        { key: 'link', kind: 'link', label: 'Button link' },
        { key: 'highlighted', kind: 'checkbox', label: 'Highlight this plan', defaultOff: true },
        { key: 'badge', kind: 'text', label: 'Badge on the highlighted plan', maxLength: 24, showIf: s => s.highlighted === true, hint: 'For example Most popular' },
      ] },
      initialBlocks: 3,
      presets: [
        { id: 'three', name: 'Three plans', description: 'Basic, standard and premium.', blocks: [
          { name: 'Basic', text: 'For a quick fix', price: '$49', period: 'per visit', features: 'One service\nStandard supplies\nSatisfaction guarantee', buttonLabel: 'Choose Basic' },
          { name: 'Standard', text: 'Our most booked option', price: '$99', period: 'per visit', features: 'Everything in Basic\nExtra time\nPriority scheduling', buttonLabel: 'Choose Standard', highlighted: true, badge: 'Most popular' },
          { name: 'Premium', text: 'The full treatment', price: '$179', period: 'per visit', features: 'Everything in Standard\nDedicated specialist\nFollow-up visit', buttonLabel: 'Choose Premium' },
        ] },
        { id: 'two', name: 'Two plans', description: 'A simple choice.', blocks: [
          { name: 'Single session', price: '$80', period: 'once', features: 'One 60 minute session\nNotes after the session', buttonLabel: 'Book now' },
          { name: 'Monthly', price: '$280', period: 'per month', features: 'Four sessions\nChat support between sessions\nSave 12%', buttonLabel: 'Start monthly', highlighted: true, badge: 'Best value' },
        ] },
      ],
    },
    {
      key: 'svc.portfolio', label: 'Portfolio / case studies', color: '#DB2777',
      description: 'Photo cards of your work. Give projects a category and visitors can filter by it.',
      fields: [
        SECTION_HEADING,
        { key: 'intro', kind: 'textarea', label: 'Intro text', rows: 2, maxLength: 300 },
        { key: 'columns', kind: 'select', numeric: true, label: 'Columns on desktop', options: [{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      ],
      defaults: { heading: 'Recent work', columns: 3 },
      block: { key: 'project', label: 'Project', fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo', required: true },
        { key: 'title', kind: 'text', label: 'Title', required: true, maxLength: 80 },
        { key: 'category', kind: 'text', label: 'Category', maxLength: 30, hint: 'Projects with the same category are grouped under one filter button.' },
        { key: 'text', kind: 'textarea', label: 'Short description', rows: 3, maxLength: 220 },
        { key: 'link', kind: 'link', label: 'Link (optional)' },
      ] },
      initialBlocks: 3,
      presets: [{ id: 'six', name: 'Six projects', description: 'A grid of six with two categories.', blocks: [
        { title: 'Project one', category: 'Web' }, { title: 'Project two', category: 'Brand' }, { title: 'Project three', category: 'Web' },
        { title: 'Project four', category: 'Brand' }, { title: 'Project five', category: 'Web' }, { title: 'Project six', category: 'Brand' },
      ] }],
    },
    {
      key: 'svc.before_after', label: 'Before / after', color: '#0891B2',
      description: 'Drag a handle across two photos to show the difference your work makes.',
      fields: [SECTION_HEADING, { key: 'intro', kind: 'textarea', label: 'Intro text', rows: 2, maxLength: 300 }],
      defaults: { heading: 'See the difference' },
      block: { key: 'pair', label: 'Photo pair', fields: [
        { key: 'beforeUrl', kind: 'image', label: 'Before photo', required: true },
        { key: 'afterUrl', kind: 'image', label: 'After photo', required: true },
        { key: 'beforeLabel', kind: 'text', label: 'Before label', maxLength: 20, half: true },
        { key: 'afterLabel', kind: 'text', label: 'After label', maxLength: 20, half: true },
        { key: 'caption', kind: 'text', label: 'Caption', maxLength: 140 },
      ] },
      initialBlocks: 1,
    },
    {
      key: 'svc.areas', label: 'Areas served', color: '#B45309',
      description: 'The cities, neighbourhoods or regions you work in, shown as tags.',
      fields: [
        SECTION_HEADING,
        { key: 'intro', kind: 'textarea', label: 'Intro text', rows: 2, maxLength: 300 },
        { key: 'areas', kind: 'textarea', label: 'Areas', rows: 8, maxLength: 1500, hint: 'One area per line.' },
        { key: 'note', kind: 'text', label: 'Note', maxLength: 200, hint: 'For example: Not on the list? Message us.' },
      ],
      defaults: { heading: 'Where we work' },
    },
    {
      key: 'svc.cta_band', label: 'Call to action band', color: '#E11D48',
      description: 'One bold message with one or two buttons, for the bottom of a page.',
      fields: [
        { key: 'heading', kind: 'text', label: 'Heading', required: true, maxLength: 120 },
        { key: 'text', kind: 'textarea', label: 'Text', rows: 2, maxLength: 240 },
        { key: 'tone', kind: 'select', label: 'Colour', options: [{ value: 'accent', label: 'Brand colour' }, { value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }] },
        { key: 'buttonLabel', kind: 'text', label: 'Main button text', maxLength: 30, half: true },
        { key: 'buttonLink', kind: 'link', label: 'Main button link', half: true },
        { key: 'secondLabel', kind: 'text', label: 'Second button text', maxLength: 30, half: true },
        { key: 'secondLink', kind: 'link', label: 'Second button link', half: true },
      ],
      defaults: { heading: 'Ready to get started?', text: 'Book a time that suits you, or send us a message.', tone: 'accent', buttonLabel: 'Book now' },
    },
    {
      key: 'svc.hero', label: 'Hero', color: '#0B7A5A',
      description: 'The first thing visitors see: a big headline, buttons, a photo, and an optional quick-booking card that uses your real services.',
      fields: [
        { key: 'heading', kind: 'text', label: 'Section name (screen readers)', maxLength: 80 },
        { key: 'proof', kind: 'text', label: 'Proof line under the buttons', maxLength: 90, hint: 'For example: Rated 4.9 by 2,000+ customers. Shown only if you type it.' },
        { key: 'badge', kind: 'text', label: 'Badge on the photo', maxLength: 40, hint: 'For example: Same-day booking' },
        { key: 'showBooking', kind: 'checkbox', label: 'Show quick-booking card', defaultOff: true, hint: 'Lists your bookable services (Appointments) so a visitor can start booking from here.' },
        { key: 'bookingTitle', kind: 'text', label: 'Quick-booking title', maxLength: 40, showIf: s => s.showBooking === true },
        { key: 'autoplay', kind: 'checkbox', label: 'Change slides automatically', defaultOff: true, hint: 'Stops when the visitor prefers reduced motion.' },
      ],
      block: { key: 'slide', label: 'Slide', fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'imageAlt', kind: 'text', label: 'Photo description', maxLength: 120 },
        { key: 'eyebrow', kind: 'text', label: 'Small label', maxLength: 40 },
        { key: 'heading', kind: 'text', label: 'Headline', required: true, maxLength: 90 },
        { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 240 },
        { key: 'buttonLabel', kind: 'text', label: 'Main button text', maxLength: 30, half: true },
        { key: 'link', kind: 'link', label: 'Main button link', half: true },
        { key: 'secondLabel', kind: 'text', label: 'Second button text', maxLength: 30, half: true },
        { key: 'secondLink', kind: 'link', label: 'Second button link', half: true },
      ] },
      initialBlocks: 1,
      presets: [
        { id: 'booking', name: 'Headline with quick booking', description: 'One message and the quick-booking card.', settings: { showBooking: true, badge: 'Book online in a minute' }, blocks: [{ eyebrow: 'Trusted local service', heading: 'Book the service you need, in a minute', text: 'Pick a service, choose a time that suits you and we take care of the rest.', buttonLabel: 'See services', secondLabel: 'Contact us' }] },
        { id: 'single', name: 'Single message', description: 'One headline with two buttons.', blocks: [{ eyebrow: 'Welcome', heading: 'Your headline goes here', text: 'A short line about what you do and who it is for.', buttonLabel: 'Get started', secondLabel: 'Learn more' }] },
        { id: 'slides', name: 'Three slides', description: 'Three messages that change on their own.', settings: { autoplay: true }, blocks: [{ eyebrow: 'First', heading: 'First slide', buttonLabel: 'Book now' }, { eyebrow: 'Second', heading: 'Second slide', buttonLabel: 'Learn more' }, { eyebrow: 'Third', heading: 'Third slide', buttonLabel: 'Contact us' }] },
      ],
    },
    {
      key: 'svc.bento_grid', label: 'Bento banner grid', color: '#7C3AED',
      description: 'Photo tiles of different sizes (wide, tall, large) in one tidy grid.',
      fields: [SECTION_HEADING],
      block: { key: 'tile', label: 'Tile', fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'title', kind: 'text', label: 'Title', maxLength: 60 },
        { key: 'text', kind: 'text', label: 'Short line', maxLength: 120 },
        { key: 'size', kind: 'select', label: 'Size', options: [{ value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }, { value: 'tall', label: 'Tall' }, { value: 'large', label: 'Large' }] },
        { key: 'link', kind: 'link', label: 'Link' },
      ] },
      initialBlocks: 4,
      presets: [
        { id: 'four', name: 'Four tiles', description: 'One large tile and three normal ones.', blocks: [{ title: 'Featured', size: 'large' }, { title: 'Tile two' }, { title: 'Tile three' }, { title: 'Tile four', size: 'wide' }] },
        { id: 'six', name: 'Six tiles', description: 'A busier grid for many categories.', blocks: [{ title: 'Laptops', size: 'wide' }, { title: 'Desktops', size: 'tall' }, { title: 'Monitors' }, { title: 'Accessories' }, { title: 'Networking' }, { title: 'Components', size: 'wide' }] },
      ],
    },
    {
      key: 'svc.image_grid', label: 'Image grid', color: '#DB2777',
      description: 'An Instagram-style grid of photos you choose, with optional captions and links. It is not a live feed.',
      fields: [SECTION_HEADING, { key: 'columns', kind: 'number', label: 'Columns on desktop', min: 1, max: 8 }],
      defaults: { heading: 'Follow us for news and offers', columns: 6 },
      block: { key: 'photo', label: 'Photo', fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo', required: true },
        { key: 'caption', kind: 'text', label: 'Caption', maxLength: 140 },
        { key: 'link', kind: 'link', label: 'Link (optional)' },
      ] },
      initialBlocks: 6,
      presets: [
        { id: 'six', name: 'Six photos', description: 'One row of six.', settings: { columns: 6 }, blocks: Array.from({ length: 6 }, () => ({})) },
        { id: 'twelve', name: 'Twelve photos', description: 'Two rows of six.', settings: { columns: 6 }, blocks: Array.from({ length: 12 }, () => ({})) },
      ],
    },
    {
      key: 'svc.showroom', label: 'Contact and hours card', color: '#B45309',
      description: 'Address, opening hours, phone and email on one card. Every line is typed by you; empty lines are not shown.',
      fields: [
        { key: 'heading', kind: 'text', label: 'Heading', maxLength: 80 },
        { key: 'address', kind: 'textarea', label: 'Address', rows: 3, maxLength: 240 },
        { key: 'hours', kind: 'textarea', label: 'Opening hours', rows: 4, maxLength: 300, hint: 'One line per day or range.' },
        { key: 'phone', kind: 'text', label: 'Phone', maxLength: 40 },
        { key: 'email', kind: 'text', label: 'Email', maxLength: 120 },
        { key: 'mapLink', kind: 'url', label: 'Map link (https)' },
        { key: 'directionsLabel', kind: 'text', label: 'Map link text', maxLength: 40, placeholder: 'Get directions' },
        { key: 'note', kind: 'text', label: 'Short note', maxLength: 160 },
      ],
      defaults: { heading: 'Visit our showroom' },
      presets: [{ id: 'card', name: 'Showroom card', description: 'Heading with address, hours and contact.', settings: { heading: 'Visit our showroom' } }],
    },
    {
      key: 'svc.featured_tabs', label: 'Products with tabs', color: '#0F766E',
      description: 'A product row with one tab per collection you choose (a tab with no collection shows the newest products).',
      fields: [SECTION_HEADING, { key: 'limit', kind: 'number', label: 'Products per tab', min: 2, max: 10 }],
      defaults: { heading: 'Our products', limit: 5 },
      block: { key: 'tab', label: 'Tab', fields: [
        { key: 'label', kind: 'text', label: 'Tab name', required: true, maxLength: 30 },
        { key: 'collectionId', kind: 'collectionPicker', label: 'Collection' },
      ] },
      initialBlocks: 3,
      presets: [
        { id: 'three', name: 'Three tabs', description: 'New, best sellers and on sale.', blocks: [{ label: 'New' }, { label: 'Best sellers' }, { label: 'On sale' }] },
        { id: 'five', name: 'Five tabs', description: 'One tab per product family.', settings: { limit: 5 }, blocks: [{ label: 'Laptops' }, { label: 'Desktops' }, { label: 'Monitors' }, { label: 'Parts' }, { label: 'Accessories' }] },
      ],
    },
    {
      key: 'svc.category_tiles', label: 'Category tiles', color: '#2563EB',
      description: 'A row of photo tiles, each linking to a category, collection or page.',
      fields: [SECTION_HEADING],
      defaults: { heading: 'Shop by category' },
      block: { key: 'tile', label: 'Tile', fields: [
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'title', kind: 'text', label: 'Name', required: true, maxLength: 60 },
        { key: 'link', kind: 'link', label: 'Link' },
      ] },
      initialBlocks: 6,
      presets: [{ id: 'six', name: 'Six categories', description: 'A row of six category tiles.', blocks: [{ title: 'Laptops' }, { title: 'Desktops' }, { title: 'Monitors' }, { title: 'Accessories' }, { title: 'Networking' }, { title: 'Components' }] }],
    },
    {
      key: 'svc.deal_banner', label: 'Offer banner', color: '#DC2626',
      description: 'A dark promo band with a headline, text, button and an optional end date for a countdown.',
      fields: [
        SECTION_HEADING,
        { key: 'text', kind: 'textarea', label: 'Text', rows: 3, maxLength: 400 },
        { key: 'imageUrl', kind: 'image', label: 'Photo' },
        { key: 'endsAt', kind: 'text', label: 'Deal ends on', maxLength: 30, hint: 'Optional. Type a date like 2026-12-31. A countdown shows until then and disappears afterwards.' },
        { key: 'daysLabel', kind: 'text', label: 'Word under the days', maxLength: 16, placeholder: 'days' },
        { key: 'hoursLabel', kind: 'text', label: 'Word under the hours', maxLength: 16, placeholder: 'hours' },
        { key: 'buttonLabel', kind: 'text', label: 'Button text', maxLength: 40 },
        { key: 'buttonLink', kind: 'link', label: 'Button link' },
      ],
      defaults: { heading: 'This week only' },
      presets: [{ id: 'weekly', name: 'Weekly deal', description: 'A dark band with a headline and button.', settings: { heading: 'This week only', text: 'A short line about your best offer.', buttonLabel: 'Shop now' } }],
    },
    {
      key: 'svc.brand_strip', label: 'Trusted-by logos', color: '#334155',
      description: 'A row of brand logos you upload.',
      fields: [SECTION_HEADING, ...brandListFields({ withLogoHeight: true })],
      block: { key: 'brand', label: 'Brand', fields: [
        { key: 'imageUrl', kind: 'image', label: 'Logo', required: true },
        { key: 'title', kind: 'text', label: 'Brand name', maxLength: 60 },
        { key: 'link', kind: 'link', label: 'Link (optional)' },
      ] },
      initialBlocks: 5,
      presets: [{ id: 'six', name: 'Six brands', description: 'A row of six logos.', blocks: Array.from({ length: 6 }, (_, i) => ({ title: 'Brand ' + (i + 1) })) }],
    },
    {
      key: 'svc.feature_strip', label: 'Feature strip', color: '#0F766E',
      description: 'Three or more short promises (support, warranty, savings) on a soft blue band.',
      fields: [],
      block: { key: 'item', label: 'Feature', fields: [
        { key: 'icon', kind: 'select', label: 'Icon', options: FEATURE_ICON_OPTIONS },
        { key: 'imageUrl', kind: 'image', label: 'Own photo instead of the icon (optional)' },
        { key: 'title', kind: 'text', label: 'Title', required: true, maxLength: 50 },
        { key: 'text', kind: 'text', label: 'Short line', maxLength: 140 },
      ] },
      initialBlocks: 3,
      presets: [
        { id: 'three', name: 'Three promises', description: 'Support, account and savings.', blocks: [{ icon: 'headphones', title: 'Product support' }, { icon: 'lock', title: 'Personal account' }, { icon: 'percent', title: 'Amazing savings' }] },
      ],
    },
    {
      key: 'svc.spec_highlights', label: 'Big numbers', color: '#7C3AED',
      description: 'Big numbers on a dark band, such as battery hours or storage. You type every value.',
      fields: [SECTION_HEADING, { key: 'intro', kind: 'textarea', label: 'Intro', rows: 2, maxLength: 300 }],
      defaults: { heading: 'Built for performance' },
      block: { key: 'spec', label: 'Highlight', fields: [
        { key: 'value', kind: 'text', label: 'Big value', required: true, maxLength: 20, hint: 'For example 16GB, 1TB or 12h' },
        { key: 'title', kind: 'text', label: 'Label', maxLength: 50 },
        { key: 'text', kind: 'text', label: 'Detail', maxLength: 120 },
      ] },
      initialBlocks: 4,
      presets: [{ id: 'four', name: 'Four highlights', description: 'Four big numbers.', blocks: [{ value: '16GB', title: 'Memory' }, { value: '1TB', title: 'Storage' }, { value: '3 yrs', title: 'Warranty' }, { value: '24/7', title: 'Support' }] }],
    },
    {
      key: 'svc.comparison_table', label: 'Comparison table', color: '#0891B2',
      description: 'A table that compares models. One row per line, columns split with |.',
      fields: [
        SECTION_HEADING,
        { key: 'rows', kind: 'textarea', label: 'Table', rows: 8, maxLength: 3000, hint: 'First line is the header, e.g. Feature | Model A | Model B. Then one row per line.' },
        { key: 'note', kind: 'text', label: 'Note under the table', maxLength: 200 },
      ],
      defaults: { heading: 'Compare models', rows: ['Feature | Model A | Model B', 'Processor | | ', 'Memory | | ', 'Storage | | '].join(String.fromCharCode(10)) },
      presets: [{ id: 'two', name: 'Two models', description: 'A feature table for two models.', settings: { heading: 'Compare models', rows: ['Feature | Model A | Model B', 'Processor | | ', 'Memory | | ', 'Storage | | ', 'Warranty | | '].join(String.fromCharCode(10)) } }],
    },
  ],

  templates: baseManifest.templates,
  themeSettingsFields: [...inherited, ...svcFields],
  // Svc's corners come from its Shape; with Shape = Brand Kit (set when the kit saves a radius) these five kit values drive them.
  brandKitExtraKeys: ['buttonRadius', 'imageRadius', 'sectionRadius', 'inputRadius', 'productCardRadius'],
};

registerThemeManifest(svcThemeManifest);
