import {newProduct, uid, type Design, type Item, type Look, type Product, type Props, type Section} from './model';
import {defOf} from './storefront/sections';

const m = (n: string) => `media:${n}`;
const s = (type: string, variant: string, props: Props = {}, extra: Partial<Section> = {}): Section => ({
  id: uid(), type, variant, props: {...structuredClone(defOf(type)!.defaults), ...props}, ...extra,
});
const links = (...l: string[]): Item[] => l.map(x => {
  const [label, to = 'shop'] = x.split('>');
  return {label, to};
});
const foot = (...l: string[]): Item[] => l.map(x => {
  const [group, label, to = 'home'] = x.split('>');
  return {group, label, to};
});
const p = (name: string, category: string, price: number, image: string, more: Partial<Product> = {}) => newProduct({name, category, price, image: m(image), ...more});

const LOOKS: Record<string, Look> = {
  dune: {bg: '#ffffff', surface: '#f2f1ed', text: '#67635b', muted: '#7a766e', line: '#a9a59c', accent: '#67635b', onAccent: '#ffffff', display: 'oxanium', body: 'instrument', radius: 12, button: 'pill', caps: false},
  parade: {bg: '#ffffff', surface: '#f6f6f6', text: '#0b0b0b', muted: '#626262', line: '#d9d9d9', accent: '#0b0b0b', onAccent: '#ffffff', display: 'outfit', body: 'outfit', radius: 0, button: 'square', caps: false},
  courtside: {bg: '#ffffff', surface: '#f0f0f0', text: '#050505', muted: '#5c5c5c', line: '#cfcfcf', accent: '#050505', onAccent: '#ffffff', display: 'anton', body: 'archivo', radius: 0, button: 'square', caps: true},
  ribbon: {bg: '#ffffff', surface: '#f6f9fc', text: '#0a1b33', muted: '#64748d', line: '#e3e8f0', accent: '#533afd', onAccent: '#ffffff', display: 'instrument', body: 'instrument', radius: 6, button: 'soft', caps: false},
  halo: {bg: '#ffffff', surface: '#f5f5f7', text: '#1d1d1f', muted: '#6e6e73', line: '#d2d2d7', accent: '#0071e3', onAccent: '#ffffff', display: 'inter', body: 'inter', radius: 28, button: 'pill', caps: false},
  remix: {bg: '#fbf6ee', surface: '#f1e6d6', text: '#33150f', muted: '#7c5a4d', line: '#d8c3ac', accent: '#c8371d', onAccent: '#fff8ef', display: 'newsreader', body: 'outfit', radius: 18, button: 'pill', caps: false},
};

const skincare = () => [
  p('The Barrier Cream', 'Skin', 48, 'tube-white', {word: 'restore', tagline: 'Peptide moisturiser', badge: 'only here', rating: 4.8, reviews: 412, description: 'A dense, fast-sinking cream for skin that feels tight by lunchtime.\n\n50 ml. Fragrance free.'}),
  p('The Clear Serum', 'Skin', 56, 'serum-dropper', {word: 'glaze', tagline: 'Hydrating daily serum', rating: 4.7, reviews: 288, badge: 'unscented', description: 'Three weights of hyaluronic acid with a glassy finish that sits well under sunscreen.'}),
  p('Pocket Balm', 'Lip + cheek', 32, 'jar-peach', {word: 'melt', tagline: 'Lip and cheek balm', rating: 4.9, reviews: 903, options: ['Peach', 'Rose', 'Clear'], description: 'One pot for lips, cheeks and the dry bit beside your nose.'}),
  p('Lip Tint', 'Lip + cheek', 29, 'gloss-pink', {word: 'tint', tagline: 'Sheer, cushiony colour', badge: 'new', rating: 4.6, reviews: 151, options: ['Guava', 'Fig', 'Toast']}),
  p('The Wash Duo', 'Sets', 74, 'pump-duo', {word: 'the duo', tagline: 'Cleanser and body lotion', badge: 'only here', rating: 4.8, reviews: 97}),
  p('Overnight Mask', 'Skin', 64, 'jar-stone', {word: 'rest', tagline: 'Leave-on repair mask', rating: 4.7, reviews: 204}),
  p('Pressed Glow', 'Lip + cheek', 44, 'compact-rose', {word: 'highlight', tagline: 'Multipurpose luminiser', rating: 4.5, reviews: 86}),
  p('The Travel Pair', 'Sets', 39, 'tubes-clear', {word: 'to go', tagline: 'Two carry-on sizes', badge: 'travel', rating: 4.8, reviews: 133}),
];
const beauty = () => [
  p('Heat Signature Lipstick', 'Makeup', 42, 'lipstick-orange', {brand: 'Marigold', rating: 4.7, reviews: 355, badge: 'Satin finish', tagline: 'Bold colour that will not budge', options: ['Ember', 'Paprika', 'Brick']}),
  p('Cloud Milk Body Lotion', 'Body', 34, 'lotion-orange', {brand: 'Sunday Bath', rating: 4.6, reviews: 137, tagline: 'Light, quick, faintly citrus'}),
  p('Loud Lash Mascara', 'Makeup', 36, 'mascara-magenta', {brand: 'Marigold', rating: 4.8, reviews: 470, badge: 'Exclusive', tagline: 'Length without the clumps'}),
  p('Desert Quad Eyeshadow', 'Makeup', 58, 'palettes-sand', {brand: 'Oda', rating: 4.8, reviews: 244, tagline: 'Four shades that always agree', options: ['Dusk', 'Clay', 'Orchid']}),
  p('No. 7 Eau de Parfum', 'Fragrance', 168, 'perfume-silk', {brand: 'Atelier Fen', rating: 4.9, reviews: 1852, badge: 'Scent sample', tagline: 'Iris, cedar, warm paper'}),
  p('Little Attars Set', 'Fragrance', 72, 'attar-duo', {brand: 'Atelier Fen', rating: 4.5, reviews: 91, tagline: 'Two oils to layer or keep apart'}),
  p('Rose Gold Lip Quartet', 'Gifts', 88, 'lipstick-rosegold', {brand: 'Oda', rating: 4.7, reviews: 302, compareAt: 110, tagline: 'Four bestsellers, one box'}),
  p('Soft Focus Brush Duo', 'Tools', 46, 'brush-duo', {brand: 'Sunday Bath', rating: 4.6, reviews: 218, tagline: 'For powder and for precision'}),
  p('Morning Trio Drops', 'Skincare', 94, 'droppers-trio', {brand: 'Fieldwork', rating: 4.8, reviews: 529, badge: 'Refillable', tagline: 'Vitamin C, niacinamide, squalane'}),
];
const street = () => [
  p('Heavyweight Box Tee', 'Tees', 69.99, 'tee-black', {brand: 'NIGHTBUS', options: ['S', 'M', 'L', 'XL'], tagline: '280 gsm, dropped shoulder'}),
  p('Vintage Wash Sweatshirt', 'Hoodies', 119.95, 'sweatshirt', {brand: 'LOWTIDE', options: ['S', 'M', 'L', 'XL'], tagline: 'Garment dyed'}),
  p('Patent Court Low', 'Footwear', 190, 'sneaker-red', {brand: 'ROOK', badge: 'Low stock', options: ['US 7', 'US 8', 'US 9', 'US 10', 'US 11']}),
  p('Vintage Wash Shorts', 'Shorts', 89.95, 'shorts', {brand: 'LOWTIDE', options: ['S', 'M', 'L', 'XL'], compareAt: 110}),
  p('Midnight Curve Cap', 'Headwear', 49.99, 'cap-headphones', {brand: 'NIGHTBUS'}),
  p('Clear Frame Shades', 'Accessories', 59.99, 'sunnies-clear', {brand: 'ROOK', soldOut: true}),
  p('Bone Box Tee', 'Tees', 69.99, 'tee-white', {brand: 'NIGHTBUS', options: ['S', 'M', 'L', 'XL']}),
  p('Track Sweatpants', 'Hoodies', 109.95, 'sweatpants', {brand: 'LOWTIDE', options: ['S', 'M', 'L', 'XL']}),
];
const goods = () => [
  p('Carry Tote', 'Bags', 240, 'bag-tan', {brand: 'Fold', tagline: 'Full-grain leather, one long seam', rating: 4.8, reviews: 212}),
  p('Studio Mug, pair', 'Home', 38, 'mugs-white', {brand: 'Fold', tagline: 'Stoneware, 330 ml', rating: 4.7, reviews: 540}),
  p('Loop Speaker', 'Tech', 129, 'speaker-yellow', {brand: 'Fold', tagline: 'Twelve hours, any weather', rating: 4.6, reviews: 318, badge: 'New'}),
  p('Hex Sunglasses', 'Accessories', 145, 'sunnies-hex', {brand: 'Fold', tagline: 'Gradient lens, thin rim', rating: 4.5, reviews: 88}),
  p('Terracotta Mini', 'Bags', 185, 'bag-terracotta', {brand: 'Fold', tagline: 'Small, structured, surprisingly roomy', rating: 4.9, reviews: 126}),
  p('Ember Mug', 'Home', 24, 'mug-orange', {brand: 'Fold', tagline: 'Ribbed, glazed, bright', rating: 4.7, reviews: 77}),
];
const tech = () => [
  p('Arc Headphones', 'Listen', 549, 'headphones-hand', {tagline: 'Forty hours of quiet.', badge: 'New', options: ['Silver', 'Graphite'], description: 'Aluminium cups, a woven headband and noise cancelling that adapts to the room.'}),
  p('Arc Lite', 'Listen', 299, 'headphones-orange', {tagline: 'Lighter, brighter, still quiet.', options: ['Citrus', 'White']}),
  p('Room One', 'Speakers', 249, 'speaker-grey', {tagline: 'Small speaker, big room.'}),
  p('Room Go', 'Speakers', 129, 'speaker-yellow', {tagline: 'Clip it on and leave.', badge: 'Waterproof'}),
  p('Travel Shell', 'Accessories', 89, 'bag-charcoal', {tagline: 'A soft place for hard things.'}),
  p('Desk Mug', 'Accessories', 24, 'mug-plinth', {tagline: 'The best accessory we make.'}),
];

export interface Template {id: string; name: string; blurb: string; suits: string; make: () => Design}
const design = (template: string, name: string, products: Product[], sections: Section[]): Design => ({v: 1, name, template, currency: 'AUD', look: {...LOOKS[template]}, products, sections});

export const TEMPLATES: Template[] = [
  {
    id: 'dune', name: 'Dune', blurb: 'Warm greys, rounded panels, one big word per product.', suits: 'Skincare, wellness, small ranges',
    make: () => design('dune', 'dune', skincare(), [
      s('announcement', 'pill', {items: [{text: 'Free AU shipping on orders over $75', cta: '', to: 'shop'}]}),
      s('header', 'soft', {logo: 'dune', links: links('Shop', 'Sets>shop:Sets', 'About>home')}),
      s('hero', 'rounded', {title: 'One of EVERYTHING really good.', image: m('cream-soft')}),
      s('products', 'words', {title: '', image: m('portrait-sponge'), promo: 'Soft + GLOWY.', promoCta: 'The everyday edit', limit: 8}),
      s('newsletter', 'inline', {title: 'join the list', text: 'Tips, early access and the occasional good secret.'}),
      s('footer', 'wordmark', {wordmark: 'dune', note: 'The short way to calm skin. Made in small batches and sent out twice a week.', legal: '© dune', links: foot('Navigate>Shop>shop', 'Navigate>Sets>shop:Sets', 'Social>Instagram>https://instagram.com', 'Social>TikTok>https://tiktok.com', 'Support>Contact', 'Support>Shipping')}),
    ]),
  },
  {
    id: 'parade', name: 'Parade', blurb: 'A bright beauty hall with editorial rails and a journal.', suits: 'Beauty, gifts, many brands',
    make: () => design('parade', 'Parade', beauty(), [
      s('announcement', 'center', {items: [{text: 'Gifting starts now!', cta: 'Shop now', to: 'shop:Gifts'}, {text: 'Same-day delivery in metro areas', cta: 'Check yours', to: 'shop'}]}),
      s('header', 'department', {logo: 'Parade', search: 'Search 80+ beauty brands', left: links('Services', 'The Memo>home', 'Stores>home'), links: links('Brands', 'Gifts>shop:Gifts', 'Makeup>shop:Makeup', 'Skincare>shop:Skincare', 'Fragrance>shop:Fragrance', 'Body>shop:Body', 'Tools>shop:Tools')}),
      s('hero', 'poster', {title: 'The final call!', text: 'Colour, scent and small luxuries, wrapped and out the door before midnight.', cta: 'Shop gifts', to: 'shop:Gifts', image: m('gloss-flatlay')}),
      s('products', 'editorial', {title: 'Ready, set, party', text: 'Say yes to the beauty essentials that always make an entrance.', cta: 'Shop the edit', limit: 9}),
      s('tiles', 'captioned', {title: '', items: [{image: m('gift-red'), title: 'The most splendid', text: 'Upgrade their top shelf (or yours) from the very, very nice list.', cta: 'Shop now', to: 'shop:Gifts', tag: ''}, {image: m('perfume-amber'), title: 'Scent to impress', text: 'Head-turning fragrance for a long evening.', cta: 'Shop now', to: 'shop:Fragrance', tag: ''}]}),
      s('tiles', 'edge', {title: 'Beauty to celebrate', items: [['lotion-orange', 'Bath, but louder', 'Body'], ['portrait-magenta', 'Faces of the season', 'Makeup'], ['palette-pink', 'Colour theory', 'Makeup'], ['lipstick-trio', 'Three-lipstick rule', 'Makeup']].map(([i, title, c]) => ({image: m(i), title, text: '', cta: '', to: `shop:${c}`, tag: ''}))}),
      s('journal', 'memo', {title: 'Parade Memo'}),
      s('tiles', 'split', {title: '', items: [{image: m('compact-hand'), title: 'Beauty in the palm of your hand', text: '', cta: 'Book a service', to: 'shop', tag: ''}, {image: m('swatches'), title: 'One card, thousands of choices', text: '', cta: 'Browse gift cards', to: 'shop:Gifts', tag: ''}]}),
      s('perks', 'line'),
      s('footer', 'quiet', {wordmark: 'Parade', legal: '© Parade', note: 'Prices in AUD, GST included.', links: foot('Shop>New>shop', 'Shop>Gifts>shop:Gifts', 'Help>Contact', 'Help>Returns', 'About>Our stores', 'About>Careers')}),
    ]),
  },
  {
    id: 'courtside', name: 'Courtside', blurb: 'Black, white and ruled. Heavy type and quick add everywhere.', suits: 'Streetwear, footwear, drops',
    make: () => design('courtside', 'COURTSIDE', street(), [
      s('announcement', 'ticker', {items: [{text: 'Free standard shipping on orders +$75', cta: '', to: 'shop'}, {text: 'Sale refresh | Up to 70% off', cta: 'Shop now', to: 'shop'}, {text: 'New drop every Friday, 10am', cta: '', to: 'shop'}], links: links('Shop the look', 'Student offers', 'Find a store>home', 'Gift cards')}),
      s('header', 'street', {logo: 'Courtside', search: 'Search', links: links('New', 'Tees>shop:Tees', 'Hoodies>shop:Hoodies', 'Footwear>shop:Footwear', 'Headwear>shop:Headwear', 'Best sellers', 'Sale')}),
      s('hero', 'triptych', {kicker: 'nightbus', title: 'Summer II', cta: 'Shop now', image: m('street-jacket'), image2: m('street-yellow'), image3: m('street-leather')}),
      s('products', 'ruled', {title: 'Shop by category', cta: 'Shop all new arrivals', limit: 8}),
      s('tiles', 'ruled', {title: '', items: [['tee-white-model', 'Tees', 'Tees'], ['rack-coats', 'Outerwear', 'Hoodies'], ['cap-headphones', 'Headwear', 'Headwear'], ['studio-suit', 'Tailored', 'Hoodies']].map(([i, title, c]) => ({image: m(i), title, text: '', cta: 'Shop now', to: `shop:${c}`, tag: ''}))}),
      s('products', 'lookbook', {title: 'Lowtide summer', cta: 'Shop the range', image: m('street-yellow'), limit: 4}),
      s('tiles', 'rail', {title: 'Brands', cta: 'Shop all', items: [['street-leather', 'nightbus'], ['portrait-purple', 'lowtide'], ['court-ball', 'rook'], ['cart-orange', 'half court'], ['couple-red', 'sundays']].map(([i, title]) => ({image: m(i), title, text: '', cta: '', to: 'shop', tag: ''}))}),
      s('perks', 'boxed', {items: [{text: 'Free returns, 60 days', icon: 'return'}, {text: 'Same-day dispatch', icon: 'truck'}, {text: 'Pay in four', icon: 'lock'}, {text: 'Members get first pick', icon: 'star'}]}),
      s('footer', 'columns', {wordmark: 'Courtside', legal: '© Courtside', note: 'Fresh stock weekly. See you Friday.', links: foot('Shop>New>shop', 'Shop>Footwear>shop:Footwear', 'Help>Track an order', 'Help>Returns', 'Follow>Instagram>https://instagram.com', 'Follow>TikTok>https://tiktok.com')}),
    ]),
  },
  {
    id: 'ribbon', name: 'Ribbon', blurb: 'A gradient sweep, two-tone type and a grid that explains.', suits: 'Design-led goods, subscriptions',
    make: () => design('ribbon', 'Fold', goods(), [
      s('header', 'saas', {logo: 'fold', cta: 'Shop now', links: links('Products', 'Bags>shop:Bags', 'Home>shop:Home', 'Tech>shop:Tech')}),
      s('hero', 'ribbon', {kicker: 'Objects made since 2019: 48,210', title: 'Everyday objects that earn their place.', text: 'Bags, cups and small machines, designed once and made to be repaired, from your first to your fiftieth.', cta: 'Start shopping', cta2: 'See the bags', to2: 'shop:Bags', palette: 'sunset'}),
      s('logos', 'marquee'),
      s('bento', 'ribbon', {title: 'A shop that does the hard parts.', text: 'Fast checkout, honest delivery times and rewards, designed to work on their own or together.', items: [{title: 'Check out in seconds, on any device', visual: 'checkout', size: '2', image: '', to: 'shop'}, {title: 'Rewards that add up', visual: 'member', size: '1', image: '', to: 'shop'}, {title: 'Reviews from real orders', visual: 'review', size: '1', image: '', to: 'shop'}, {title: 'Give a gift card', visual: 'card', size: '1', image: '', to: 'shop'}, {title: 'Tracked to your door, wherever that is', visual: 'globe', size: '1', image: '', to: 'shop'}, {title: 'The whole range at a glance', visual: 'orders', size: '3', image: '', to: 'shop'}]}),
      s('products', 'editorial', {title: 'The current range', text: 'Six things, each the only one of its kind we make.', cta: 'View all', limit: 6}),
      s('statement', 'twotone', {title: 'Built to be fixed.', text: 'Every part can be replaced, and we keep them in stock for ten years.', cta: 'Browse the range'}),
      s('footer', 'quiet', {wordmark: 'fold', legal: '© Fold', note: 'Designed in Adelaide.', links: foot('Products>Bags>shop:Bags', 'Products>Home>shop:Home', 'Company>About', 'Company>Repairs', 'Support>Contact', 'Support>Delivery')}),
    ]),
  },
  {
    id: 'halo', name: 'Halo', blurb: 'Oversized headlines, rounded stages, plenty of air.', suits: 'Tech, hero products, launches',
    make: () => design('halo', 'Halo', tech(), [
      s('header', 'slim', {logo: 'halo', links: links('Store', 'Listen>shop:Listen', 'Speakers>shop:Speakers', 'Accessories>shop:Accessories', 'Support>home')}),
      s('hero', 'devices', {kicker: 'Arc and Room', title: 'Introducing Arc. Truly quiet. Truly yours.', text: 'Arc is available in silver and graphite.', cta: 'Buy', to: 'shop:Listen', image: m('headphones-hand'), image2: m('portrait-sunnies'), image3: m('speaker-yellow'), image4: m('headphones-orange'), image5: m('court-ball')}),
      s('media', 'stage', {title: 'Explore what’s new.', items: [{title: 'Forty hours. One charge.', text: 'Enough for a week of commutes.', image: m('headphones-hand'), to: 'shop'}, {title: 'Room One fills the space, not the shelf.', text: '', image: m('speaker-grey'), to: 'shop'}, {title: 'Room Go goes.', text: 'Rain, sand and one very long beach day.', image: m('speaker-yellow'), to: 'shop'}]}, {bg: '#f5f5f7'}),
      s('media', 'cards', {title: 'Made for how you listen.', text: 'Tune the sound to the room, share it with a friend, or shut the world out completely.', items: [{title: 'Quiet when you need it.', text: 'Noise cancelling adapts to the street, the train and the office.', image: m('portrait-sunnies'), to: 'shop'}, {title: 'Loud when you don’t.', text: 'Pair two speakers and fill the whole park.', image: m('court-ball'), to: 'shop'}, {title: 'Colour, finally.', text: 'Arc Lite comes in citrus.', image: m('headphones-orange'), to: 'shop'}]}, {bg: '#f5f5f7'}),
      s('products', 'gallery', {title: 'Which one is yours?', text: '', limit: 6}),
      s('statement', 'center', {title: 'Free delivery. Free returns. No fuss.', text: 'Order by 2 pm and it leaves today.', cta: 'Shop now'}),
      s('footer', 'quiet', {wordmark: 'halo', legal: '© Halo', note: 'Battery life depends on use and settings.', links: foot('Shop>Listen>shop:Listen', 'Shop>Speakers>shop:Speakers', 'Service>Support', 'Service>Returns', 'About>Newsroom', 'About>Contact')}),
    ]),
  },
  {
    id: 'remix', name: 'Remix', blurb: 'One block from each style, to show how freely they mix.', suits: 'A starting point for your own thing',
    make: () => design('remix', 'Marlow', [...beauty().slice(3, 7), ...goods().slice(0, 2), ...goods().slice(4, 5), ...skincare().slice(2, 3)].map(x => ({...x, brand: 'Marlow'})), [
      s('announcement', 'ticker', {links: links('Gift cards', 'Find us>home')}, {bg: '#c8371d', fg: '#fff8ef'}),
      s('header', 'department', {logo: 'Marlow', search: 'Search Marlow', left: links('Studio>home', 'Journal>home'), links: links('All', 'Makeup>shop:Makeup', 'Fragrance>shop:Fragrance', 'Bags>shop:Bags', 'Home>shop:Home')}),
      s('hero', 'rounded', {title: 'Good things, well kept.', image: m('makeup-flatlay')}),
      s('products', 'words', {title: '', image: m('bags-floor'), promo: 'New season, same standards.', promoCta: 'See it all', limit: 5}),
      s('tiles', 'ruled', {title: '', items: [['tote-blue', 'Carry', 'Bags'], ['perfume-duo', 'Scent', 'Fragrance'], ['portrait-liner', 'Colour', 'Makeup']].map(([i, title, c]) => ({image: m(i), title, text: '', cta: 'Shop now', to: `shop:${c}`, tag: ''}))}),
      s('bento', 'plain', {title: 'Why people stay.', text: 'Small things, done properly every time.', items: [{title: 'Reviews from real orders', visual: 'review', size: '1', image: '', to: 'shop'}, {title: 'A photo studio downstairs', visual: 'photo', size: '2', image: m('play-pink'), to: 'shop'}]}),
      s('journal', 'grid', {title: 'From the studio', items: [{image: m('hands-tin'), title: 'One tin, nine uses', meta: '3 minute read', to: 'shop'}, {image: m('brush-powder'), title: 'How much powder is enough?', meta: '2 minute read', to: 'shop'}, {image: m('bag-red'), title: 'What fits in the red bag', meta: '4 minute read', to: 'shop'}]}),
      s('newsletter', 'photo', {image: m('portrait-balm'), title: 'Letters, not spam.', text: 'One email a month.'}),
      s('footer', 'wordmark', {wordmark: 'Marlow', legal: '© Marlow', links: foot('Navigate>Shop>shop', 'Social>Instagram>https://instagram.com', 'Support>Contact')}),
    ]),
  },
];

export const blankDesign = (): Design => ({
  v: 1, name: 'My store', template: 'parade', currency: 'AUD', look: {...LOOKS.parade}, products: beauty().slice(0, 4).map(x => ({...x, brand: 'My store'})),
  sections: [s('header', 'saas', {logo: 'my store'}), s('hero', 'poster', {title: 'Your headline here', image: m('bottles-blush')}), s('products', 'gallery', {title: 'Shop', text: ''}), s('footer', 'quiet', {wordmark: 'My store'})],
});
export const newSection = (type: string, variant: string): Section => s(type, variant);
export {LOOKS};
