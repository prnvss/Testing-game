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
  radius: number;
  button: 'pill' | 'soft' | 'square';
  caps: boolean;
}

export interface Design {
  v: 1;
  name: string;
  template: string;
  currency: string;
  look: Look;
  sections: Section[];
  products: Product[];
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export const FONTS: Record<string, {label: string; stack: string; weight: number}> = {
  instrument: {label: 'Instrument Sans', stack: "'Instrument Sans Variable', Helvetica, Arial, sans-serif", weight: 500},
  oxanium: {label: 'Oxanium (techno)', stack: "'Oxanium Variable', 'Instrument Sans Variable', sans-serif", weight: 800},
  outfit: {label: 'Outfit (geometric)', stack: "'Outfit Variable', 'Century Gothic', sans-serif", weight: 400},
  newsreader: {label: 'Newsreader (serif)', stack: "'Newsreader Variable', Georgia, serif", weight: 400},
  anton: {label: 'Anton (condensed)', stack: "'Anton', Impact, sans-serif", weight: 400},
  archivo: {label: 'Archivo (grotesque)', stack: "'Archivo Variable', Arial, sans-serif", weight: 700},
  inter: {label: 'Inter (system)', stack: "-apple-system, 'SF Pro Display', 'Inter Variable', sans-serif", weight: 650},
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
  };
}
