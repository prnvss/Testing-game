import type {Item, Props} from '../model';

export type FieldKind = 'text' | 'long' | 'image' | 'link' | 'toggle' | 'category' | 'number' | 'choice' | 'list';
export interface Field {
  key: string;
  label: string;
  kind: FieldKind;
  /** Only shown for these styles. */
  only?: string[];
  choices?: [string, string][];
  item?: Field[];
  itemName?: string;
  max?: number;
}
export interface Style {id: string; label: string; family: Family}
export interface SectionDef {type: string; label: string; hint: string; styles: Style[]; fields: Field[]; defaults: Props}

export type Family = 'Dune' | 'Parade' | 'Courtside' | 'Ribbon' | 'Halo';
export const FAMILIES: Record<Family, string> = {
  Dune: 'Soft skincare minimalism',
  Parade: 'Playful beauty department store',
  Courtside: 'Loud streetwear grid',
  Ribbon: 'Gradient-led product brand',
  Halo: 'Quiet, oversized tech showcase',
};

const t = (key: string, label: string, only?: string[]): Field => ({key, label, kind: 'text', only});
const long = (key: string, label: string, only?: string[]): Field => ({key, label, kind: 'long', only});
const img = (key: string, label: string, only?: string[]): Field => ({key, label, kind: 'image', only});
const link = (key: string, label: string, only?: string[]): Field => ({key, label, kind: 'link', only});
const list = (key: string, label: string, itemName: string, item: Field[], only?: string[], max = 12): Field => ({key, label, kind: 'list', itemName, item, only, max});
const nav = (...rows: [string, string][]): Item[] => rows.map(([label, to]) => ({label, to}));

export const SECTIONS: SectionDef[] = [
  {
    type: 'announcement', label: 'Announcement bar', hint: 'Shipping, sale and gift messages',
    styles: [{id: 'pill', label: 'Rounded bar', family: 'Dune'}, {id: 'center', label: 'Centred with link', family: 'Parade'}, {id: 'ticker', label: 'Rotating with links', family: 'Courtside'}],
    fields: [
      list('items', 'Messages', 'Message', [t('text', 'Message'), t('cta', 'Link text'), link('to', 'Goes to')], undefined, 6),
      list('links', 'Utility links', 'Link', [t('label', 'Label'), link('to', 'Goes to')], ['ticker'], 5),
    ],
    defaults: {items: [{text: 'Free shipping on orders over $75', cta: '', to: 'shop'}, {text: 'Sale refresh | Up to 70% off', cta: 'Shop now', to: 'shop'}], links: nav(['Shop the look', 'shop'], ['Gift cards', 'shop'])},
  },
  {
    type: 'header', label: 'Header', hint: 'Logo, menu, search, bag',
    styles: [{id: 'soft', label: 'Split menu, centred logo', family: 'Dune'}, {id: 'department', label: 'Search and category row', family: 'Parade'}, {id: 'street', label: 'Bold menu with search', family: 'Courtside'}, {id: 'saas', label: 'Compact with buttons', family: 'Ribbon'}, {id: 'slim', label: 'Slim bar with pill tabs', family: 'Halo'}],
    fields: [
      t('logo', 'Logo text'), img('logoImage', 'Logo image (optional)'),
      list('links', 'Menu', 'Link', [t('label', 'Label'), link('to', 'Goes to')], undefined, 11),
      list('left', 'Secondary menu', 'Link', [t('label', 'Label'), link('to', 'Goes to')], ['department'], 4),
      t('search', 'Search placeholder', ['department', 'street']),
      t('cta', 'Button', ['saas']), link('ctaTo', 'Button goes to', ['saas']),
    ],
    defaults: {logo: 'store', logoImage: '', links: nav(['Shop', 'shop'], ['New', 'shop'], ['About', 'home']), left: nav(['Services', 'shop'], ['Journal', 'home']), search: 'Search products', cta: 'Shop now', ctaTo: 'shop'},
  },
  {
    type: 'hero', label: 'Hero', hint: 'The first thing visitors see',
    styles: [{id: 'rounded', label: 'Rounded image, quiet line', family: 'Dune'}, {id: 'poster', label: 'Full-width poster', family: 'Parade'}, {id: 'triptych', label: 'Panelled campaign', family: 'Courtside'}, {id: 'ribbon', label: 'Gradient ribbon', family: 'Ribbon'}, {id: 'devices', label: 'Phone with fanned cards', family: 'Halo'}],
    fields: [
      t('kicker', 'Small line', ['ribbon', 'devices', 'triptych']), long('title', 'Headline'), long('text', 'Supporting text', ['poster', 'ribbon', 'devices']),
      t('cta', 'Button', ['poster', 'triptych', 'ribbon', 'devices']), link('to', 'Button goes to', ['poster', 'triptych', 'ribbon', 'devices']),
      t('cta2', 'Second button', ['ribbon']), link('to2', 'Second button goes to', ['ribbon']),
      img('image', 'Main image', ['rounded', 'poster', 'triptych', 'devices']), img('image2', 'Image 2', ['triptych', 'devices']), img('image3', 'Image 3', ['triptych', 'devices']), img('image4', 'Image 4', ['devices']), img('image5', 'Image 5', ['devices']),
      {key: 'palette', label: 'Ribbon colours', kind: 'choice', only: ['ribbon'], choices: [['sunset', 'Sunset'], ['aurora', 'Aurora'], ['berry', 'Berry']]},
    ],
    defaults: {kicker: 'New season', title: 'One of everything really good.', text: 'A short line that says who this is for.', cta: 'Shop now', to: 'shop', cta2: 'See what is new', to2: 'shop', image: 'media:bath-set', image2: 'media:portrait-magenta', image3: 'media:street-yellow', image4: 'media:headphones-orange', image5: 'media:gift-red', palette: 'sunset'},
  },
  {
    type: 'products', label: 'Products', hint: 'Pulls from your product list',
    styles: [{id: 'words', label: 'Big-word cards', family: 'Dune'}, {id: 'editorial', label: 'Editorial rail', family: 'Parade'}, {id: 'ruled', label: 'Ruled rail with tabs', family: 'Courtside'}, {id: 'lookbook', label: 'Campaign image and grid', family: 'Courtside'}, {id: 'gallery', label: 'Rounded gallery', family: 'Halo'}],
    fields: [
      t('title', 'Heading'), long('text', 'Intro', ['editorial', 'gallery']), t('cta', 'Link text', ['editorial', 'ruled', 'lookbook']), link('to', 'Link goes to', ['editorial', 'ruled', 'lookbook']),
      {key: 'category', label: 'Show', kind: 'category'}, {key: 'limit', label: 'How many', kind: 'number'},
      img('image', 'Campaign image', ['words', 'lookbook']), t('promo', 'Campaign line', ['words']), t('promoCta', 'Campaign button', ['words']),
      {key: 'filters', label: 'Category filter', kind: 'toggle', only: ['words', 'ruled']},
    ],
    defaults: {title: 'Shop by category', text: 'The essentials that always make an entrance.', cta: 'Shop all', to: 'shop', category: '', limit: 8, image: 'media:portrait-sponge', promo: 'Soft + GLOWY.', promoCta: 'Shop the edit', filters: true},
  },
  {
    type: 'tiles', label: 'Image tiles', hint: 'Categories, collections, brands',
    styles: [{id: 'captioned', label: 'Uneven pair with captions', family: 'Parade'}, {id: 'edge', label: 'Edge-to-edge four', family: 'Parade'}, {id: 'split', label: 'Two promos', family: 'Parade'}, {id: 'ruled', label: 'Ruled with bold titles', family: 'Courtside'}, {id: 'rail', label: 'Dark brand rail', family: 'Courtside'}],
    fields: [t('title', 'Heading'), t('cta', 'Heading link', ['rail']), list('items', 'Tiles', 'Tile', [img('image', 'Image'), t('tag', 'Tag'), t('title', 'Title'), t('text', 'Text'), t('cta', 'Button'), link('to', 'Goes to')], undefined, 8)],
    defaults: {title: '', cta: 'Shop all', items: [{image: 'media:gloss-flatlay', title: 'Lip', text: 'Colour that stays put.', cta: 'Shop now', to: 'shop', tag: ''}, {image: 'media:perfume-silk', title: 'Scent', text: 'Head-turning fragrance.', cta: 'Shop now', to: 'shop', tag: ''}]},
  },
  {
    type: 'bento', label: 'Feature grid', hint: 'Explain how you work, visually',
    styles: [{id: 'ribbon', label: 'Gradient bento', family: 'Ribbon'}, {id: 'plain', label: 'Rounded and quiet', family: 'Halo'}],
    fields: [long('title', 'Heading'), long('text', 'Heading, second half'), list('items', 'Cards', 'Card', [t('title', 'Title'), {key: 'visual', label: 'Picture', kind: 'choice', choices: [['checkout', 'Phone and checkout'], ['member', 'Membership and chart'], ['card', 'Gift card'], ['review', 'Reviews'], ['globe', 'Delivery map'], ['orders', 'Order table'], ['photo', 'Photo']]}, {key: 'size', label: 'Width', kind: 'choice', choices: [['1', 'One third'], ['2', 'Two thirds'], ['3', 'Full']]}, img('image', 'Photo'), link('to', 'Goes to')], undefined, 9)],
    defaults: {title: 'Everything your order needs.', text: 'Fast checkout, honest delivery times and help from real people.', items: [{title: 'Check out in seconds, on any device', visual: 'checkout', size: '2', image: '', to: 'shop'}, {title: 'Rewards that add up', visual: 'member', size: '1', image: '', to: 'shop'}, {title: 'Loved by people like you', visual: 'review', size: '1', image: '', to: 'shop'}, {title: 'Give a gift card', visual: 'card', size: '1', image: '', to: 'shop'}, {title: 'Delivered to your door', visual: 'globe', size: '1', image: '', to: 'shop'}]},
  },
  {
    type: 'media', label: 'Showcase carousel', hint: 'Large slides with dots and pause',
    styles: [{id: 'stage', label: 'Full-stage slides', family: 'Halo'}, {id: 'cards', label: 'Captioned wide cards', family: 'Halo'}],
    fields: [t('title', 'Heading'), long('text', 'Intro', ['cards']), list('items', 'Slides', 'Slide', [t('title', 'Title'), t('text', 'Text'), img('image', 'Image'), link('to', 'Goes to')], undefined, 6)],
    defaults: {title: 'Take a closer look.', text: '', items: [{title: 'Built for the long listen.', text: 'Forty hours between charges.', image: 'media:headphones-hand', to: 'shop'}, {title: 'Small speaker, big room.', text: 'Fills the space, not the shelf.', image: 'media:speaker-grey', to: 'shop'}]},
  },
  {
    type: 'logos', label: 'Name strip', hint: 'Stockists, brands or press',
    styles: [{id: 'marquee', label: 'Moving strip', family: 'Ribbon'}, {id: 'row', label: 'Still row', family: 'Halo'}],
    fields: [list('items', 'Names', 'Name', [t('label', 'Name'), img('image', 'Logo (optional)')], undefined, 12)],
    defaults: {items: ['Northside', 'Paper Lane', 'Oru', 'Fieldnote', 'Halcyon', 'Marlow'].map(label => ({label, image: ''}))},
  },
  {
    type: 'statement', label: 'Big statement', hint: 'One idea, large type',
    styles: [{id: 'twotone', label: 'Two-tone paragraph', family: 'Ribbon'}, {id: 'center', label: 'Centred headline', family: 'Halo'}, {id: 'shout', label: 'Full-width shout', family: 'Courtside'}],
    fields: [long('title', 'Headline'), long('text', 'Second part'), t('cta', 'Button'), link('to', 'Button goes to')],
    defaults: {title: 'Made in small runs.', text: 'We make less, and we make it better.', cta: '', to: 'shop'},
  },
  {
    type: 'journal', label: 'Journal', hint: 'Stories and guides',
    styles: [{id: 'memo', label: 'Story rail', family: 'Parade'}, {id: 'grid', label: 'Three-up grid', family: 'Dune'}],
    fields: [t('title', 'Heading'), list('items', 'Stories', 'Story', [img('image', 'Image'), t('title', 'Title'), t('meta', 'Date and length'), link('to', 'Goes to')], undefined, 10)],
    defaults: {title: 'The memo', items: [{image: 'media:brush-powder', title: 'The five-minute face, in order', meta: '6 minute read', to: 'shop'}, {image: 'media:portrait-liner', title: 'How to line lips that hold until midnight', meta: '3 minute read', to: 'shop'}, {image: 'media:makeup-flatlay', title: 'What to keep and what to bin', meta: '4 minute read', to: 'shop'}, {image: 'media:portrait-balm', title: 'Balm first, everything else second', meta: '2 minute read', to: 'shop'}]},
  },
  {
    type: 'perks', label: 'Service strip', hint: 'Shipping, returns, help',
    styles: [{id: 'line', label: 'Icon row', family: 'Parade'}, {id: 'boxed', label: 'Ruled boxes', family: 'Courtside'}],
    fields: [t('title', 'Heading'), list('items', 'Points', 'Point', [t('text', 'Text'), {key: 'icon', label: 'Icon', kind: 'choice', choices: [['chat', 'Chat'], ['truck', 'Delivery'], ['gift', 'Gift'], ['star', 'Star'], ['return', 'Returns'], ['lock', 'Secure']]}], undefined, 6)],
    defaults: {title: 'From us to you', items: [{text: 'Chat with our team', icon: 'chat'}, {text: 'Free shipping and returns', icon: 'truck'}, {text: 'Rewards on every order', icon: 'gift'}, {text: 'Real customer reviews', icon: 'star'}]},
  },
  {
    type: 'newsletter', label: 'Email sign-up', hint: 'Grow your list',
    styles: [{id: 'inline', label: 'One line', family: 'Dune'}, {id: 'photo', label: 'With photo', family: 'Parade'}, {id: 'block', label: 'Solid block', family: 'Courtside'}],
    fields: [t('title', 'Heading'), long('text', 'Text'), t('cta', 'Button'), img('image', 'Photo', ['photo'])],
    defaults: {title: 'Join the list.', text: 'First look at new things, and nothing else.', cta: 'Sign up', image: 'media:hands-tin'},
  },
  {
    type: 'footer', label: 'Footer', hint: 'Links, contact, image credits',
    styles: [{id: 'wordmark', label: 'Giant wordmark', family: 'Dune'}, {id: 'columns', label: 'Bold columns', family: 'Courtside'}, {id: 'quiet', label: 'Small print', family: 'Halo'}],
    fields: [t('wordmark', 'Name'), long('note', 'Note'), list('links', 'Links', 'Link', [t('group', 'Column'), t('label', 'Label'), link('to', 'Goes to')], undefined, 24), t('legal', 'Legal line')],
    defaults: {wordmark: 'store', note: 'Small-batch goods, made to be used up.', legal: '© Your Store', links: [{group: 'Navigate', label: 'Shop', to: 'shop'}, {group: 'Navigate', label: 'About', to: 'home'}, {group: 'Social', label: 'Instagram', to: 'https://instagram.com'}, {group: 'Social', label: 'TikTok', to: 'https://tiktok.com'}, {group: 'Support', label: 'Contact', to: 'home'}, {group: 'Support', label: 'Shipping and returns', to: 'home'}]},
  },
];

export const defOf = (type: string) => SECTIONS.find(s => s.type === type);
export const styleOf = (type: string, variant: string) => {
  const d = defOf(type);
  return d?.styles.find(s => s.id === variant) ?? d?.styles[0];
};
