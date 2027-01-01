import type {Item, Props} from '../model';

export type FieldKind = 'text' | 'long' | 'image' | 'link' | 'toggle' | 'category' | 'number' | 'choice' | 'list' | 'color';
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
/** `old` styles still draw for designs that use them, but are no longer offered. */
export interface Style {id: string; label: string; family: Family; old?: boolean}
export interface SectionDef {type: string; label: string; hint: string; styles: Style[]; fields: Field[]; defaults: Props; /** Sample content for one style, where the shared defaults would not show it off. */ presets?: Record<string, Props>}

export type Family = 'Dune' | 'Parade' | 'Courtside' | 'Ribbon' | 'Halo' | 'Iris' | 'Cirrus' | 'Avenue' | 'Playhouse' | 'Supper' | 'Haven' | 'Marlow' | 'Linden' | 'Prism' | 'Aster' | 'Koi' | 'Stacked' | 'Monolith' | 'Kindred' | 'Spectrum' | 'Showreel';
export const FAMILIES: Record<Family, string> = {
  Showreel: 'Film-style motion: doors, colour floods, layers that come apart, words you fly through',
  Dune: 'Soft skincare minimalism',
  Parade: 'Playful beauty department store',
  Courtside: 'Loud streetwear grid',
  Ribbon: 'Gradient-led product brand',
  Halo: 'Quiet, oversized tech showcase',
  Iris: 'Gallery-like studio portfolio with scroll scenes',
  Cirrus: 'Cinematic story that unfolds as you scroll',
  Avenue: 'Fast fashion with tight type and black rules',
  Playhouse: 'Wooden-toy atelier, photographed plainly',
  Supper: 'Neighbourhood restaurant with menu and bookings',
  Haven: 'Private clinic, clear and calm',
  Marlow: 'Fragrance and beauty house, very quiet',
  Linden: 'Classic business site, fresh green',
  Prism: 'Friendly software company with soft gradients',
  Aster: 'Corporate and portfolio, dark photo opening',
  Koi: 'Japanese restaurant, dark and refined',
  Stacked: 'Bright burger bar with deals',
  Monolith: 'Creative agency with giant type',
  Kindred: 'Care at home, mint and navy',
  Spectrum: 'Digital studio, bold blue to coral gradient',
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
    styles: [{id: 'pill', label: 'Rounded bar', family: 'Dune'}, {id: 'center', label: 'Centred with link', family: 'Parade'}, {id: 'ticker', label: 'Rotating with links', family: 'Courtside'}, {id: 'split', label: 'Two messages', family: 'Avenue'}],
    fields: [
      list('items', 'Messages', 'Message', [t('text', 'Message'), t('cta', 'Link text'), link('to', 'Goes to')], undefined, 6),
      list('links', 'Utility links', 'Link', [t('label', 'Label'), link('to', 'Goes to')], ['ticker'], 5),
    ],
    defaults: {items: [{text: 'Free shipping on orders over $75', cta: '', to: 'shop'}, {text: 'Sale refresh | Up to 70% off', cta: 'Shop now', to: 'shop'}], links: nav(['Shop the look', 'shop'], ['Gift cards', 'shop'])},
  },
  {
    type: 'header', label: 'Header', hint: 'Logo, menu, search, bag',
    styles: [{id: 'soft', label: 'Split menu, centred logo', family: 'Dune'}, {id: 'department', label: 'Search and category row', family: 'Parade'}, {id: 'street', label: 'Bold menu with search', family: 'Courtside'}, {id: 'saas', label: 'Compact with buttons', family: 'Ribbon'}, {id: 'slim', label: 'Slim bar with pill tabs', family: 'Halo'}, {id: 'overlay', label: 'Floating logo that shrinks', family: 'Iris'}, {id: 'glass', label: 'Floating glass bar', family: 'Cirrus'}, {id: 'avenue', label: 'Wordmark, search and caps menu', family: 'Avenue'}, {id: 'block', label: 'One row, name on the left', family: 'Playhouse'}, {id: 'atelier', label: 'One row, name in the centre', family: 'Marlow'}, {id: 'clinic', label: 'Wide bar with phone and button', family: 'Haven'}],
    fields: [
      t('logo', 'Logo text'), img('logoImage', 'Logo image (optional)'),
      list('links', 'Menu', 'Link', [t('label', 'Label'), link('to', 'Goes to')], undefined, 11),
      list('left', 'Secondary menu', 'Link', [t('label', 'Label'), link('to', 'Goes to')], ['department', 'avenue'], 4),
      t('search', 'Search placeholder', ['department', 'street', 'avenue']),
      t('cta', 'Button', ['saas', 'overlay', 'glass', 'block', 'atelier', 'clinic']), link('ctaTo', 'Button goes to', ['saas', 'overlay', 'glass', 'block', 'atelier', 'clinic']), t('phone', 'Phone number', ['clinic']),
    ],
    defaults: {logo: 'store', logoImage: '', links: nav(['Shop', 'shop'], ['New', 'shop'], ['About', 'home']), left: nav(['Services', 'shop'], ['Journal', 'home']), search: 'Search products', cta: 'Shop now', ctaTo: 'shop', phone: ''},
  },
  {
    type: 'hero', label: 'Hero', hint: 'The first thing visitors see',
    styles: [{id: 'rounded', label: 'Rounded image, quiet line', family: 'Dune'}, {id: 'poster', label: 'Full-width poster', family: 'Parade'}, {id: 'triptych', label: 'Panelled campaign', family: 'Courtside'}, {id: 'ribbon', label: 'Gradient ribbon', family: 'Ribbon'}, {id: 'devices', label: 'Phone with fanned cards', family: 'Halo'}, {id: 'dive', label: 'Zoom into the picture', family: 'Iris'}, {id: 'stagger', label: 'Oversized split headline', family: 'Iris'}, {id: 'drift', label: 'Objects part in the sky', family: 'Cirrus'}, {id: 'split', label: 'Photo and giant line', family: 'Avenue'}, {id: 'angle', label: 'Tilted colour with cut-out', family: 'Playhouse', old: true}, {id: 'plate', label: 'Turning plate', family: 'Supper', old: true}, {id: 'badges', label: 'Half photo with figures', family: 'Haven'}, {id: 'framed', label: 'Framed photo, words below', family: 'Playhouse'}, {id: 'opening', label: 'Large line, two photos, opening hours', family: 'Supper'}, {id: 'still', label: 'Full photo, small words', family: 'Marlow'}],
    fields: [
      t('kicker', 'Small line', ['ribbon', 'devices', 'triptych', 'drift', 'split', 'angle', 'plate', 'badges', 'stagger', 'framed', 'opening', 'still']), long('title', 'Headline'), long('text', 'Supporting text', ['poster', 'ribbon', 'devices', 'dive', 'drift', 'angle', 'plate', 'badges', 'stagger', 'framed', 'opening', 'still']),
      t('cta', 'Button', ['poster', 'triptych', 'ribbon', 'devices', 'drift', 'split', 'angle', 'plate', 'badges', 'stagger', 'framed', 'opening', 'still']), link('to', 'Button goes to', ['poster', 'triptych', 'ribbon', 'devices', 'drift', 'split', 'angle', 'plate', 'badges', 'stagger', 'framed', 'opening', 'still']),
      t('cta2', 'Second button', ['ribbon', 'angle', 'plate', 'badges', 'framed', 'opening']), link('to2', 'Second button goes to', ['ribbon', 'angle', 'plate', 'badges', 'framed', 'opening']),
      img('image', 'Main image', ['rounded', 'poster', 'triptych', 'devices', 'split', 'badges', 'stagger', 'framed', 'opening', 'still']), img('image2', 'Image 2', ['triptych', 'devices', 'opening']), img('image3', 'Image 3', ['triptych', 'devices']), img('image4', 'Image 4', ['devices']), img('image5', 'Image 5', ['devices']),
      img('back', 'Background', ['dive', 'drift']), img('object', 'Cut-out object', ['dive', 'drift', 'angle', 'plate']), img('object2', 'Second cut-out', ['drift', 'angle']),
      list('badges', 'Details', 'Detail', [t('title', 'Title'), t('text', 'Text')], ['badges', 'opening'], 3),
      {key: 'palette', label: 'Ribbon colours', kind: 'choice', only: ['ribbon'], choices: [['sunset', 'Sunset'], ['aurora', 'Aurora'], ['berry', 'Berry']]},
    ],
    defaults: {kicker: 'New season', title: 'One of everything really good.', text: 'A short line that says who this is for.', cta: 'Shop now', to: 'shop', cta2: 'See what is new', to2: 'shop', image: 'media:bath-set', image2: 'media:portrait-magenta', image3: 'media:street-yellow', image4: 'media:headphones-orange', image5: 'media:gift-red', palette: 'sunset', back: 'media:iris-sky', object: 'media:cut-bust', object2: 'media:ring-sea', badges: [{title: '4.9', text: 'from 380 reviews'}, {title: '12 yrs', text: 'looking after people'}, {title: '24 h', text: 'to hear back'}]},
  },
  {
    type: 'products', label: 'Products', hint: 'Pulls from your product list',
    styles: [{id: 'words', label: 'Big-word cards', family: 'Dune'}, {id: 'editorial', label: 'Editorial rail', family: 'Parade'}, {id: 'ruled', label: 'Ruled rail with tabs', family: 'Courtside'}, {id: 'lookbook', label: 'Campaign image and grid', family: 'Courtside'}, {id: 'gallery', label: 'Rounded gallery', family: 'Halo'}, {id: 'ring', label: '3D carousel to drag', family: 'Cirrus'}, {id: 'sizes', label: 'Ruled grid, pick a size', family: 'Avenue'}, {id: 'toybox', label: 'Cards with ages and ratings', family: 'Playhouse'}, {id: 'menu', label: 'Menu list with prices', family: 'Supper'}, {id: 'atelier', label: 'Quiet row of four', family: 'Marlow'}],
    fields: [
      t('title', 'Heading'), long('text', 'Intro', ['editorial', 'gallery', 'ring', 'menu', 'atelier']), t('cta', 'Link text', ['editorial', 'ruled', 'lookbook', 'sizes', 'toybox', 'menu', 'atelier']), link('to', 'Link goes to', ['editorial', 'ruled', 'lookbook', 'sizes', 'toybox', 'menu', 'atelier']),
      {key: 'category', label: 'Show', kind: 'category'}, {key: 'limit', label: 'How many', kind: 'number'},
      img('image', 'Campaign image', ['words', 'lookbook']), t('promo', 'Campaign line', ['words']), t('promoCta', 'Campaign button', ['words']),
      {key: 'filters', label: 'Category filter', kind: 'toggle', only: ['words', 'ruled', 'sizes', 'toybox', 'menu', 'atelier']},
    ],
    defaults: {title: 'Shop by category', text: 'The essentials that always make an entrance.', cta: 'Shop all', to: 'shop', category: '', limit: 8, image: 'media:portrait-sponge', promo: 'Soft + GLOWY.', promoCta: 'Shop the edit', filters: true},
  },
  {
    type: 'tiles', label: 'Image tiles', hint: 'Categories, collections, brands',
    styles: [{id: 'captioned', label: 'Uneven pair with captions', family: 'Parade'}, {id: 'edge', label: 'Edge-to-edge four', family: 'Parade'}, {id: 'split', label: 'Two promos', family: 'Parade'}, {id: 'ruled', label: 'Ruled with bold titles', family: 'Courtside'}, {id: 'rail', label: 'Dark brand rail', family: 'Courtside'}, {id: 'scatter', label: 'Floating images around a title', family: 'Iris'}, {id: 'columns', label: 'Drifting columns', family: 'Iris'}, {id: 'labels', label: 'Full-bleed with label buttons', family: 'Avenue'}, {id: 'pop', label: 'Bright category blocks', family: 'Playhouse', old: true}, {id: 'circles', label: 'Round categories', family: 'Supper', old: true}, {id: 'services', label: 'Service directory', family: 'Haven'}, {id: 'quartet', label: 'Even row of tall photos', family: 'Playhouse'}, {id: 'pair', label: 'Large and small photo, offset', family: 'Marlow'}],
    fields: [t('title', 'Heading'), long('text', 'Intro', ['services', 'scatter', 'quartet']), t('cta', 'Heading link', ['rail']), list('items', 'Tiles', 'Tile', [img('image', 'Image'), t('tag', 'Tag'), t('title', 'Title'), t('text', 'Text'), t('cta', 'Button'), link('to', 'Goes to')], undefined, 8)],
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
    styles: [{id: 'stage', label: 'Full-stage slides', family: 'Halo'}, {id: 'cards', label: 'Captioned wide cards', family: 'Halo'}, {id: 'grow', label: 'Image that grows to full width', family: 'Iris'}, {id: 'device', label: 'Laptop you zoom into', family: 'Cirrus'}, {id: 'story', label: 'Photo beside a short story', family: 'Haven'}],
    fields: [t('title', 'Heading'), long('text', 'Intro', ['cards', 'device', 'grow', 'story']), t('kicker', 'Small line', ['story']), t('cta', 'Link text', ['story']), link('to', 'Link goes to', ['story']), {key: 'flip', label: 'Photo on the right', kind: 'toggle', only: ['story']}, list('items', 'Slides', 'Slide', [t('title', 'Title'), t('text', 'Text'), img('image', 'Image'), link('to', 'Goes to')], undefined, 6)],
    defaults: {title: 'Take a closer look.', text: '', kicker: '', cta: '', to: 'shop', flip: false, items: [{title: 'Built for the long listen.', text: 'Forty hours between charges.', image: 'media:headphones-hand', to: 'shop'}, {title: 'Small speaker, big room.', text: 'Fills the space, not the shelf.', image: 'media:speaker-grey', to: 'shop'}]},
  },
  {
    type: 'logos', label: 'Name strip', hint: 'Stockists, brands or press',
    styles: [{id: 'marquee', label: 'Moving strip', family: 'Ribbon'}, {id: 'row', label: 'Still row', family: 'Halo'}, {id: 'aurora', label: 'Moving rows on aurora', family: 'Cirrus'}],
    fields: [t('title', 'Heading', ['aurora']), list('items', 'Names', 'Name', [t('label', 'Name'), img('image', 'Logo (optional)')], undefined, 12)],
    defaults: {items: ['Northside', 'Paper Lane', 'Oru', 'Fieldnote', 'Halcyon', 'Marlow'].map(label => ({label, image: ''}))},
  },
  {
    type: 'statement', label: 'Big statement', hint: 'One idea, large type',
    styles: [{id: 'twotone', label: 'Two-tone paragraph', family: 'Ribbon'}, {id: 'center', label: 'Centred headline', family: 'Halo'}, {id: 'shout', label: 'Full-width shout', family: 'Courtside'}, {id: 'words', label: 'Revealed word by word', family: 'Iris'}, {id: 'sideways', label: 'Giant word sliding past', family: 'Iris'}, {id: 'peel', label: 'Page peel', family: 'Cirrus'}, {id: 'steps', label: 'Pinned story steps', family: 'Cirrus'}, {id: 'letter', label: 'Small heading, long paragraph', family: 'Marlow'}],
    fields: [
      long('title', 'Headline'), long('text', 'Second part', ['twotone', 'center', 'shout', 'words', 'sideways', 'peel', 'letter']), t('cta', 'Button', ['twotone', 'center', 'shout', 'peel', 'letter']), link('to', 'Button goes to', ['twotone', 'center', 'shout', 'peel', 'letter']),
      img('image', 'Image', ['words', 'sideways', 'peel']), img('image2', 'Second image', ['words']),
      list('steps', 'Steps', 'Step', [t('title', 'Title'), t('text', 'Text'), img('image', 'Background')], ['steps'], 5),
    ],
    defaults: {title: 'Made in small runs.', text: 'We make less, and we make it better.', cta: '', to: 'shop', image: 'media:heels-sky', image2: 'media:shades-paper', steps: [{title: 'You have an idea.', text: 'It arrives early, before the words do.', image: 'media:cloud-high'}, {title: 'We give it shape.', text: 'Sketches, samples and a lot of honest questions.', image: 'media:cloud-day'}, {title: 'Then we let it go.', text: 'Out into the world, with your name on it.', image: 'media:cloud-lake'}]},
  },
  {
    type: 'journal', label: 'Journal', hint: 'Stories and guides',
    styles: [{id: 'memo', label: 'Story rail', family: 'Parade'}, {id: 'grid', label: 'Three-up grid', family: 'Dune'}],
    fields: [t('title', 'Heading'), list('items', 'Stories', 'Story', [img('image', 'Image'), t('title', 'Title'), t('meta', 'Date and length'), link('to', 'Goes to')], undefined, 10)],
    defaults: {title: 'The memo', items: [{image: 'media:brush-powder', title: 'The five-minute face, in order', meta: '6 minute read', to: 'shop'}, {image: 'media:portrait-liner', title: 'How to line lips that hold until midnight', meta: '3 minute read', to: 'shop'}, {image: 'media:makeup-flatlay', title: 'What to keep and what to bin', meta: '4 minute read', to: 'shop'}, {image: 'media:portrait-balm', title: 'Balm first, everything else second', meta: '2 minute read', to: 'shop'}]},
  },
  {
    type: 'perks', label: 'Service strip', hint: 'Shipping, returns, help',
    styles: [{id: 'line', label: 'Icon row', family: 'Parade'}, {id: 'boxed', label: 'Ruled boxes', family: 'Courtside'}, {id: 'plain', label: 'Colour band, words only', family: 'Haven'}],
    fields: [t('title', 'Heading', ['line']), list('items', 'Points', 'Point', [t('text', 'Text'), t('note', 'Detail (words-only style)'), {key: 'icon', label: 'Icon', kind: 'choice', choices: [['chat', 'Chat'], ['truck', 'Delivery'], ['gift', 'Gift'], ['star', 'Star'], ['return', 'Returns'], ['lock', 'Secure']]}], undefined, 6)],
    defaults: {title: 'From us to you', items: [{text: 'Chat with our team', icon: 'chat'}, {text: 'Free shipping and returns', icon: 'truck'}, {text: 'Rewards on every order', icon: 'gift'}, {text: 'Real customer reviews', icon: 'star'}]},
  },
  {
    type: 'hotspots', label: 'Shop the picture', hint: 'Photos with + buttons that open products',
    styles: [{id: 'mosaic', label: 'Mosaic with + buttons', family: 'Playhouse'}, {id: 'scene', label: 'One wide scene', family: 'Haven'}],
    fields: [t('title', 'Heading'), list('items', 'Photos', 'Photo', [img('image', 'Photo'), {key: 'x', label: 'Button, across (0 to 100)', kind: 'text'}, {key: 'y', label: 'Button, down (0 to 100)', kind: 'text'}, link('to', 'Product')], undefined, 6)],
    defaults: {title: 'Spot something you like?', items: [{image: 'media:sunroom', x: '30', y: '62', to: 'shop'}, {image: 'media:lounge-art', x: '46', y: '66', to: 'shop'}, {image: 'media:chairs-teal', x: '28', y: '58', to: 'shop'}, {image: 'media:room-white', x: '52', y: '66', to: 'shop'}]},
  },
  {
    type: 'divider', label: 'Divider', hint: 'A shaped edge between two sections',
    styles: [{id: 'steps', label: 'Building-block steps', family: 'Playhouse', old: true}, {id: 'wave', label: 'Moving wave', family: 'Haven', old: true}, {id: 'slant', label: 'Diagonal', family: 'Courtside'}, {id: 'morph', label: 'Shape that morphs', family: 'Iris', old: true}],
    fields: [{key: 'from', label: 'Colour above', kind: 'color'}, {key: 'into', label: 'Colour below', kind: 'color'}],
    defaults: {from: '#ffffff', into: '#ffc629'},
  },
  {
    type: 'stats', label: 'Numbers', hint: 'Figures that count up',
    styles: [{id: 'count', label: 'One large figure and a ledger', family: 'Haven'}, {id: 'giant', label: 'Giant figures', family: 'Iris'}],
    fields: [t('title', 'Heading'), list('items', 'Figures', 'Figure', [t('title', 'Figure'), t('text', 'Label')], undefined, 6)],
    defaults: {title: '', items: [{title: '380+', text: 'five-star reviews'}, {title: '12', text: 'years open'}, {title: '98%', text: 'would come back'}, {title: '6', text: 'people on the team'}]},
  },
  {
    type: 'quotes', label: 'Customer words', hint: 'Reviews and testimonials',
    styles: [{id: 'cards', label: 'Three columns', family: 'Haven'}, {id: 'solo', label: 'One at a time, large', family: 'Cirrus'}],
    fields: [t('title', 'Heading'), list('items', 'Quotes', 'Quote', [t('title', 'Name'), t('meta', 'Detail'), {key: 'text', label: 'Quote', kind: 'long'}, img('image', 'Photo')], undefined, 8)],
    defaults: {title: 'What people say', items: [{title: 'Sample customer', meta: 'Replace with a real review', text: 'Put the words of a real customer here. Short and specific works best.', image: ''}, {title: 'Sample customer', meta: 'Replace with a real review', text: 'Ask for one after every job. Most people are happy to help.', image: ''}, {title: 'Sample customer', meta: 'Replace with a real review', text: 'A name and a suburb make a review much easier to trust.', image: ''}]},
  },
  {
    type: 'faq', label: 'Questions', hint: 'Answers that open on click',
    styles: [{id: 'lines', label: 'Ruled list', family: 'Haven'}, {id: 'blocks', label: 'Colour blocks', family: 'Playhouse', old: true}],
    fields: [t('title', 'Heading'), long('text', 'Intro'), list('items', 'Questions', 'Question', [t('title', 'Question'), {key: 'text', label: 'Answer', kind: 'long'}], undefined, 14)],
    defaults: {title: 'Good questions', text: '', items: [{title: 'How long does delivery take?', text: 'Most orders leave the next working day and arrive two to five days later.'}, {title: 'Can I return something?', text: 'Yes. You have 30 days, and we send a label.'}, {title: 'How do I get in touch?', text: 'Email us and a person will answer within a day.'}]},
  },
  {
    type: 'booking', label: 'Booking form', hint: 'Take appointments or table bookings',
    styles: [{id: 'card', label: 'Photo and form', family: 'Haven'}, {id: 'table', label: 'Ruled form on a colour', family: 'Supper'}],
    fields: [t('title', 'Heading'), long('text', 'Text'), img('image', 'Photo'), t('services', 'Choices, separated by commas'), t('times', 'Times, separated by commas'), {key: 'guests', label: 'Ask how many people', kind: 'toggle'}, t('cta', 'Button')],
    defaults: {title: 'Book a visit', text: 'Choose a time that suits. We confirm by email.', image: 'media:sofa-rest', services: 'First visit, Follow-up, Not sure yet', times: '9:00 am, 10:30 am, 12:00 pm, 2:00 pm, 3:30 pm', guests: false, cta: 'Request booking'},
  },
  {
    type: 'newsletter', label: 'Email sign-up', hint: 'Grow your list',
    styles: [{id: 'inline', label: 'One line', family: 'Dune'}, {id: 'photo', label: 'With photo', family: 'Parade'}, {id: 'block', label: 'Solid block', family: 'Courtside'}, {id: 'swirl', label: 'Colour strip with sticker', family: 'Avenue'}, {id: 'ruled', label: 'Between two lines', family: 'Marlow'}],
    fields: [t('title', 'Heading'), long('text', 'Text'), t('cta', 'Button'), t('tag', 'Sticker', ['swirl']), img('image', 'Photo', ['photo'])],
    defaults: {title: 'Join the list.', text: 'First look at new things, and nothing else.', cta: 'Sign up', tag: 'Ends soon', image: 'media:hands-tin'},
  },
  {
    type: 'footer', label: 'Footer', hint: 'Links, contact, image credits',
    styles: [{id: 'wordmark', label: 'Giant wordmark', family: 'Dune'}, {id: 'columns', label: 'Bold columns', family: 'Courtside'}, {id: 'quiet', label: 'Small print', family: 'Halo'}, {id: 'block', label: 'Colour block call', family: 'Iris'}, {id: 'ledger', label: 'Name and columns on a line', family: 'Marlow'}],
    fields: [t('wordmark', 'Name'), long('note', 'Note'), t('call', 'Big line', ['block']), t('email', 'Email address', ['block']), list('links', 'Links', 'Link', [t('group', 'Column'), t('label', 'Label'), link('to', 'Goes to')], undefined, 24), t('legal', 'Legal line')],
    defaults: {call: 'Say hello.', email: 'hello@example.com', wordmark: 'store', note: 'Small-batch goods, made to be used up.', legal: '© Your Store', links: [{group: 'Navigate', label: 'Shop', to: 'shop'}, {group: 'Navigate', label: 'About', to: 'home'}, {group: 'Social', label: 'Instagram', to: 'https://instagram.com'}, {group: 'Social', label: 'TikTok', to: 'https://tiktok.com'}, {group: 'Support', label: 'Contact', to: 'home'}, {group: 'Support', label: 'Shipping and returns', to: 'home'}]},
  },
];

export const defOf = (type: string) => SECTIONS.find(s => s.type === type);
export const styleOf = (type: string, variant: string) => {
  const d = defOf(type);
  return d?.styles.find(s => s.id === variant) ?? d?.styles[0];
};

/** What `auto` means for a block: each family has its own way of arriving. */
export const ENTRANCE: Record<Family, string> = {
  Dune: 'fade', Parade: 'rise', Courtside: 'mask', Ribbon: 'rise', Halo: 'blur', Iris: 'mask', Cirrus: 'blur', Avenue: 'slide', Playhouse: 'fade', Supper: 'fade', Haven: 'fade', Marlow: 'fade',
  Linden: 'rise', Prism: 'rise', Aster: 'fade', Koi: 'fade', Stacked: 'zoom', Monolith: 'mask', Kindred: 'rise', Spectrum: 'rise', Showreel: 'mask',
};
export const ENTRANCES: [string, string][] = [['', 'Match the style'], ['none', 'None'], ['rise', 'Rise up'], ['fade', 'Fade in'], ['mask', 'Uncover'], ['slide', 'Slide in'], ['zoom', 'Zoom in'], ['blur', 'Come into focus'], ['pop', 'Pop'], ['tilt', 'Tip upright'], ['letters', 'Letters rise']];
/** Blocks that play as you scroll through them. */
export const SCENES = new Set(['hero-dive', 'hero-drift', 'hero-plate', 'statement-words', 'statement-sideways', 'statement-peel', 'statement-steps', 'media-grow', 'media-device', 'hero-flood', 'hero-door', 'hero-wheel', 'hero-apart', 'hero-through', 'hero-wall', 'tiles-slide', 'statement-curtain', 'media-chapters']);

/* ---- Linden, Prism, Aster, Koi, Stacked, Monolith and Kindred ------------ */
const ICONS: [string, string][] = [['chat', 'Chat'], ['truck', 'Delivery'], ['gift', 'Gift'], ['star', 'Star'], ['return', 'Returns'], ['lock', 'Secure'], ['clock', 'Clock'], ['shield', 'Shield'], ['medal', 'Medal'], ['dollar', 'Price'], ['smile', 'Smile'], ['care', 'Caring hand'], ['stethoscope', 'Stethoscope'], ['wheelchair', 'Wheelchair'], ['pulse', 'Heartbeat'], ['house', 'House'], ['ambulance', 'Ambulance'], ['bed', 'Bed'], ['person', 'Person'], ['clipboard', 'Clipboard'], ['history', 'History'], ['rocket', 'Rocket'], ['layers', 'Layers'], ['palette', 'Palette'], ['chart', 'Chart'], ['zap', 'Lightning'], ['globe', 'Globe'], ['users', 'People'], ['monitor', 'Screen'], ['mobile', 'Phone'], ['settings', 'Settings'], ['idea', 'Idea'], ['pen', 'Pen'], ['briefcase', 'Briefcase'], ['camera', 'Camera'], ['code', 'Code'], ['megaphone', 'Megaphone'], ['target', 'Target'], ['flame', 'Flame'], ['cutlery', 'Cutlery'], ['calendar', 'Calendar'], ['phone', 'Telephone'], ['mail', 'Email'], ['pin', 'Map pin']];
const SOCIAL: [string, string][] = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['twitter', 'Twitter'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn']];
const pickIcon = (key: string, label: string, only?: string[]): Field => ({key, label, kind: 'choice', choices: ICONS, only});
const social = (only: string[]): Field => list('social', 'Social links', 'Link', [{key: 'icon', label: 'Network', kind: 'choice', choices: SOCIAL}, link('to', 'Address')], only, 6);
const SOCIALS: Item[] = [{icon: 'facebook', to: 'https://facebook.com'}, {icon: 'instagram', to: 'https://instagram.com'}, {icon: 'youtube', to: 'https://youtube.com'}, {icon: 'linkedin', to: 'https://linkedin.com'}];

/**
 * Adds styles to a block. `show` lists fields the new styles share with older ones, `hide` the
 * always-on fields they do not use, and `fields` whatever only they have.
 */
function extend(type: string, styles: [string, string, Family][], {show = {}, hide = {}, fields = [], defaults = {}}: {show?: Record<string, string>; hide?: Record<string, string>; fields?: Field[]; defaults?: Props}) {
  const d = SECTIONS.find(x => x.type === type)!;
  const before = d.styles.map(x => x.id);
  d.styles.push(...styles.map(([id, label, family]) => ({id, label, family})));
  const mine = styles.map(x => x[0]);
  const read = (v: string) => (v === '*' ? mine : v.split(' '));
  for (const [k, v] of Object.entries(show)) d.fields.find(f => f.key === k)!.only?.push(...read(v));
  for (const [k, v] of Object.entries(hide)) {
    const f = d.fields.find(x => x.key === k)!, out = read(v);
    f.only = [...before, ...mine].filter(x => !out.includes(x));
  }
  d.fields.push(...fields);
  Object.assign(d.defaults, defaults);
}
const grow = (type: string, key: string, ...fields: Field[]) => SECTIONS.find(x => x.type === type)!.fields.find(f => f.key === key)!.item!.push(...fields);

extend('header', [['strip', 'Coloured strip, line over the menu', 'Linden'], ['tint', 'Light bar with rounded button', 'Prism'], ['night', 'Clear bar over a dark photo', 'Aster'], ['brush', 'Menu either side of a script name', 'Koi'], ['diner', 'Black strip, badge and category bar', 'Stacked'], ['mono', 'Small capitals, centred', 'Monolith'], ['care', 'Phone number and square button', 'Kindred']], {
  show: {left: 'diner', cta: 'tint night care', ctaTo: 'tint night care', phone: 'strip diner care'}, fields: [social(['strip', 'diner']), t('hot', 'Tag on the first category', ['diner'])], defaults: {social: SOCIALS, hot: 'New'},
});
extend('hero', [['slides', 'Photo slider, centred words', 'Linden'], ['tint', 'Tinted, person and floating cards', 'Prism'], ['boardroom', 'Dark photo, capitals and a line', 'Aster'], ['lacquer', 'Dark slider, light serif', 'Koi'], ['combo', 'Bright slider with cut-outs', 'Stacked'], ['giant', 'Split giant word over a photo', 'Monolith'], ['caring', 'Cut-out on a colour panel', 'Kindred']], {
  show: {kicker: 'tint giant caring', text: 'tint giant caring', cta: 'tint caring', to: 'tint caring', cta2: 'tint giant caring', to2: 'tint giant caring', image: 'giant', image2: 'giant', object: 'tint caring', badges: 'tint caring'},
  hide: {title: 'slides boardroom lacquer combo'},
  fields: [list('items', 'Slides', 'Slide', [t('kicker', 'Small line'), long('title', 'Headline'), long('text', 'Text'), t('cta', 'Button'), link('to', 'Button goes to'), t('cta2', 'Second button'), link('to2', 'Second button goes to'), img('image', 'Picture')], ['slides', 'boardroom', 'lacquer', 'combo'], 6), t('floating', 'Floating card, figure', ['caring', 'tint']), t('floatingText', 'Floating card, label', ['caring', 'tint'])],
  defaults: {floating: '1,240', floatingText: 'happy customers', items: [{kicker: 'New this season', title: 'Your headline here', text: 'One line that says who this is for.', cta: 'Shop now', to: 'shop', cta2: '', to2: '', image: 'media:lin-hero'}, {kicker: 'Just in', title: 'A second slide', text: 'Add as many as you need, or keep just one.', cta: 'See more', to: 'shop', cta2: '', to2: '', image: 'media:lin-hero3'}]},
});
extend('products', [['centre', 'Classic grid, centred names', 'Linden'], ['raised', 'Raised rounded cards', 'Prism'], ['dotted', 'Two-column menu, no pictures', 'Koi'], ['combo', 'Round pictures, big prices', 'Stacked']], {
  show: {text: '*', cta: '*', to: '*', filters: 'centre raised combo'}, fields: [t('kicker', 'Small line', ['centre', 'raised', 'dotted', 'combo'])], defaults: {kicker: ''},
});
extend('tiles', [['works', 'Recent work, colour on hover', 'Linden'], ['people', 'People in coloured rings', 'Prism'], ['folio', 'Portfolio with captions', 'Aster'], ['quad', 'Four dark photos, big names', 'Koi'], ['puzzle', 'Puzzle of photos', 'Koi'], ['rounds', 'Row of cut-out categories', 'Stacked'], ['promos', 'Three deals with cut-outs', 'Stacked'], ['reel', 'Large work, left and right', 'Monolith']], {
  show: {text: 'works people folio puzzle rounds reel'}, fields: [t('kicker', 'Small line', ['works', 'people', 'folio', 'puzzle', 'rounds', 'reel'])], defaults: {kicker: ''},
});
extend('media', [['collage', 'Overlapping photos beside words', 'Prism'], ['panel', 'Half photo, half dark panel', 'Koi'], ['layered', 'Photo on a pale block, with ticks', 'Kindred'], ['reasons', 'Boxed reasons beside a tall photo', 'Kindred'], ['video', 'Wide picture with a play button', 'Kindred']], {
  show: {text: '*', kicker: '*', cta: 'collage panel layered', to: 'collage panel layered video', flip: 'collage panel layered reasons'},
  fields: [img('image', 'Photo', ['collage', 'panel', 'layered', 'reasons', 'video']), img('image2', 'Second photo', ['collage']), img('image3', 'Third photo', ['collage']), t('floating', 'Card on the photo, title', ['layered', 'reasons']), t('floatingText', 'Card on the photo, text', ['layered', 'reasons'])],
  hide: {items: 'panel video'}, defaults: {image: 'media:kin-about', image2: 'media:pri-n2', image3: 'media:pri-n3', floating: '', floatingText: ''},
});
grow('media', 'items', pickIcon('icon', 'Icon (boxed reasons)'));
extend('logos', [['labelled', 'Grey row with a caption', 'Monolith'], ['roll', 'Huge words rolling past', 'Monolith']], {show: {title: 'labelled'}});
extend('statement', [['promo', 'Call to action with a coloured edge', 'Linden'], ['glow', 'Gradient card', 'Prism'], ['dash', 'Heading after a short line', 'Aster'], ['intro', 'Large centred heading, lots of space', 'Koi'], ['band', 'Dark photo band', 'Koi'], ['round', 'Big text and a round button', 'Monolith'], ['finale', 'Giant closing line', 'Monolith'], ['callbox', 'Solid box with arcs', 'Kindred']], {
  show: {text: '*', cta: '*', to: '*', image: 'band round'}, fields: [t('kicker', 'Small line', ['glow', 'dash', 'intro', 'band', 'round', 'finale', 'callbox'])], defaults: {kicker: ''},
});
extend('journal', [['dated', 'Date boxes', 'Linden'], ['raised', 'Raised rounded cards', 'Prism'], ['trio', 'Three with centred words', 'Koi'], ['minimal', 'Plain, category above', 'Aster'], ['outlined', 'Outlined cards, read more', 'Kindred']], {
  fields: [t('kicker', 'Small line', ['dated', 'raised', 'trio', 'minimal', 'outlined'])], defaults: {kicker: ''},
});
grow('journal', 'items', t('text', 'Summary'), t('tag', 'Category'));
extend('perks', [['rounds', 'Icon columns', 'Linden'], ['raised', 'Raised cards', 'Prism'], ['airy', 'Icons on the left, lots of space', 'Aster'], ['rows', 'Numbered service list', 'Monolith'], ['steps', 'Numbered steps', 'Monolith'], ['band', 'Solid band, square icons', 'Kindred'], ['outline', 'Outlined service cards', 'Kindred']], {
  show: {title: 'rounds raised airy rows steps outline'}, fields: [t('kicker', 'Small line', ['rounds', 'raised', 'airy', 'rows', 'steps', 'outline']), long('intro', 'Intro', ['rounds', 'raised', 'airy', 'rows', 'steps', 'outline'])], defaults: {kicker: '', intro: ''},
});
grow('perks', 'items', t('cta', 'Link text'), link('to', 'Link goes to'));
SECTIONS.find(x => x.type === 'perks')!.fields.find(f => f.key === 'items')!.item!.find(f => f.key === 'icon')!.choices = ICONS;
SECTIONS.find(x => x.type === 'perks')!.fields.find(f => f.key === 'items')!.item!.find(f => f.key === 'note')!.label = 'Detail';
SECTIONS.find(x => x.type === 'perks')!.fields.find(f => f.key === 'items')!.max = 9;
extend('stats', [['boxed', 'Outlined counters', 'Linden'], ['soft', 'Gradient figures', 'Prism'], ['ruled', 'Four with thin dividers', 'Kindred']], {});
extend('quotes', [['speech', 'Speech bubbles', 'Linden'], ['raised', 'Raised cards with stars', 'Prism'], ['large', 'Large words, one at a time', 'Monolith'], ['portrait', 'Words beside a square portrait', 'Kindred']], {
  fields: [t('kicker', 'Small line', ['speech', 'raised', 'large', 'portrait'])], defaults: {kicker: ''},
});
extend('booking', [['contact', 'Details left, form card right', 'Kindred']], {
  hide: {image: 'contact'}, fields: [t('kicker', 'Small line', ['contact']), t('phone', 'Phone', ['contact']), t('email', 'Email', ['contact']), t('foot', 'Last line', ['contact'])], defaults: {kicker: 'Contact', phone: '', email: 'hello@example.com', foot: ''},
});
extend('footer', [['widgets', 'Dark, four columns and a bottom bar', 'Linden'], ['pale', 'Pale, rounded top', 'Prism'], ['line', 'White with one thin line', 'Aster'], ['dusk', 'Dark, centred', 'Koi'], ['bistro', 'Black with a bright edge', 'Stacked'], ['grand', 'Black, huge email line', 'Monolith'], ['night', 'Near black, socials and columns', 'Kindred']], {
  show: {call: 'grand', email: 'widgets night grand dusk'}, fields: [social(['widgets', 'pale', 'line', 'dusk', 'bistro', 'grand', 'night']), t('phone', 'Phone', ['widgets', 'night', 'dusk', 'bistro']), t('address', 'Address', ['widgets', 'night', 'dusk', 'bistro'])], defaults: {social: SOCIALS, phone: '', address: ''},
});
SECTIONS.splice(SECTIONS.findIndex(x => x.type === 'quotes'), 0, {
  type: 'pricing', label: 'Pricing', hint: 'Plans or packages side by side',
  styles: [{id: 'plans', label: 'Rounded plans, one raised', family: 'Prism'}, {id: 'columns', label: 'Classic price columns', family: 'Linden'}, {id: 'duo', label: 'Two plain plans', family: 'Monolith'}],
  fields: [t('kicker', 'Small line'), t('title', 'Heading'), long('text', 'Intro'), list('items', 'Plans', 'Plan', [t('title', 'Name'), t('price', 'Price'), t('per', 'After the price'), t('tag', 'Tag (marks the raised plan)'), {key: 'text', label: 'What is included, one per line', kind: 'long'}, t('cta', 'Button'), link('to', 'Goes to')], undefined, 4)],
  defaults: {kicker: 'Pricing', title: 'Simple plans', text: 'Change or stop whenever you like.', items: [{title: 'Starter', price: '$19', per: 'a month', tag: '', text: 'One project\nEmail help\nMonthly report', cta: 'Choose Starter', to: 'shop'}, {title: 'Studio', price: '$49', per: 'a month', tag: 'Most chosen', text: 'Five projects\nSame-day help\nWeekly report', cta: 'Choose Studio', to: 'shop'}, {title: 'Company', price: '$99', per: 'a month', tag: '', text: 'No project limit\nA named contact\nLive dashboard', cta: 'Choose Company', to: 'shop'}]},
});

/* ---- Second set for Linden, and Spectrum ---------------------------------- */
extend('header', [['classic', 'White bar, first link in colour', 'Linden'], ['twoline', 'Thin info line over a white bar', 'Spectrum']], {show: {phone: 'twoline', cta: 'twoline', ctaTo: 'twoline', social: 'twoline'}, fields: [t('info', 'Info line', ['twoline'])], defaults: {info: ''}});
extend('hero', [['arch', 'Dark photo, curved lower edge', 'Linden'], ['spectrum', 'Gradient over a photo, waves', 'Spectrum']], {
  show: {title: '*', kicker: '*', text: '*', cta: '*', to: '*', cta2: '*', to2: '*', image: '*', floating: 'spectrum'},
});
extend('products', [['showcase', 'Pale raised cards, heading at the side', 'Spectrum']], {show: {text: '*', cta: '*', to: '*', filters: '*'}});
extend('tiles', [['team', 'Three people with a few words', 'Linden']], {show: {text: '*'}, fields: [social(['team'])], defaults: {social: SOCIALS}});
extend('media', [['tinted', 'Pale card, photo on the right', 'Linden'], ['halves', 'Full-width halves', 'Linden'], ['heart', 'Icon and centred words beside a photo', 'Linden'], ['framed', 'Framed photo on a dark photo', 'Linden'], ['mosaic', 'Three pictures and a list', 'Spectrum'], ['slant', 'Dark, slanted colour stripes, tablet', 'Spectrum']], {
  show: {text: '*', kicker: '*', cta: '*', to: '*', flip: 'tinted halves heart framed', image: '*', image2: 'framed mosaic', image3: 'mosaic', items: 'mosaic slant'},
  fields: [t('lead', 'Heading beside the photo', ['heart', 'mosaic']), long('text2', 'Words beside the photo', ['heart', 'mosaic']), pickIcon('icon', 'Icon', ['heart'])], defaults: {lead: '', text2: '', icon: 'care'},
});
extend('statement', [['join', 'Photo band with a button', 'Linden'], ['duet', 'Coloured half, black half', 'Linden'], ['bar', 'One-line coloured link', 'Linden'], ['figure', 'Gradient band, big number and picture', 'Spectrum'], ['invite', 'Quiet line with a bright button', 'Spectrum']], {
  show: {text: 'join duet figure invite', cta: '*', to: '*', image: 'join duet figure'},
  fields: [t('lead', 'Heading in the coloured half', ['duet']), long('text2', 'Words in the black half', ['duet']), t('number', 'Big number', ['figure'])], defaults: {lead: '', text2: '', number: ''},
});
grow('stats', 'items', pickIcon('icon', 'Icon (figures under icons)'));
extend('stats', [['icons', 'Figures under small icons', 'Spectrum'], ['bars', 'Gradient progress bars, dark', 'Spectrum']], {fields: [long('text', 'Intro', ['bars'])], defaults: {text: ''}});
extend('perks', [['discs', 'Icon circles under a fine line', 'Linden'], ['gems', 'Two-tone icons, left aligned', 'Spectrum'], ['dusk', 'Dark, two columns', 'Spectrum']], {show: {title: 'discs dusk', kicker: 'dusk', intro: 'discs'}});
extend('pricing', [['curve', 'Dark with a wave, words on the left', 'Spectrum']], {fields: [t('lead', 'Heading beside the plans', ['curve']), long('text2', 'Words beside the plans', ['curve'])], defaults: {lead: '', text2: ''}});
extend('journal', [['latest', 'Heading and link on one line', 'Linden'], ['topics', 'Pale slope, raised cards', 'Spectrum']], {fields: [long('text', 'Intro', ['topics']), t('cta', 'Link text', ['latest', 'topics']), link('to', 'Link goes to', ['latest', 'topics'])], defaults: {text: '', cta: 'View all', to: 'home'}});
extend('footer', [['charcoal', 'Charcoal, contact buttons and links', 'Linden'], ['card', 'White with a picture card', 'Spectrum']], {
  show: {email: 'charcoal', phone: 'charcoal', social: '*'}, fields: [img('image', 'Card picture', ['card']), t('cta', 'Card link', ['card']), link('to', 'Card link goes to', ['card'])], defaults: {image: 'media:spe-orbs', cta: 'Start today', to: 'shop'},
});

/* ---- Showreel ------------------------------------------------------------- */
function film(type: string, styles: [string, string][], more: Parameters<typeof extend>[2] & {presets?: Record<string, Props>} = {}) {
  extend(type, styles.map(([id, label]) => [id, label, 'Showreel']), more);
  const d = SECTIONS.find(x => x.type === type)!;
  d.presets = {...d.presets, ...more.presets};
}
const shot = (image: string, title: string, text = '', color = '', ink = '', cta = ''): Item => ({image: `media:${image}`, title, text, color, ink, cta, to: 'shop'});
const FLOOD = [shot('cut-whale', 'Whale', 'Stained ash, 18 cm', '#7cc7ff', '#173a86', 'Shop'), shot('cut-fish', 'Fish', 'Two layers of colour', '#ffc533', '#d8402c', 'Shop'), shot('cut-crocodile', 'Croc', 'Grins at everyone', '#ff9fc4', '#8f1d4f', 'Shop')];
const LAYERS: Item[] = [{title: 'Milk bun', text: 'Toasted in butter', at: '33'}, {title: 'Salad', text: 'Cut this morning', at: '52'}, {title: 'Red onion', text: 'Thick, and raw', at: '64'}, {title: 'Patty', text: 'Smashed to order', at: '85'}, {title: 'Heel', text: 'Soaks up the rest', at: '100'}];
film('header', [['capsule', 'Floating capsule with a sliding highlight']], {show: {cta: '*', ctaTo: '*'}});
film('hero', [['door', 'Walk through a doorway'], ['flood', 'Colour floods, one cut-out at a time'], ['wheel', 'Plates on a giant wheel'], ['apart', 'Product that comes apart in layers'], ['through', 'Fly through your name'], ['wall', 'Tilted wall of photos that lands flat'], ['reel', 'Title sequence, then a swinging product']], {
  show: {kicker: 'door wheel through wall reel', text: 'door apart through wall reel', cta: 'door wheel apart through wall reel', to: 'door wheel apart through wall reel', cta2: 'door apart through wall reel', to2: 'door apart through wall reel', image: 'door through', object: 'apart reel'},
  hide: {title: 'flood wheel'},
  fields: [
    {key: 'shape', label: 'Shape of the opening', kind: 'choice', only: ['door'], choices: [['arch', 'Arched door'], ['round', 'Circle'], ['pill', 'Tall window'], ['square', 'Plain door'], ['cross', 'Big X']]},
    t('inside', 'Headline once inside', ['door', 'through', 'wall']),
    list('frames', 'Scenes', 'Scene', [t('title', 'Word'), long('text', 'Text'), img('image', 'Picture'), {key: 'color', label: 'Background', kind: 'color'}, {key: 'ink', label: 'Word colour', kind: 'color'}, t('cta', 'Button'), link('to', 'Goes to')], ['flood', 'wheel', 'wall', 'reel'], 12),
    list('layers', 'Layers, top to bottom', 'Layer', [t('title', 'Name'), t('text', 'Detail'), t('at', 'Ends this far down the picture (1 to 100)')], ['apart'], 7),
    t('stamp', 'Price sticker', ['apart']), {key: 'plate', label: 'Draw a white plate under each picture', kind: 'toggle', only: ['wheel']},
  ],
  defaults: {shape: 'arch', inside: 'Come on in.', stamp: '', plate: true, layers: LAYERS, frames: FLOOD},
  presets: {
    door: {kicker: '', title: 'Come on in', text: 'Scroll to walk through the door.', image: 'media:sup-room', inside: 'There is a table free', cta: 'Book a table', cta2: ''},
    
    wheel: {kicker: 'On the menu', cta: 'See the menu', frames: [shot('cut-steak', 'Rib of beef', 'For two, 110'), shot('cut-gemelli', 'Gemelli', 'Tomato and basil, 27'), shot('cut-clams', 'Clams', 'Peas and shallot, 24'), shot('cut-tiramisu', 'Tiramisu', 'From the dish, 16')]},
    apart: {title: 'Stacked', text: 'Everything in it, and why.', object: 'media:cut-burger', stamp: '$18', cta: 'Order now', cta2: ''},
    through: {kicker: '', title: 'Aster', text: 'Scroll to fly through.', image: 'media:ast-hero', inside: 'This is the room', cta: 'Meet the team', cta2: ''},
    wall: {kicker: 'Selected work', title: 'Rooms you can live in', text: '', cta: 'See the work', cta2: '', inside: 'Twelve years of rooms', frames: ['sunroom', 'lounge-art', 'iris-chair', 'room-white', 'chairs-teal', 'iris-ceramic', 'studio-plans', 'mug-plinth'].map(x => shot(x, ''))},
    reel: {kicker: 'New', title: 'Made to be carried', text: 'Cut and stitched in small runs.', object: 'media:cut-bag-tan', cta: 'Shop the bags', cta2: '', frames: [shot('bag-tan', 'Cut'), shot('cut-bag-clay', '', '', '#f7c9a9'), shot('', 'Stitched', '', '#3a160b', '#ffb48a'), shot('bag-terracotta', 'Carried')]},
  },
});
film('products', [['stage', 'Big picker, one product at a time'], ['pop', 'Colour cards with a button that opens']], {
  show: {text: 'pop', cta: 'pop', to: 'pop', filters: 'pop'}, presets: {stage: {title: 'Pick one', limit: 5}},
});
film('tiles', [['deck', 'Cards that stack as you scroll'], ['slats', 'Slats that open'], ['slide', 'Wall of work that slides sideways']], {show: {text: '*'}});
grow('tiles', 'items', {key: 'color', label: 'Card colour (stacking cards)', kind: 'color'}, {key: 'ink', label: 'Card text colour (stacking cards)', kind: 'color'});
film('media', [['chapters', 'Pinned chapters, photo beside words']]);
film('logos', [['bands', 'Two crossing bands of words']]);
film('statement', [['curtain', 'Headline that opens like a curtain'], ['ink', 'Paragraph that fills with colour']], {
  show: {text: '*', cta: '*', to: '*', image: '*', image2: 'ink'},
  presets: {curtain: {title: 'Open late', text: 'Every night but Monday.', image: 'media:dining-room', cta: ''}, ink: {title: 'We make a few things, by hand, and we keep making them until they are right.', text: '', image: 'media:cut-fish', image2: 'media:cut-whale'}},
});
film('perks', [['path', 'Steps along a drawn line']], {show: {title: '*', intro: '*'}, presets: {path: {title: 'How it works', items: [{text: 'Tell us what you need', note: 'A short call is enough to start.', icon: 'chat'}, {text: 'We plan it together', note: 'You see every step before it happens.', icon: 'clipboard'}, {text: 'It arrives', note: 'On the day we said it would.', icon: 'truck'}]}}});
film('stats', [['wave', 'Counter over a moving sea of dots']]);
film('quotes', [['lean', 'Leaning cards to flick through']]);
film('newsletter', [['morph', 'Envelope that opens into the form']]);
film('booking', [['ticket', 'Form on a torn ticket']]);
film('footer', [['big', 'Name as wide as the page, letters rising']]);
