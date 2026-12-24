import './fonts';
import {parseDesign, type Design} from './model';
import {api, wp} from './api';
import {Storefront} from './storefront/storefront';
import {TEMPLATES} from './templates';

/** Entry for a published store: the design comes from WordPress, or ?template= in the static demo. */
const host = document.getElementById('store')!;
const wanted = new URLSearchParams(location.search).get('template');
const design: Design = parseDesign(wp?.design) ?? (TEMPLATES.find(t => t.id === wanted) ?? TEMPLATES[0]).make();
document.title = design.name;

new Storefront(host, design, {
  route: true,
  onBooking: wp && api.book,
  storageKey: `store-studio-bag-${wp?.designId ?? design.template}`,
  note: wp?.note,
  onSubscribe: wp && api.subscribe,
  onCheckout: wp?.woo
    ? async lines => {
        const sample = lines.find(l => !l.product.wooId);
        if (sample) throw new Error(`${sample.product.name} is not for sale yet. Remove it to check out.`);
        let nonce = wp!.storeNonce;
        const call = async (path: string, body: unknown) => {
          const res = await fetch(`${wp!.storeApi}${path}`, {method: body ? 'POST' : 'DELETE', credentials: 'same-origin', headers: {'Content-Type': 'application/json', Nonce: nonce}, body: body ? JSON.stringify(body) : undefined});
          nonce = res.headers.get('Nonce') ?? nonce;
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.message ? String(json.message).replace(/<[^>]+>/g, '') : 'WooCommerce could not add that product.');
        };
        await call('cart/items', null);
        for (const {product, line} of lines) await call('cart/add-item', {id: line.variation ?? product.wooId, quantity: line.qty});
        return wp!.checkoutUrl;
      }
    : undefined,
});
