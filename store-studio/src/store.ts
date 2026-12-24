import './fonts';
import {parseDesign, type Design} from './model';
import {api, wp} from './api';
import {wooCheckout} from './checkout';
import {Storefront} from './storefront/storefront';
import {TEMPLATES} from './templates';

/** Entry for a published store: the design comes from WordPress, or ?template= in the static demo. */
const host = document.getElementById('store')!;
const wanted = new URLSearchParams(location.search).get('template');
const design: Design = parseDesign(wp?.design) ?? (TEMPLATES.find(t => t.id === wanted) ?? TEMPLATES[0]).make();
if (!wp) document.title = design.name;

new Storefront(host, design, {
  route: true,
  storageKey: `store-studio-bag-${wp?.designId ?? design.template}`,
  note: wp?.note,
  // When Elementor draws the home page, "home" is that page and this one only holds the shop.
  onNavigate: wp?.homeIsElsewhere ? view => {
    if (view !== 'home') return false;
    location.assign(wp!.homeUrl!);
    return true;
  } : undefined,
  onBooking: wp && api.book,
  onSubscribe: wp && api.subscribe,
  onCheckout: wooCheckout,
});
