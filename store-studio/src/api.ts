import type {Design, Product} from './model';

/** One line of plugin/store-studio/library/index.json. */
export interface LibraryTheme {slug: string; name: string; by: string; version: string; blurb: string; suits: string}

/** Injected by WordPress; absent when the studio runs as a plain static page. */
export interface WpConfig {
  mode: 'sandbox' | 'theme' | 'site';
  rest: string;
  nonce: string;
  storeApi: string;
  storeNonce: string;
  woo: boolean;
  canEditProducts: boolean;
  canPublish: boolean;
  canUpload: boolean;
  loggedIn: boolean;
  priceLabel: string;
  sellingTheme: boolean;
  freeTheme: boolean;
  buyUrl: string;
  checkoutUrl: string;
  adminUrl: string;
  currency: string;
  /** Address of the folder holding this app's files. */
  app?: string;
  homeUrl?: string;
  /** The page that runs the whole shop when another page builder draws the home page. */
  shopUrl?: string;
  homeIsElsewhere?: boolean;
  /** Ready-made WordPress themes, and the folder with their pictures. */
  library?: {url: string; themes: LibraryTheme[]};
  design?: unknown;
  designId?: number;
  note?: string;
}
declare global {
  interface Window {StoreStudio?: WpConfig}
}
export const wp = window.StoreStudio;

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!wp) throw new Error('This needs the WordPress plugin.');
  const res = await fetch(wp.rest + path, {...init, credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-WP-Nonce': wp.nonce, ...init.headers}});
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.message || `The server answered with an error (${res.status}).`);
  return body as T;
}
const post = <T,>(path: string, data: unknown) => call<T>(path, {method: 'POST', body: JSON.stringify(data)});

export interface Saved {id: number; key: string}

export const api = {
  save: (design: Design, at: Saved | null) => post<Saved>('designs', {design, id: at?.id ?? 0, key: at?.key ?? ''}),
  pickTheme: (slug: string) => post<Saved>(`library/${slug}`, {}),
  publish: (at: Saved) => post<{url: string}>(`designs/${at.id}/publish`, {key: at.key}),
  saveTheme: (design: Design) => post<{ok: true}>('theme-design', {design}),
  wooProducts: () => call<Product[]>('products'),
  pushProduct: (product: Product) => post<Product>('products', {product}),
  upload: (data: string, name: string) => post<{url: string}>('media', {data, name}),
  subscribe: async (email: string) => {await post<{ok: true}>('subscribe', {email});},
  book: async (data: Record<string, string>) => {await post<{ok: true}>('booking', data);},
  themeUrl: (at: Saved) => `${wp!.buyUrl}${wp!.buyUrl.includes('?') ? '&' : '?'}${wp!.freeTheme ? 'store_studio_free' : 'store_studio_buy'}=${at.id}&key=${encodeURIComponent(at.key)}`,
};
