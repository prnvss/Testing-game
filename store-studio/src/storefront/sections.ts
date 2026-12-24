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
export interface SectionDef {type: string; label: string; hint: string; styles: Style[]; fields: Field[]; defaults: Props}

export type Family = 'Dune' | 'Parade' | 'Courtside' | 'Ribbon' | 'Halo' | 'Iris' | 'Cirrus' | 'Avenue' | 'Playhouse' | 'Supper' | 'Haven' | 'Marlow';
export const FAMILIES: Record<Family, string> = {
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
};
export const ENTRANCES: [string, string][] = [['', 'Match the style'], ['none', 'None'], ['rise', 'Rise up'], ['fade', 'Fade in'], ['mask', 'Uncover'], ['slide', 'Slide in'], ['zoom', 'Zoom in'], ['blur', 'Come into focus'], ['pop', 'Pop'], ['tilt', 'Tip upright'], ['letters', 'Letters rise']];
/** Blocks that play as you scroll through them. */
export const SCENES = new Set(['hero-dive', 'hero-drift', 'hero-plate', 'statement-words', 'statement-sideways', 'statement-peel', 'statement-steps', 'media-grow', 'media-device']);
