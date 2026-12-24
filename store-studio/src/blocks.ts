import './fonts';
import {parseDesign, type Section} from './model';
import {api, wp} from './api';
import {wooCheckout} from './checkout';
import {Storefront} from './storefront/storefront';

/** Draws each `.ss-block` an Elementor widget prints, now and as the Elementor editor adds or redraws them. */
const design = parseDesign(wp?.design);
const live = new Map<HTMLElement, Storefront>();

function mount(el: HTMLElement) {
  if (!design || live.has(el)) return;
  let section: Section;
  try {
    section = JSON.parse(el.dataset.block ?? '') as Section;
  } catch {
    return;
  }
  live.set(el, new Storefront(el, {...design, sections: [section]}, {
    block: true,
    storageKey: `store-studio-bag-${wp?.designId ?? 0}`,
    onNavigate: view => {
      const to = view === 'home' ? wp!.homeUrl! : `${wp!.shopUrl}#/${encodeURIComponent(view).replace(/%3A/g, ':')}`;
      location.assign(to);
      return true;
    },
    onBooking: api.book,
    onSubscribe: api.subscribe,
    onCheckout: wooCheckout,
  }));
}
function scan() {
  for (const [el, store] of live) {
    if (el.isConnected) continue;
    store.destroy();
    live.delete(el);
  }
  document.querySelectorAll<HTMLElement>('.ss-block').forEach(mount);
}
let queued = 0;
new MutationObserver(() => {
  queued ||= requestAnimationFrame(() => {queued = 0; scan();});
}).observe(document.documentElement, {childList: true, subtree: true});
scan();
