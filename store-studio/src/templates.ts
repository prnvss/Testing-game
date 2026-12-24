import {MOTION, newProduct, uid, type Design, type Item, type Look, type Motion, type Product, type Props, type Section} from './model';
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
  iris: {bg: '#f4f3ef', surface: '#e6e4dc', text: '#0b0b0e', muted: '#66645e', line: '#cfccc2', accent: '#8f9cff', onAccent: '#0b0b0e', display: 'syne', body: 'dmsans', radius: 14, button: 'pill', caps: false},
  cirrus: {bg: '#ffffff', surface: '#eef3fa', text: '#0c1b33', muted: '#5b6b85', line: '#d5dfec', accent: '#1f5fd1', onAccent: '#ffffff', display: 'jakarta', body: 'jakarta', radius: 22, button: 'pill', caps: false},
  avenue: {bg: '#ffffff', surface: '#f4f2f2', text: '#0a0a0a', muted: '#6a6666', line: '#dcd8d8', accent: '#0a0a0a', onAccent: '#ffffff', display: 'archivoblack', body: 'worksans', radius: 0, button: 'square', caps: false},
  playhouse: {bg: '#ffffff', surface: '#f3f1ec', text: '#17161c', muted: '#625f6b', line: '#dedbd3', accent: '#ffc629', onAccent: '#17161c', display: 'fredoka', body: 'nunito', radius: 22, button: 'pill', caps: false},
  supper: {bg: '#0f0e0c', surface: '#1b1916', text: '#f6efe2', muted: '#aa9f8d', line: '#38332b', accent: '#e8a24a', onAccent: '#17120a', display: 'cormorant', body: 'jost', radius: 4, button: 'square', caps: false},
  haven: {bg: '#fbfaf5', surface: '#e8efe4', text: '#1e3029', muted: '#5f7068', line: '#cfdacb', accent: '#2f6b52', onAccent: '#ffffff', display: 'fraunces', body: 'nunito', radius: 24, button: 'pill', caps: false},
};
/** How each template moves. Every one can be changed under Look, Motion. */
const MOTIONS: Record<string, Partial<Motion>> = {
  dune: {hover: 'morph'}, parade: {hover: 'zoom'}, courtside: {hover: 'shine'}, ribbon: {hover: 'lift'}, halo: {hover: 'zoom'}, remix: {hover: 'morph'},
  iris: {hover: 'morph', intro: 'wipe', cursor: true}, cirrus: {hover: 'tilt', cursor: true}, avenue: {hover: 'zoom'}, playhouse: {hover: 'lift'}, supper: {hover: 'zoom', intro: 'curtain'}, haven: {hover: 'morph'},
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
const prints = () => [
  p('Iris Study No. 4', 'Prints', 180, 'eye', {tagline: 'Giclée print, 50 × 50 cm', badge: 'Edition of 40', options: ['Unframed', 'Black frame', 'Oak frame']}),
  p('Paper Tide', 'Prints', 140, 'shades-paper', {tagline: 'Cut paper, photographed at noon', options: ['A3', 'A2']}),
  p('Blue Step', 'Prints', 140, 'heels-sky', {tagline: 'From the Long Afternoon series', options: ['A3', 'A2']}),
  p('Half Portrait', 'Prints', 160, 'statue-pink', {tagline: 'Plaster, glass, one rose', options: ['A3', 'A2']}),
  p('Studio Day', 'Commissions', 900, 'studio-plans', {tagline: 'One day, one idea, finished files'}),
  p('Chair, Tuesday', 'Prints', 120, 'chair-mono', {tagline: 'Black and white, silver gelatin', options: ['A3', 'A2']}),
];
const launches = () => [
  p('Link One', 'Rings', 320, 'ring-pearl', {tagline: 'Pearl finish, seamless loop', badge: 'New', rating: 4.9, reviews: 64}),
  p('Link Two', 'Rings', 320, 'ring-sea', {tagline: 'Sea finish, made to interlock', rating: 4.8, reviews: 51}),
  p('Arc Headphones', 'Sound', 549, 'headphones-blue', {tagline: 'Forty hours of quiet', rating: 4.7, reviews: 212}),
  p('Drift Glasses', 'Wear', 210, 'night-glasses', {tagline: 'Clear by day, amber by night', rating: 4.6, reviews: 98}),
  p('Desk Light Print', 'Studio', 90, 'desk-screen', {tagline: 'The poster from our first office'}),
  p('Horizon Shades', 'Wear', 180, 'shades-paper', {tagline: 'Gradient lens, soft hinge', rating: 4.8, reviews: 73}),
];
const fashion = () => [
  p('Marlowe Gown', 'Dresses', 189, 'gown-black', {badge: 'Selling fast', options: ['6', '8', '10', '12', '14'], swatches: ['#0a0a0a', '#7c1f34'], tagline: 'Column cut with a detachable bolero', rating: 4.7, reviews: 208}),
  p('Colour Block Mini', 'Dresses', 119, 'dress-print', {options: ['6', '8', '10', '12'], swatches: ['#e2552b', '#5a2ea6', '#ffffff'], tagline: 'Printed twill, dropped waist', rating: 4.6, reviews: 91}),
  p('After Hours Sequin Set', 'Sets', 229, 'jumpsuit-black', {badge: 'New', options: ['6', '8', '10', '12', '14'], swatches: ['#0a0a0a'], tagline: 'Wide leg, sharp shoulder', rating: 4.8, reviews: 47}),
  p('Cloud Platform Mule', 'Shoes', 129, 'heels-sky', {badge: 'Selling fast', options: ['36', '37', '38', '39', '40'], swatches: ['#f2eee6', '#0a0a0a'], tagline: '10 cm block heel you can stand in', rating: 4.5, reviews: 312}),
  p('Velvet Hour Gown', 'Dresses', 249, 'gown-velvet', {options: ['6', '8', '10', '12'], swatches: ['#5b3a5f', '#1d3b2f'], compareAt: 310, tagline: 'Crushed velvet, square neck', rating: 4.9, reviews: 66}),
  p('Ruched Shoulder Bag', 'Bags', 98, 'model-ruched', {swatches: ['#8d2440', '#8b8f9c', '#0a0a0a'], tagline: 'Fits a phone, keys and a novel', rating: 4.6, reviews: 154}),
  p('Lace-Up Ankle Boot', 'Shoes', 159, 'boots-lace', {options: ['36', '37', '38', '39', '40'], swatches: ['#0a0a0a'], tagline: 'Pointed toe, slim heel', rating: 4.4, reviews: 83}),
  p('Everyday Pump', 'Shoes', 139, 'heels-black', {options: ['36', '37', '38', '39', '40', '41'], swatches: ['#0a0a0a', '#c79a78'], compareAt: 165, tagline: 'The one you will resole', rating: 4.7, reviews: 420}),
];
const toys = () => [
  p('Puddle the Duck', 'Little ones', 34, 'toy-duck', {id: 'toy-duck', tagline: '1+ years | 6 pieces', badge: 'New', rating: 4.9, reviews: 212}),
  p('Tall Castle', 'Building', 79, 'toy-castle', {id: 'toy-castle', tagline: '4+ years | 48 pieces', rating: 4.8, reviews: 167}),
  p('Bolt the Robot', 'Building', 45, 'toy-robot', {id: 'toy-robot', tagline: '3+ years | 14 pieces', badge: 'Best seller', rating: 4.9, reviews: 540}),
  p('Night Rocket', 'Building', 52, 'toy-rocket', {id: 'toy-rocket', tagline: '3+ years | 11 pieces', rating: 4.7, reviews: 98}),
  p('Steam Express', 'Things that go', 64, 'toy-train', {id: 'toy-train', tagline: '2+ years | 9 pieces', compareAt: 80, rating: 4.8, reviews: 233}),
  p('Harbour Boat', 'Things that go', 48, 'toy-boat', {id: 'toy-boat', tagline: '2+ years | 8 pieces', rating: 4.6, reviews: 75}),
  p('Sunday Car', 'Things that go', 29, 'toy-car', {id: 'toy-car', tagline: '1+ years | 5 pieces', rating: 4.7, reviews: 310}),
  p('Rainbow Stacker', 'Little ones', 26, 'toy-stack', {id: 'toy-stack', tagline: '6+ months | 7 pieces', badge: 'Low stock', rating: 4.9, reviews: 451}),
];
const menu = () => [
  p('Ember Prawns', 'To start', 26, 'plate-prawn', {tagline: 'Chilli butter, basil, charred lemon', badge: 'GF'}),
  p('Hand-Cut Tartare', 'To start', 24, 'tartare', {tagline: 'Grass-fed beef, caviar, horseradish cream'}),
  p('Midnight Ramen', 'To start', 22, 'ramen', {tagline: 'Twelve-hour broth, soft egg, spring onion'}),
  p('Lemon Chicken, Greens', 'Mains', 34, 'plate-chicken', {tagline: 'Asparagus, blistered tomato, almond cream', badge: 'GF'}),
  p('Sunday Ragù', 'Mains', 31, 'pasta', {tagline: 'Fettuccine, slow pork and beef, pecorino'}),
  p('Wood Board for Two', 'Mains', 88, 'board-steak', {tagline: 'Sliced sirloin, ribs, three sauces, chips'}),
  p('Olive and Anchovy Pizza', 'Mains', 28, 'pizza-olive', {tagline: 'Forty-eight-hour dough, tomato, oregano', badge: 'V on request'}),
  p('Burnt Chocolate Cake', 'After', 17, 'cake-berry', {tagline: 'Strawberries, cream, salted caramel', badge: 'V'}),
  p('Warm Brownie', 'After', 16, 'brownie', {tagline: 'Pistachio ice cream, dark sauce', badge: 'V'}),
  p('House Spritz', 'Bar', 18, 'spritz', {tagline: 'Blood orange, bitters, something fizzy'}),
];
const care = () => [
  p('First Visit', 'Appointments', 90, 'couple-tea', {tagline: '60 minutes, no rush'}),
  p('Follow-Up', 'Appointments', 65, 'woman-pink', {tagline: '30 minutes, in person or by video'}),
  p('Movement Class', 'Classes', 22, 'stretch-mat', {tagline: 'Small groups, every weekday', badge: 'Popular'}),
  p('Rest Day Pass', 'Classes', 48, 'towels', {tagline: 'Pool, sauna and a quiet room'}),
  p('Gift Voucher', 'Gifts', 100, 'coffee-leaf', {tagline: 'For someone who never stops', options: ['$50', '$100', '$200']}),
];

export interface Template {id: string; name: string; blurb: string; suits: string; make: () => Design}
const design = (template: string, name: string, products: Product[], sections: Section[]): Design => ({v: 1, name, template, currency: 'AUD', look: {...LOOKS[template]}, products, sections, motion: {...MOTION, ...MOTIONS[template]}});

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
    id: 'iris', name: 'Iris', blurb: 'Scroll into the eye. Words light up, images grow, a giant name slides past.', suits: 'Studios, artists, portfolios with a shop',
    make: () => design('iris', 'Iris', prints(), [
      s('header', 'overlay', {logo: 'Iris', cta: '', links: links('Work', 'Prints>shop:Prints', 'Commissions>shop:Commissions')}),
      s('hero', 'dive', {title: 'Look a little longer.', text: 'We make pictures for people who still stop and stare.', back: m('sky-day'), object: m('eye')}),
      s('statement', 'words', {title: 'Every picture starts as a question we cannot leave alone, and ends when someone else asks it too.', text: 'A two-person studio making prints, films and the occasional chair.', image: m('heels-sky'), image2: m('shades-paper')}),
      s('statement', 'sideways', {title: 'Wonder', text: 'It is the only brief we have ever really worked from.', image: m('statue-pink')}),
      s('tiles', 'scatter', {title: 'Selected work', text: 'Pick anything up. It all has a story.', items: ['portrait-purple', 'shades-paper', 'mug-orange', 'cart-orange', 'chair-mono', 'dress-print', 'sunnies-hex'].map(i => ({image: m(i), title: '', text: '', cta: '', to: 'shop', tag: ''}))}),
      s('media', 'grow', {title: 'Made slowly, on purpose.', text: 'Four to six pieces a year, each one printed, checked and signed by hand.', items: [{image: m('lounge-art'), title: '', text: '', to: 'shop'}]}),
      s('tiles', 'columns', {title: 'Prints', items: [['shades-paper', 'Paper Tide', '2026'], ['heels-sky', 'Blue Step', '2026'], ['chair-mono', 'Chair, Tuesday', '2025'], ['statue-pink', 'Half Portrait', '2025'], ['studio-plans', 'Studio Day', 'Commission'], ['night-glasses', 'Late Bus', '2024']].map(([i, title, text]) => ({image: m(i), title, text, cta: '', to: 'shop', tag: ''}))}),
      s('stats', 'giant', {items: [{title: '41', text: 'prints released'}, {title: '9', text: 'cities shown in'}, {title: '2', text: 'people doing it'}]}),
      s('footer', 'block', {call: 'Say hello.', email: 'hello@example.com', wordmark: 'Iris', note: 'Commissions open twice a year. Write early.', legal: '© Iris', links: foot('Shop>Prints>shop:Prints', 'Shop>Commissions>shop:Commissions', 'Follow>Instagram>https://instagram.com', 'Follow>Vimeo>https://vimeo.com')}),
    ]),
  },
  {
    id: 'cirrus', name: 'Cirrus', blurb: 'One long shot through the clouds: rings part, the page peels, a laptop fills the screen.', suits: 'Launches, agencies, one big idea',
    make: () => design('cirrus', 'Cirrus', launches(), [
      s('header', 'glass', {logo: 'cirrus', cta: 'Shop now', links: links('Rings>shop:Rings', 'Sound>shop:Sound', 'Wear>shop:Wear')}),
      s('hero', 'drift', {kicker: 'Autumn release', title: 'Things that fit together.', text: 'Rings, sound and glass, designed in pairs and sold on their own.', cta: 'See the release', back: m('sky-day'), object: m('ring-pearl'), object2: m('ring-sea')}),
      s('statement', 'steps', {title: 'How a pair is made', steps: [{title: 'One shape.', text: 'It has to stand up by itself first.', image: m('sky-dusk')}, {title: 'Then another.', text: 'Cut to answer the first, never to copy it.', image: m('sky-day')}, {title: 'Let go.', text: 'If they find each other, we keep them.', image: m('sky-night')}]}),
      s('statement', 'peel', {title: 'And here is the other side.', text: 'Six objects, each made in one run and never quite repeated.', cta: 'Shop everything', image: m('sky-night')}),
      s('products', 'ring', {title: 'The release', text: 'Turn it. Everything is in stock today.', limit: 8}),
      s('media', 'device', {title: 'See it at your size.', text: 'Our fitting tool works from one photo of your hand.', items: [{image: m('sky-dusk'), title: 'No tape measure needed.', text: '', to: 'shop'}]}),
      s('logos', 'aurora', {title: 'Seen in good company', items: ['Northside', 'Paper Lane', 'Oru', 'Fieldnote', 'Halcyon', 'Marlow'].map(label => ({label, image: ''}))}),
      s('quotes', 'solo', {title: 'From the inbox'}),
      s('footer', 'quiet', {wordmark: 'cirrus', legal: '© Cirrus', note: 'Made in pairs in Adelaide.', links: foot('Shop>Rings>shop:Rings', 'Shop>Sound>shop:Sound', 'Help>Sizing', 'Help>Returns', 'About>The studio', 'About>Contact')}),
    ]),
  },
  {
    id: 'avenue', name: 'Avenue', blurb: 'Tight heavy type, black rules and a size picker on every card.', suits: 'Fashion, shoes, fast-moving drops',
    make: () => design('avenue', 'avenue', fashion(), [
      s('announcement', 'split', {items: [{text: 'Free express shipping over $75', cta: 'Details', to: 'shop'}, {text: 'Members get 10% off, always', cta: 'Join', to: 'home'}]}),
      s('header', 'avenue', {logo: 'avenue', search: 'Search', left: links('Rewards>home', 'Gift cards'), links: links('New', 'Dresses>shop:Dresses', 'Sets>shop:Sets', 'Shoes>shop:Shoes', 'Bags>shop:Bags', 'Sale')}),
      s('hero', 'split', {kicker: 'New this week', title: 'Don’t dress down.', cta: 'Shop dresses', to: 'shop:Dresses', image: m('jumpsuit-black')}),
      s('products', 'sizes', {title: 'Shop by category', cta: 'Shop all', limit: 8, filters: true}),
      s('newsletter', 'swirl', {title: '20% off party.', text: 'Leave your email and we will send the code now.', cta: 'Send it', tag: 'Ends soon'}),
      s('tiles', 'labels', {title: '', items: [['gown-velvet', 'Late dinners', 'Dresses', 'Shop gowns'], ['boots-red', 'Loud shoes', 'Shoes', 'Shop boots'], ['model-pink', 'Work, then not', 'Sets', 'Shop sets'], ['model-ruched', 'Small bags', 'Bags', 'Shop bags']].map(([i, title, c, cta]) => ({image: m(i), title, text: '', cta, to: `shop:${c}`, tag: ''}))}),
      s('statement', 'center', {title: 'Made to be worn out.', text: 'New pieces every Thursday, cut in sizes 6 to 18, and repaired for free for the first year.', cta: 'About us', to: 'home'}),
      s('footer', 'columns', {wordmark: 'avenue', legal: '© Avenue', note: 'Questions? Chat with us, 9 to 9 every day.', links: foot('Shop>New>shop', 'Shop>Dresses>shop:Dresses', 'Shop>Shoes>shop:Shoes', 'Help>Track an order', 'Help>Returns', 'Help>Size guide', 'Follow>Instagram>https://instagram.com', 'Follow>TikTok>https://tiktok.com')}),
    ]),
  },
  {
    id: 'playhouse', name: 'Playhouse', blurb: 'Big colour, bouncing toys and pictures you can shop by tapping.', suits: 'Toys, kids, games, party supplies',
    make: () => design('playhouse', 'Playhouse', toys(), [
      s('announcement', 'center', {items: [{text: 'Weekend sale: 20% off things that go', cta: 'Shop now', to: 'shop:Things that go'}]}, {bg: '#ffffff', fg: '#17161c'}),
      s('header', 'block', {logo: 'play house', search: 'Search', cta: 'Gift finder', links: links('Shop', 'Building>shop:Building', 'Little ones>shop:Little ones', 'Things that go>shop:Things that go')}),
      s('hero', 'angle', {kicker: 'New for spring', title: 'Build it. Knock it down. Again!', text: 'Painted beech blocks that turn into castles, robots and one very patient duck.', cta: 'Start building', to: 'shop:Building', cta2: 'For little ones', to2: 'shop:Little ones', object: m('cut-toy-castle'), object2: m('cut-toy-rocket')}),
      s('tiles', 'pop', {title: '', items: [['castle', 'Building', '3 years and up', 'Building'], ['duck', 'Little ones', '6 months and up', 'Little ones'], ['train', 'Things that go', 'Wheels, sails, steam', 'Things that go'], ['robot', 'Best sellers', 'Loved to bits', '']].map(([i, title, text, c]) => ({image: m(`cut-toy-${i}`), title, text, cta: '', to: c ? `shop:${c}` : 'shop', tag: ''}))}),
      s('products', 'toybox', {title: 'What’s new?', cta: 'See all toys', limit: 8, filters: true}),
      s('divider', 'steps', {from: '#ffffff', into: '#6bb8ff'}),
      s('hotspots', 'mosaic', {title: 'Tap a toy', items: [{image: m('toy-castle'), x: '50', y: '40', to: 'product:toy-castle'}, {image: m('toy-robot'), x: '50', y: '56', to: 'product:toy-robot'}, {image: m('toy-train'), x: '40', y: '60', to: 'product:toy-train'}, {image: m('toy-boat'), x: '50', y: '52', to: 'product:toy-boat'}]}, {bg: '#6bb8ff', fg: '#17161c'}),
      s('divider', 'steps', {from: '#6bb8ff', into: '#ffffff'}),
      s('faq', 'blocks', {title: 'Grown-up questions', items: [{title: 'Is the paint safe to chew?', text: 'Yes. It is water-based and meets the toy safety standard. We would still rather they did not.'}, {title: 'What if we lose a piece?', text: 'Tell us which one. Replacement blocks cost the postage and nothing else.'}, {title: 'Do you wrap gifts?', text: 'Yes, in paper you can colour in.'}]}),
      s('newsletter', 'block', {title: 'Join the club', text: 'A birthday surprise each year, and first go at new sets.', cta: 'Count me in'}),
      s('footer', 'columns', {wordmark: 'Playhouse', legal: '© Playhouse', note: 'Painted by hand. Tested by toddlers.', links: foot('Shop>Building>shop:Building', 'Shop>Little ones>shop:Little ones', 'Help>Lost pieces', 'Help>Returns', 'Follow>Instagram>https://instagram.com')}),
    ]),
  },
  {
    id: 'supper', name: 'Supper', blurb: 'A plate that turns as you scroll, a proper menu and table bookings.', suits: 'Restaurants, cafés, bars, takeaway',
    make: () => design('supper', 'Supper', menu(), [
      s('header', 'soft', {logo: 'Supper', links: links('Menu>shop', 'Mains>shop:Mains', 'Bar>shop:Bar')}, {bg: '#0f0e0c', fg: '#f6efe2'}),
      s('hero', 'plate', {kicker: 'Wood fire, open late', title: 'Stay for one more.', text: 'Forty seats, one oven and a menu that changes when the market does.', cta: 'Order for pickup', to: 'shop', cta2: 'See mains', to2: 'shop:Mains', object: m('cut-plate')}),
      s('tiles', 'circles', {title: '', items: [['plate-prawn', 'To start', 'To start'], ['board-steak', 'Mains', 'Mains'], ['cake-berry', 'After', 'After'], ['spritz', 'Bar', 'Bar'], ['ramen', 'Late', 'To start'], ['pizza-olive', 'From the oven', 'Mains']].map(([i, title, c]) => ({image: m(i), title, text: '', cta: '', to: `shop:${c}`, tag: ''}))}),
      s('products', 'menu', {title: 'Tonight', text: 'Tell us about allergies when you order. We cook around them happily.', cta: 'Order online', limit: 12, filters: true}),
      s('media', 'grow', {title: 'The room', text: 'Lunch from noon, dinner from five, last orders at eleven.', items: [{image: m('dining-room'), title: '', text: '', to: 'shop'}]}),
      s('tiles', 'split', {title: '', items: [{image: m('chef-steam'), title: 'Sit at the pass', text: 'Six stools, eight courses, no menu.', cta: 'Ask about it', to: 'home', tag: ''}, {image: m('pass-plates'), title: 'Bring everyone', text: 'The long table seats sixteen.', cta: 'Plan a dinner', to: 'home', tag: ''}]}),
      s('booking', 'table', {title: 'Book a table', text: 'We hold tables for fifteen minutes. For more than eight, call us.', image: m('dining-room'), services: 'Dinner, Lunch, Bar stools', times: '12:00 pm, 1:30 pm, 5:30 pm, 7:00 pm, 8:30 pm', guests: true, cta: 'Request a table'}),
      s('footer', 'wordmark', {wordmark: 'Supper', legal: '© Supper', note: '14 Example Lane. Tuesday to Sunday, noon until late.', links: foot('Visit>Bookings>home', 'Visit>Menu>shop', 'Follow>Instagram>https://instagram.com')}),
    ]),
  },
  {
    id: 'haven', name: 'Haven', blurb: 'Soft shapes that breathe, services, reviews and a booking form.', suits: 'Clinics, care, wellness, any service by appointment',
    make: () => design('haven', 'Haven', care(), [
      s('header', 'saas', {logo: 'haven', cta: 'Book a visit', ctaTo: 'shop:Appointments', links: links('Appointments>shop:Appointments', 'Classes>shop:Classes', 'Gifts>shop:Gifts')}),
      s('hero', 'badges', {kicker: 'Care, close to home', title: 'Feel looked after again.', text: 'Unhurried appointments with people who remember your name, and what you told them last time.', cta: 'Book a visit', to: 'shop:Appointments', cta2: 'See classes', to2: 'shop:Classes', image: m('couple-tea')}),
      s('divider', 'wave', {from: '#fbfaf5', into: '#e8efe4'}),
      s('stats', 'count', {title: ''}, {bg: '#e8efe4', fg: '#1e3029'}),
      s('tiles', 'services', {title: 'How we can help', text: 'Start anywhere. If something else would suit you better, we will say so.', items: [['couple-phone', 'Everyday care', 'Help at home with the small things that add up.'], ['stretch-mat', 'Movement', 'Gentle classes, with a chair always in reach.'], ['towels', 'Rest', 'Warm water, clean towels, no phone signal.']].map(([i, title, text]) => ({image: m(i), title, text, cta: 'Find out more', to: 'shop', tag: ''}))}),
      s('hotspots', 'scene', {title: 'Look around', items: [{image: m('sunroom'), x: '34', y: '60', to: 'shop'}]}),
      s('quotes', 'cards'),
      s('booking', 'card', {title: 'Book a visit', text: 'Pick a time that suits. We confirm by email within a day.', image: m('sofa-rest')}),
      s('faq', 'lines', {title: 'Before you come', items: [{title: 'Do I need a referral?', text: 'No. You can book directly, and we will write to your doctor if you want us to.'}, {title: 'What should I bring?', text: 'Comfortable clothes and a list of anything you take regularly.'}, {title: 'Can someone come with me?', text: 'Of course. Bring whoever helps you feel at ease.'}, {title: 'What if I need to cancel?', text: 'Let us know a day ahead and there is nothing to pay.'}]}),
      s('footer', 'wordmark', {wordmark: 'haven', legal: '© Haven', note: 'Open weekdays, 8 am to 6 pm. Step-free access and parking at the door.', links: foot('Visit>Appointments>shop:Appointments', 'Visit>Classes>shop:Classes', 'Help>Contact>mailto:hello@example.com')}),
    ]),
  },
  {
    id: 'remix', name: 'Remix', blurb: 'Blocks from every style, to show how freely they mix.', suits: 'A starting point for your own thing',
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
