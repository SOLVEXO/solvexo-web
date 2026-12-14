/**
 * Google Fonts the seller can pick for a storefront (Shopify-style font picker).
 * Only names from this catalog are ever turned into a stylesheet URL, so a saved
 * value can never inject anything else. A font loads only when something asks for it.
 */
export type FontGroup = 'Sans' | 'Serif' | 'Display' | 'Handwriting' | 'Mono' | 'Urdu & Arabic';

export interface CatalogFont { name: string; group: FontGroup }

const list = (group: FontGroup, names: string[]): CatalogFont[] => names.map(name => ({ name, group }));

export const FONT_CATALOG: CatalogFont[] = [
  ...list('Sans', ['Inter', 'Poppins', 'Roboto', 'Montserrat', 'DM Sans', 'Nunito', 'Space Grotesk', 'Open Sans', 'Lato', 'Work Sans', 'Manrope', 'Outfit', 'Plus Jakarta Sans', 'Raleway', 'Source Sans 3', 'Rubik', 'Karla', 'Mulish', 'Figtree', 'Sora', 'Lexend', 'Barlow', 'Cabin', 'Urbanist', 'Jost', 'Quicksand', 'Public Sans', 'IBM Plex Sans', 'Josefin Sans', 'Albert Sans', 'Red Hat Display', 'Be Vietnam Pro']),
  ...list('Serif', ['Playfair Display', 'Fraunces', 'Lora', 'Merriweather', 'Cormorant Garamond', 'EB Garamond', 'Libre Baskerville', 'Crimson Pro', 'DM Serif Display', 'Bitter', 'Source Serif 4', 'Spectral', 'Noto Serif', 'PT Serif', 'Instrument Serif', 'Cinzel', 'Bodoni Moda', 'Newsreader']),
  ...list('Display', ['Bebas Neue', 'Oswald', 'Anton', 'Archivo Black', 'Abril Fatface', 'Syne', 'Unbounded', 'Righteous', 'Alfa Slab One', 'League Spartan', 'Big Shoulders Display']),
  ...list('Handwriting', ['Pacifico', 'Dancing Script', 'Caveat', 'Satisfy', 'Great Vibes', 'Sacramento', 'Shadows Into Light']),
  ...list('Mono', ['JetBrains Mono', 'IBM Plex Mono', 'Space Mono', 'Fira Code', 'DM Mono']),
  ...list('Urdu & Arabic', ['Noto Nastaliq Urdu', 'Noto Naskh Arabic', 'Lateef', 'Scheherazade New', 'Amiri', 'Cairo', 'Tajawal', 'Almarai', 'Harmattan', 'Reem Kufi', 'Noto Sans Arabic', 'IBM Plex Sans Arabic', 'Markazi Text', 'El Messiri']),
];


/** More fonts (the seller can also type any other Google Fonts name in a block's Text style). Duplicates of the list above are dropped. */
const EXTRA: Record<FontGroup, string[]> = {
  "Sans": [
    "Barlow",
    "Barlow Condensed",
    "Barlow Semi Condensed",
    "Mulish",
    "Josefin Sans",
    "Quicksand",
    "Cabin",
    "Titillium Web",
    "Heebo",
    "Hind",
    "Assistant",
    "Archivo",
    "Archivo Narrow",
    "Lexend",
    "Lexend Deca",
    "Red Hat Display",
    "Red Hat Text",
    "Be Vietnam Pro",
    "Figtree",
    "Sora",
    "Urbanist",
    "Albert Sans",
    "Epilogue",
    "Public Sans",
    "Overpass",
    "Exo 2",
    "Fira Sans",
    "Fira Sans Condensed",
    "Noto Sans",
    "PT Sans",
    "PT Sans Narrow",
    "Ubuntu",
    "Oxygen",
    "Asap",
    "Catamaran",
    "Mukta",
    "Signika",
    "Dosis",
    "Maven Pro",
    "Questrial",
    "Jost",
    "Chivo",
    "Commissioner",
    "Onest",
    "Instrument Sans",
    "Schibsted Grotesk",
    "Bricolage Grotesque",
    "Hanken Grotesk",
    "Wix Madefor Display",
    "Wix Madefor Text",
    "Geologica",
    "Golos Text",
    "Inter Tight",
    "Roboto Flex",
    "Roboto Condensed",
    "Saira",
    "Saira Condensed",
    "Rajdhani",
    "Teko",
    "Kanit",
    "Prompt",
    "Sarabun",
    "Mitr",
    "Noto Sans JP",
    "Noto Sans KR",
    "Noto Sans SC",
    "Noto Sans Devanagari",
    "Open Sans Condensed",
    "Varela Round",
    "Nunito Sans",
    "Encode Sans",
    "Libre Franklin",
    "IBM Plex Sans",
    "Source Sans Pro",
    "Play",
    "Gothic A1",
    "M PLUS 1p",
    "Readex Pro",
    "Manjari",
    "Yantramanav",
    "Anek Latin",
    "Afacad",
    "Gabarito",
    "Host Grotesk",
    "Funnel Display",
    "Parkinsans",
    "Montserrat Alternates",
    "Raleway Dots"
  ],
  "Serif": [
    "Cormorant",
    "Cormorant Infant",
    "Cormorant Upright",
    "Cinzel",
    "Libre Caslon Text",
    "Libre Caslon Display",
    "Noto Serif",
    "PT Serif",
    "Roboto Serif",
    "Roboto Slab",
    "Newsreader",
    "Gelasio",
    "Vollkorn",
    "Arvo",
    "Zilla Slab",
    "Domine",
    "Cardo",
    "Old Standard TT",
    "Rufina",
    "Prata",
    "Marcellus",
    "Gilda Display",
    "Bodoni Moda",
    "Playfair",
    "Young Serif",
    "Instrument Serif",
    "Literata",
    "Alegreya",
    "Alegreya SC",
    "Frank Ruhl Libre",
    "Tinos",
    "Lusitana",
    "Playfair Display SC",
    "Taviraj",
    "Trirong",
    "Slabo 27px",
    "Crete Round",
    "Noticia Text",
    "Sorts Mill Goudy",
    "Libre Bodoni",
    "Castoro",
    "Bellefair",
    "Italiana",
    "Cormorant SC",
    "Cinzel Decorative",
    "Abhaya Libre",
    "Brygada 1918",
    "Besley",
    "Gloock",
    "Rozha One",
    "Fanwood Text",
    "IM Fell English",
    "Almendra"
  ],
  "Display": [
    "Lobster",
    "Fredoka",
    "Bangers",
    "Permanent Marker",
    "Monoton",
    "Orbitron",
    "Audiowide",
    "Russo One",
    "Black Ops One",
    "Bungee",
    "Bungee Inline",
    "Staatliches",
    "Fjalla One",
    "Passion One",
    "Ultra",
    "Paytone One",
    "Lilita One",
    "Chango",
    "Rubik Mono One",
    "Press Start 2P",
    "Climate Crisis",
    "Bowlby One",
    "Titan One",
    "Shrikhand",
    "Yeseva One",
    "Limelight",
    "Poiret One",
    "Gloria Hallelujah",
    "Special Elite",
    "Creepster",
    "Eater",
    "Faster One",
    "Fascinate",
    "Rye",
    "Sigmar One",
    "Luckiest Guy",
    "Carter One",
    "Concert One",
    "Baloo 2",
    "Bagel Fat One",
    "DynaPuff",
    "Rammetto One",
    "Modak",
    "Oi",
    "Krona One",
    "Michroma",
    "Tilt Warp",
    "Rubik Glitch",
    "Bungee Shade",
    "Nabla",
    "Honk",
    "Playwrite US Trad",
    "Gasoek One",
    "Dela Gothic One",
    "Reggae One",
    "Zen Dots",
    "Syncopate",
    "Julius Sans One",
    "Anton SC",
    "Big Shoulders Text",
    "Alumni Sans",
    "Oswald"
  ],
  "Handwriting": [
    "Kalam",
    "Patrick Hand",
    "Indie Flower",
    "Amatic SC",
    "Courgette",
    "Kaushan Script",
    "Yellowtail",
    "Allura",
    "Parisienne",
    "Tangerine",
    "Lobster Two",
    "Cookie",
    "Marck Script",
    "Rock Salt",
    "Homemade Apple",
    "Reenie Beanie",
    "Nanum Pen Script",
    "Handlee",
    "Covered By Your Grace",
    "Architects Daughter",
    "Just Another Hand",
    "Mr Dafoe",
    "Mrs Saint Delafield",
    "Alex Brush",
    "Pinyon Script",
    "Italianno",
    "Merienda",
    "Playwrite GB S",
    "Caveat Brush",
    "Sriracha",
    "Gochi Hand",
    "Neucha",
    "La Belle Aurore",
    "Zeyada",
    "Over the Rainbow",
    "Seaweed Script",
    "Norican",
    "Bad Script",
    "Marcellus SC"
  ],
  "Mono": [
    "Roboto Mono",
    "Source Code Pro",
    "Inconsolata",
    "Ubuntu Mono",
    "Courier Prime",
    "Overpass Mono",
    "Red Hat Mono",
    "Anonymous Pro",
    "PT Mono",
    "Share Tech Mono",
    "Major Mono Display",
    "Azeret Mono",
    "Martian Mono",
    "Sometype Mono",
    "Geist Mono",
    "Noto Sans Mono",
    "Cousine",
    "Oxygen Mono",
    "Nova Mono",
    "VT323",
    "Cutive Mono",
    "Syne Mono"
  ],
  "Urdu & Arabic": [
    "Noto Kufi Arabic",
    "El Messiri",
    "Changa",
    "Mada",
    "Baloo Bhaijaan 2",
    "Vazirmatn",
    "Aref Ruqaa",
    "Lalezar",
    "Jomhuria",
    "Rakkas",
    "Katibeh",
    "Mirza",
    "Gulzar",
    "Noto Naskh Arabic",
    "Readex Pro",
    "Alexandria",
    "Rubik",
    "Kufam",
    "Lemonada",
    "Marhey",
    "Blaka",
    "Playpen Sans Arabic",
    "Noto Sans Hebrew",
    "Frank Ruhl Libre",
    "Heebo",
    "Secular One",
    "Varela Round",
    "Assistant",
    "Rubik Doodle Shadow"
  ]
};
const SEEN = new Set(FONT_CATALOG.map(f => f.name.toLowerCase()));
for (const group of Object.keys(EXTRA) as FontGroup[]) {
  for (const name of EXTRA[group]) {
    if (SEEN.has(name.toLowerCase())) continue;
    SEEN.add(name.toLowerCase());
    FONT_CATALOG.push({ name, group });
  }
}

const BY_NAME = new Map(FONT_CATALOG.map(f => [f.name.toLowerCase(), f]));

/** Catalog entry for a stored value, or undefined when it is not (or no longer) offered. */
export function findCatalogFont(name: string | null | undefined): CatalogFont | undefined {
  return name ? BY_NAME.get(name.trim().toLowerCase()) : undefined;
}

/** Serif fallback for serif/display/handwriting-looking fonts, sans otherwise. */
export function fontFallback(name: string | null | undefined, preferSerif = false): string {
  const f = findCatalogFont(name);
  if (f?.group === 'Serif' || f?.group === 'Urdu & Arabic') return 'serif';
  if (f?.group === 'Mono') return 'monospace';
  if (f?.group === 'Handwriting') return 'cursive';
  return f ? 'sans-serif' : preferSerif ? 'serif' : 'sans-serif';
}

const ALL_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const SYSTEM_FONTS = new Set(['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Impact', 'Palatino', 'Garamond']);
const loaded = new Set<string>();

function familyParam(name: string): string {
  return `family=${encodeURIComponent(name).replace(/%20/g, '+')}`;
}

function addLink(id: string, href: string): void {
  if (typeof document === 'undefined' || document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

/** Loads one catalog font for real use (all weights headings/body need). No-op for unknown names and for fonts already on the page. */
export function ensureGoogleFont(name: string | null | undefined): void {
  const font = findCatalogFont(name);
  if (!font) return;
  loadAllWeights(font.name);
}

/** Every weight 100-900 (and italics): first as a smooth variable font; if the family is not variable Google refuses that URL, so it falls back to the lenient list that only returns the weights the family really has. */
export function loadAllWeights(name: string): void {
  if (typeof document === 'undefined' || SYSTEM_FONTS.has(name)) return;
  const key = name.toLowerCase();
  if (loaded.has(`w-${key}`)) return;
  loaded.add(`w-${key}`);
  const id = `gfw-${key.replace(/\s+/g, '-')}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${familyParam(name)}:ital,wght@0,100..900;1,100..900&display=swap`;
  link.onerror = () => {
    link.onerror = null;
    const fam = encodeURIComponent(name).replace(/%20/g, '+');
    link.href = `https://fonts.googleapis.com/css?family=${fam}:${ALL_WEIGHTS.join(',')},${ALL_WEIGHTS.map(w => `${w}i`).join(',')}&display=swap`;
  };
  document.head.appendChild(link);
}

/** Loads only the letters of the font's own name, so a long picker list stays light. */
export function ensureFontPreview(name: string): void {
  const font = findCatalogFont(name);
  if (!font) return;
  const key = `preview-${font.name.toLowerCase()}`;
  if (loaded.has(key)) return;
  loaded.add(key);
  addLink(`gfp-${font.name.toLowerCase().replace(/\s+/g, '-')}`, `https://fonts.googleapis.com/css2?${familyParam(font.name)}&text=${encodeURIComponent(font.name)}&display=swap`);
}
