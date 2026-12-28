export type Value = string | number | boolean | Item[];
export type Item = {[key: string]: string};
export type Props = {[key: string]: Value};

export interface Section {
  id: string;
  type: string;
  variant: string;
  hidden?: boolean;
  bg?: string;
  fg?: string;
  /** Entrance animation; empty follows the block's own style. */
  anim?: string;
  props: Props;
}

export interface Variation {
  id: number;
  label: string;
  price: number;
  soldOut?: boolean;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  word: string;
  tagline: string;
  description: string;
  category: string;
  price: number;
  compareAt: number;
  image: string;
  badge: string;
  options: string[];
  rating: number;
  reviews: number;
  soldOut: boolean;
  /** Colour dots shown on some cards. */
  swatches?: string[];
  /** The product's own WooCommerce page. */
  url?: string;
  /** Set once the product is linked to a real WooCommerce product. */
  wooId?: number;
  variations?: Variation[];
}

export interface Look {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  onAccent: string;
  display: string;
  body: string;
  /** Font for the shop's name. Follows the headings when empty. */
  mark?: string;
  /** Heading weight, 300 to 800. Each font brings its own when empty. */
  weight?: number;
  radius: number;
  button: 'pill' | 'soft' | 'square';
  caps: boolean;
}

export interface Motion {
  /** off: nothing moves. calm: gentle entrances. full: entrances, parallax and scroll scenes. */
  level: 'off' | 'calm' | 'full';
  hover: '' | 'none' | 'zoom' | 'lift' | 'tilt' | 'morph' | 'shine';
  intro: 'none' | 'wipe' | 'curtain';
  cursor: boolean;
}
export const MOTION: Motion = {level: 'full', hover: '', intro: 'none', cursor: false};

/** What search engines and shared links show. */
export interface Seo {
  title: string;
  description: string;
  image: string;
  /** Google Search Console verification code. */
  verify: string;
  /** Google Analytics measurement ID, G-XXXXXXX. */
  analytics: string;
}
export const SEO: Seo = {title: '', description: '', image: '', verify: '', analytics: ''};

export interface Design {
  v: 1;
  name: string;
  template: string;
  currency: string;
  look: Look;
  sections: Section[];
  products: Product[];
  motion?: Partial<Motion>;
  seo?: Partial<Seo>;
}

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Every font is an open Google Font, shipped with the store so pages never call Google. */
export const FONTS: Record<string, {label: string; stack: string; weight: number}> = {
  roboto: {label: 'Roboto', stack: "'Roboto Variable', Arial, sans-serif", weight: 700},
  opensans: {label: 'Open Sans', stack: "'Open Sans Variable', Arial, sans-serif", weight: 700},
  montserrat: {label: 'Montserrat', stack: "'Montserrat Variable', Arial, sans-serif", weight: 700},
  poppins: {label: 'Poppins', stack: "'Poppins', Arial, sans-serif", weight: 600},
  lato: {label: 'Lato', stack: "'Lato', Arial, sans-serif", weight: 700},
  inter: {label: 'Inter', stack: "'Inter Variable', -apple-system, sans-serif", weight: 650},
  raleway: {label: 'Raleway', stack: "'Raleway Variable', Arial, sans-serif", weight: 700},
  nunito: {label: 'Nunito (rounded)', stack: "'Nunito Variable', Arial, sans-serif", weight: 800},
  worksans: {label: 'Work Sans', stack: "'Work Sans Variable', Arial, sans-serif", weight: 650},
  dmsans: {label: 'DM Sans', stack: "'DM Sans Variable', Arial, sans-serif", weight: 650},
  manrope: {label: 'Manrope', stack: "'Manrope Variable', Arial, sans-serif", weight: 700},
  jakarta: {label: 'Plus Jakarta Sans', stack: "'Plus Jakarta Sans Variable', Arial, sans-serif", weight: 700},
  rubik: {label: 'Rubik', stack: "'Rubik Variable', Arial, sans-serif", weight: 700},
  spacegrotesk: {label: 'Space Grotesk', stack: "'Space Grotesk Variable', Arial, sans-serif", weight: 600},
  outfit: {label: 'Outfit (geometric)', stack: "'Outfit Variable', 'Century Gothic', sans-serif", weight: 400},
  jost: {label: 'Jost (geometric)', stack: "'Jost Variable', 'Century Gothic', sans-serif", weight: 500},
  instrument: {label: 'Instrument Sans', stack: "'Instrument Sans Variable', Helvetica, Arial, sans-serif", weight: 500},
  archivo: {label: 'Archivo (grotesque)', stack: "'Archivo Variable', Arial, sans-serif", weight: 700},
  archivoblack: {label: 'Archivo Black (heavy)', stack: "'Archivo Black', Impact, sans-serif", weight: 400},
  syne: {label: 'Syne (wide)', stack: "'Syne Variable', Arial, sans-serif", weight: 700},
  prompt: {label: 'Prompt (geometric)', stack: "'Prompt', 'Century Gothic', sans-serif", weight: 500},
  kanit: {label: 'Kanit (square)', stack: "'Kanit', Arial, sans-serif", weight: 500},
  sourcesans: {label: 'Source Sans', stack: "'Source Sans 3 Variable', Arial, sans-serif", weight: 600},
  robotoslab: {label: 'Roboto Slab', stack: "'Roboto Slab Variable', Rockwell, serif", weight: 400},
  zilla: {label: 'Zilla Slab', stack: "'Zilla Slab', Rockwell, serif", weight: 500},
  bellefair: {label: 'Bellefair (light serif)', stack: "'Bellefair', Georgia, serif", weight: 400},
  kaushan: {label: 'Kaushan Script (brush)', stack: "'Kaushan Script', cursive", weight: 400},
  oswald: {label: 'Oswald (condensed)', stack: "'Oswald Variable', Impact, sans-serif", weight: 600},
  bebas: {label: 'Bebas Neue (condensed)', stack: "'Bebas Neue', Impact, sans-serif", weight: 400},
  anton: {label: 'Anton (condensed)', stack: "'Anton', Impact, sans-serif", weight: 400},
  oxanium: {label: 'Oxanium (techno)', stack: "'Oxanium Variable', 'Instrument Sans Variable', sans-serif", weight: 800},
  fredoka: {label: 'Fredoka (playful)', stack: "'Fredoka Variable', 'Nunito Variable', sans-serif", weight: 600},
  playfair: {label: 'Playfair Display (serif)', stack: "'Playfair Display Variable', Georgia, serif", weight: 600},
  dmserif: {label: 'DM Serif Display (serif)', stack: "'DM Serif Display', Georgia, serif", weight: 400},
  cormorant: {label: 'Cormorant Garamond (serif)', stack: "'Cormorant Garamond Variable', Georgia, serif", weight: 500},
  lora: {label: 'Lora (serif)', stack: "'Lora Variable', Georgia, serif", weight: 600},
  merriweather: {label: 'Merriweather (serif)', stack: "'Merriweather Variable', Georgia, serif", weight: 700},
  fraunces: {label: 'Fraunces (soft serif)', stack: "'Fraunces Variable', Georgia, serif", weight: 500},
  newsreader: {label: 'Newsreader (serif)', stack: "'Newsreader Variable', Georgia, serif", weight: 400},
};

export function newProduct(partial: Partial<Product> = {}): Product {
  return {
    id: uid(), name: 'New product', brand: '', word: '', tagline: '', description: '', category: 'New',
    price: 40, compareAt: 0, image: '', badge: '', options: [], rating: 0, reviews: 0, soldOut: false,
    ...partial,
  };
}

export const categoriesOf = (d: Design) => [...new Set(d.products.map(p => p.category).filter(Boolean))];

export function money(amount: number, currency: string) {
  try {
    const locale = currency === 'AUD' ? 'en-AU' : undefined;
    return new Intl.NumberFormat(locale, {style: 'currency', currency, currencyDisplay: 'narrowSymbol'}).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

/** Accept only a design that has the shape the renderer relies on. */
export function parseDesign(raw: unknown): Design | null {
  const d = raw as Design;
  if (!d || typeof d !== 'object' || !d.look || !Array.isArray(d.sections) || !Array.isArray(d.products)) return null;
  return {
    ...d,
    v: 1,
    name: String(d.name || 'My store'),
    currency: /^[A-Z]{3}$/.test(d.currency) ? d.currency : 'AUD',
    sections: d.sections.filter(s => s && s.type && s.id).map(s => ({...s, props: s.props && !Array.isArray(s.props) ? s.props : {}})),
    products: d.products.map(p => ({...newProduct(), ...p, price: Number(p.price) || 0, compareAt: Number(p.compareAt) || 0, options: Array.isArray(p.options) ? p.options.map(String) : []})),
    motion: {...MOTION, ...d.motion},
    seo: {...SEO, ...d.seo},
  };
}
