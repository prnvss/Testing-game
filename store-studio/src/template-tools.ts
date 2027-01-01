import {newProduct, uid, type Item, type Product, type Props, type Section} from './model';
import {defOf} from './storefront/sections';

export const m = (n: string) => `media:${n}`;
export const s = (type: string, variant: string, props: Props = {}, extra: Partial<Section> = {}): Section => ({
  id: uid(), type, variant, props: {...structuredClone({...defOf(type)!.defaults, ...defOf(type)!.presets?.[variant]}), ...props}, ...extra,
});
export const links = (...l: string[]): Item[] => l.map(x => {
  const [label, to = 'shop'] = x.split('>');
  return {label, to};
});
export const foot = (...l: string[]): Item[] => l.map(x => {
  const [group, label, to = 'home'] = x.split('>');
  return {group, label, to};
});
export const p = (name: string, category: string, price: number, image: string, more: Partial<Product> = {}) => newProduct({name, category, price, image: m(image), ...more});
