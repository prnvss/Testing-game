import {money, type Design, type Item, type Product, type Section} from '../model';
import {imageUrl} from '../media';
import {GLYPHS} from './glyphs';
import {defOf} from './sections';

export interface UiState {tab?: string; sort?: string; cols?: number; slide?: number; paused?: boolean; spot?: number; /** Slide shown before this one. */ was?: number}
export interface Ctx {
  design: Design;
  edit: boolean;
  ui: Record<string, UiState>;
  wish: Set<string>;
  bagCount: number;
  /** Paragraph appended under the footer for published sandboxes. */
  note?: string;
}

export const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const safeColor = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : '');

const PATHS: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6 8-6s7 1.500 8 6"/>',
  heart: '<path d="M12 20S3.500 15 3.500 8.800C3.500 6 5.600 4 8 4c1.800 0 3.200 1 4 2.500C12.800 5 14.200 4 16 4c2.400 0 4.500 2 4.500 4.800C20.500 15 12 20 12 20Z"/>',
  bag: '<path d="M4.500 8h15v12.500h-15z"/><path d="M8.500 8V6.500a3.500 3.500 0 0 1 7 0V8"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
  next: '<path d="m9 5 7 7-7 7"/>', prev: '<path d="m15 5-7 7 7 7"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.500v13l10-6.500z"/>',
  chat: '<path d="M12 4c5 0 8.500 3.200 8.500 7.500S17 19 12 19c-1.200 0-2.300-.2-3.300-.5L4 20l1.300-3.500C4.200 15.200 3.500 13.500 3.500 11.500 3.500 7.200 7 4 12 4Z"/><path d="M8.500 11.500h.01M12 11.500h.01M15.500 11.500h.01"/>',
  truck: '<path d="M2.500 6h12v11h-12zM14.500 10h4l3 3.500V17h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>',
  gift: '<path d="M4 12h16v8.500H4zM3 8h18v4H3zM12 8v12.500"/><path d="M12 8C9 8 7.500 6.800 7.500 5.300S10.500 3 12 8c1.500-5 4.500-4.200 4.500-2.700S15 8 12 8Z"/>',
  star: '<path d="m12 3.500 2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17l-5.300 3 1.100-6-4.400-4.200 6-.8z"/>',
  return: '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5 4 9l4 4"/>', lock: '<path d="M5 11h14v9.500H5z"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', up: '<path d="M7 17 17 7M8 7h9v9"/>', drag: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M4 12h16"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
};
export const icon = (name: string) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] ?? GLYPHS[name] ?? PATHS.star}</svg>`;

const FILLED = 'M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.200l-5.700 3.200 1.200-6.400L2.800 9.500l6.400-.8z';
export function stars(p: Product) {
  if (!p.reviews) return '';
  const pct = Math.max(0, Math.min(100, (p.rating / 5) * 100));
  const row = `<svg viewBox="0 0 120 24" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(${i * 24})" d="${FILLED}"/>`).join('')}</svg>`;
  return `<span class="stars" role="img" aria-label="Rated ${esc(p.rating)} out of 5"><span class="off">${row}</span><span class="on" style="width:${pct}%">${row}</span></span><small>(${esc(p.reviews)})</small>`;
}

/** `to` values: home, shop, shop:Category, product:id, or an https/mailto/tel URL. */
export function go(to: unknown, cls: string, inner: string, label = '') {
  const v = String(to ?? '') || 'shop';
  const aria = label ? ` aria-label="${esc(label)}"` : '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return `<a class="${cls}" href="${esc(v)}" target="_blank" rel="noopener noreferrer"${aria}>${inner}</a>`;
  return `<button type="button" class="${cls}" data-act="go" data-to="${esc(v)}"${aria}>${inner}</button>`;
}

export const str = (s: Section, k: string) => {
  const v = s.props[k] ?? defOf(s.type)?.defaults[k];
  return typeof v === 'string' || typeof v === 'number' ? String(v) : '';
};
export const items = (s: Section, k = 'items'): Item[] => {
  const v = s.props[k] ?? defOf(s.type)?.defaults[k];
  return Array.isArray(v) ? v : [];
};
export const flag = (s: Section, k: string) => (s.props[k] ?? defOf(s.type)?.defaults[k]) === true;

export const pic = (ref: string, alt = '', cls = '') => {
  const u = imageUrl(ref);
  return u ? `<img class="${cls}" src="${esc(u)}" alt="${esc(alt)}" loading="lazy" decoding="async">` : `<span class="noimg ${cls}" aria-hidden="true"></span>`;
};
export const price = (p: Product, d: Design) =>
  `<span class="price">${p.variations && new Set(p.variations.map(v => v.price)).size > 1 ? 'From ' : ''}${esc(money(p.price, d.currency))}${p.compareAt > p.price ? ` <s>${esc(money(p.compareAt, d.currency))}</s>` : ''}</span>`;

export function pickProducts(d: Design, category: string, limit: number, sort = 'featured') {
  const out = d.products.filter(p => !category || p.category === category);
  if (sort === 'low') out.sort((a, b) => a.price - b.price);
  if (sort === 'high') out.sort((a, b) => b.price - a.price);
  if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
  return limit ? out.slice(0, limit) : out;
}

/** Marks a text node as editable in place. */
export const ed = (c: Ctx, path: string) => (c.edit ? ` data-edit="${esc(path)}" spellcheck="false"` : '');
export const railNav = '<button type="button" class="rail-btn next" data-act="rail" data-dir="1" aria-label="Next">' + icon('next') + '</button><button type="button" class="rail-btn prev" data-act="rail" data-dir="-1" aria-label="Previous">' + icon('prev') + '</button>';
