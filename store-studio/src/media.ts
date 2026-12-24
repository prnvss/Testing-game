import sizes from './media.json';

/** Bundled sample photos are stored as `media:<name>` so a design stays portable. */
export const SAMPLE_MEDIA = Object.keys(sizes);
/** Drawn for Store Studio, so there is nobody to credit. */
const OURS = /^(sky|eye|ring|toy|cut-toy)(-|$)/;
/** Where the app's own files live. WordPress sets it, because there the page and the app have different addresses. */
export const appUrl = (path: string) => new URL(path, window.StoreStudio?.app ?? document.baseURI).href;
const APPAREL = new Set(['tee-black', 'tee-white', 'sweatshirt', 'shorts', 'sweatpants']);

export function imageUrl(ref: string): string {
  if (!ref) return '';
  if (ref.startsWith('media:')) {
    const name = ref.slice(6);
    return name in sizes ? appUrl(`./media/${name}.webp`) : '';
  }
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(ref)) return ref;
  if (/^(https?:)?\/\//i.test(ref)) {
    try {
      return new URL(ref, document.baseURI).href;
    } catch {
      return '';
    }
  }
  return '';
}

export interface Credit {label: string; href: string}
export function creditsFor(json: string): Credit[] {
  const used = [...json.matchAll(/media:([a-z0-9-]+)/g)].map(m => m[1]);
  const out: Credit[] = [];
  if (used.some(n => !APPAREL.has(n) && !OURS.test(n))) out.push({label: 'Pexels photographers', href: 'https://www.pexels.com/license/'});
  if (used.some(n => APPAREL.has(n))) out.push({label: 'Medusa demo store (apparel)', href: 'https://github.com/medusajs/medusa'});
  return out;
}
