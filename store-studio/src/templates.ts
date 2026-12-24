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
  remix: {bg: '#ffffff', surface: '#f2ede4', text: '#241b16', muted: '#75685f', line: '#dfd8ce', accent: '#241b16', onAccent: '#ffffff', display: 'playfair', weight: 400, body: 'worksans', radius: 0, button: 'square', caps: false},
  iris: {bg: '#ffffff', surface: '#efeeeb', text: '#0c0c0c', muted: '#6b6a66', line: '#d9d7d2', accent: '#5b5d43', onAccent: '#f6f4ec', display: 'inter', weight: 400, mark: 'dmserif', body: 'inter', radius: 0, button: 'square', caps: false},
  cirrus: {bg: '#ffffff', surface: '#eef3fa', text: '#0c1b33', muted: '#5b6b85', line: '#d5dfec', accent: '#1f5fd1', onAccent: '#ffffff', display: 'jakarta', body: 'jakarta', radius: 22, button: 'pill', caps: false},
  avenue: {bg: '#ffffff', surface: '#f4f2f2', text: '#0a0a0a', muted: '#6a6666', line: '#dcd8d8', accent: '#0a0a0a', onAccent: '#ffffff', display: 'archivoblack', body: 'worksans', radius: 0, button: 'square', caps: false},
  playhouse: {bg: '#f7f4ee', surface: '#ece7dd', text: '#1e1c1a', muted: '#6c665d', line: '#ddd7cb', accent: '#a34e30', onAccent: '#ffffff', display: 'newsreader', weight: 400, body: 'instrument', radius: 3, button: 'square', caps: false},
  supper: {bg: '#ffffff', surface: '#f3f1ee', text: '#171312', muted: '#6d6562', line: '#dcd7d3', accent: '#6e1a1f', onAccent: '#fbf3ef', display: 'instrument', weight: 400, body: 'instrument', radius: 0, button: 'square', caps: false},
  haven: {bg: '#ffffff', surface: '#e9eff2', text: '#16232c', muted: '#5a6972', line: '#d3dce1', accent: '#1d3b4c', onAccent: '#ffffff', display: 'outfit', weight: 300, body: 'dmsans', radius: 2, button: 'square', caps: false},
};
/** How each template moves. Every one can be changed under Look, Motion. */
const MOTIONS: Record<string, Partial<Motion>> = {
  dune: {hover: 'morph'}, parade: {hover: 'zoom'}, courtside: {hover: 'shine'}, ribbon: {hover: 'lift'}, halo: {hover: 'zoom'}, remix: {level: 'calm'},
  iris: {}, cirrus: {hover: 'tilt', cursor: true}, avenue: {hover: 'zoom'}, playhouse: {level: 'calm'}, supper: {level: 'calm'}, haven: {level: 'calm'},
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
  p('Head, Two Lights', 'Prints', 420, 'iris-profile', {tagline: 'Pigment print, 60 × 75 cm', badge: 'Edition of 12', options: ['Unframed', 'Oak frame', 'Black frame']}),
  p('Five Vessels', 'Prints', 360, 'iris-ceramic', {tagline: 'Pigment print, 50 × 62 cm', options: ['Unframed', 'Oak frame', 'Black frame']}),
  p('Soft Loop', 'Prints', 360, 'iris-loop', {tagline: 'Pigment print, 50 × 62 cm', options: ['Unframed', 'Oak frame', 'Black frame']}),
  p('Loaf, Standing', 'Prints', 280, 'iris-bread', {tagline: 'Pigment print, 40 × 50 cm', options: ['Unframed', 'Oak frame', 'Black frame']}),
  p('Chair with Cup', 'Prints', 280, 'iris-chair', {tagline: 'Pigment print, 40 × 50 cm', options: ['Unframed', 'Oak frame', 'Black frame']}),
  p('Studio Day', 'Commissions', 1800, 'iris-drift', {tagline: 'One day on set, twelve finished files'}),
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
  p('Elephant', 'Animals', 38, 'wood-elephant', {id: 'toy-elephant', tagline: 'From 18 months, one piece', rating: 4.9, reviews: 212, description: 'Cut from one block of beech, sanded by hand and stained with water-based colour. The grain is different on every one.'}),
  p('Whale', 'Animals', 36, 'wood-whale', {id: 'toy-whale', tagline: 'From 18 months, one piece', badge: 'New', rating: 4.8, reviews: 64}),
  p('Reef Fish', 'Animals', 24, 'wood-fish', {id: 'toy-fish', tagline: 'From 18 months, one piece', rating: 4.8, reviews: 118}),
  p('Crocodile', 'Animals', 28, 'wood-crocodile', {id: 'toy-crocodile', tagline: 'From 18 months, one piece', rating: 4.7, reviews: 97}),
  p('Number Stacker', 'First toys', 64, 'wood-counting', {id: 'toy-counting', tagline: 'From 2 years, 16 pieces', rating: 4.9, reviews: 340}),
  p('Plain Blocks', 'Building', 79, 'wood-blocks', {id: 'toy-blocks', tagline: 'From 2 years, 60 pieces', badge: 'Most given', rating: 4.9, reviews: 540, options: ['60 pieces', '100 pieces']}),
  p('Safari Set', 'Sets', 82, 'wood-safari', {id: 'toy-safari', tagline: 'From 18 months, three pieces', rating: 4.9, reviews: 133}),
  p('Sea Set', 'Sets', 78, 'wood-sea', {id: 'toy-sea', tagline: 'From 18 months, three pieces', rating: 4.8, reviews: 75}),
  p('Dinosaur Set', 'Sets', 84, 'wood-dinosaurs', {id: 'toy-dinosaurs', tagline: 'From 3 years, three pieces', rating: 4.9, reviews: 167}),
];
const menu = () => [
  p('Bread and Cultured Butter', 'To start', 9, 'sup-bread', {tagline: 'Rye and wheat, baked at four each day'}),
  p('Clams, Peas, Shallot', 'To start', 24, 'sup-clams', {tagline: 'Steamed in cider, finished with lovage'}),
  p('Celeriac, Brown Butter', 'To start', 21, 'sup-plate', {tagline: 'Roasted whole, capers, soft egg', badge: 'V'}),
  p('Ravioli of Ricotta', 'Mains', 29, 'sup-ravioli', {tagline: 'Made each morning, lemon, black pepper', badge: 'V'}),
  p('Gemelli, Tomato, Basil', 'Mains', 27, 'sup-pasta', {tagline: 'Slow tomatoes, garlic, good oil', badge: 'VG'}),
  p('Pork Chop, Salt Crust', 'Mains', 38, 'sup-chop', {tagline: 'On the bone, mustard leaves'}),
  p('Rib of Beef for Two', 'Mains', 110, 'sup-steak', {tagline: 'One kilo, rested for half an hour, watercress'}),
  p('Tiramisu', 'After', 16, 'sup-cocoa', {tagline: 'Served from the dish', badge: 'V'}),
  p('Three Cheeses', 'After', 23, 'sup-table', {tagline: 'With quince and oat biscuits', badge: 'V'}),
  p('House Red', 'Wine', 13, 'sup-wine', {tagline: 'By the glass, or 48 for the bottle'}),
  p('Three to Taste', 'Wine', 24, 'sup-glasses', {tagline: 'A white, a pink and a red, chosen daily'}),
];
const scents = () => [
  p('Salt Marsh', 'Fragrance', 210, 'mar-salt', {tagline: 'Sea lavender, wet stone, cedar', rating: 4.9, reviews: 184, options: ['50 ml', '100 ml'], description: 'Written after a winter walk on the estuary. Dry and mineral at first, then quietly green.\n\nEau de parfum. Made in batches of 400.'}),
  p('Paper Iris', 'Fragrance', 225, 'mar-paper', {tagline: 'Iris root, rice, clean linen', rating: 4.8, reviews: 131, options: ['50 ml', '100 ml']}),
  p('Amber Room', 'Fragrance', 210, 'mar-amber', {tagline: 'Labdanum, fig leaf, smoke', rating: 4.8, reviews: 209, options: ['50 ml', '100 ml']}),
  p('Two Attars', 'Fragrance', 140, 'mar-attar', {tagline: 'Rose oil, sandalwood oil', rating: 4.7, reviews: 58}),
  p('Pressed Light', 'Colour', 68, 'mar-compact', {tagline: 'A soft, fine highlighter', rating: 4.8, reviews: 96}),
  p('Single Shadows', 'Colour', 34, 'mar-pans', {tagline: 'Five shades, sold one by one', options: ['Chalk', 'Petal', 'Clay', 'Bark', 'Plum'], rating: 4.9, reviews: 244}),
  p('Lip and Lash', 'Colour', 74, 'mar-tools', {tagline: 'Rosewood lipstick, brown mascara', rating: 4.7, reviews: 112}),
  p('Skin Tint', 'Colour', 62, 'mar-tubes', {tagline: 'Sheer cover, natural finish', options: ['Fair', 'Light', 'Medium', 'Deep'], rating: 4.6, reviews: 175}),
  p('Hand and Body Wash', 'Body', 58, 'mar-pump', {tagline: 'Oat, neroli, a little honey', rating: 4.8, reviews: 88}),
  p('Evening Ritual', 'Body', 165, 'mar-cream', {tagline: 'Oil, cream and soap', rating: 4.9, reviews: 41}),
];
const care = () => [
  p('First Appointment', 'Appointments', 180, 'hav-visit', {tagline: '50 minutes with a doctor'}),
  p('Follow-Up', 'Appointments', 95, 'hav-desk', {tagline: '20 minutes, in person or by phone'}),
  p('Physiotherapy', 'Appointments', 130, 'hav-treat', {tagline: '40 minutes, assessment included'}),
  p('Small Group Movement', 'Classes', 28, 'hav-class', {tagline: 'Six people, weekday mornings'}),
  p('Gift Voucher', 'Gifts', 100, 'hav-home', {tagline: 'Valid for three years', options: ['$100', '$200', '$400']}),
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
    id: 'iris', name: 'Iris', blurb: 'White walls, large photographs and three slow scroll scenes.', suits: 'Studios, artists, photographers with prints to sell',
    make: () => design('iris', 'Iris', prints(), [
      s('header', 'overlay', {logo: 'Iris', cta: '', links: links('Work', 'Prints>shop:Prints', 'Commissions>shop:Commissions')}),
      s('hero', 'dive', {title: 'Still life, portrait and sculpture. A photography studio of two, working since 2011.', text: 'We photograph objects slowly, until they start to look back.', back: m('iris-sky'), object: m('cut-bust')}),
      s('media', 'story', {title: 'Everything is lit once and photographed as it is.', text: 'No retouching beyond dust. If the light is wrong we wait for it, which is why we make about six pictures a year.', cta: 'See the prints', to: 'shop:Prints', items: [{image: m('iris-hand'), title: '', text: '', to: 'shop'}]}, {bg: '#0c0c0c', fg: '#f4f3f0'}),
      s('statement', 'sideways', {title: 'Stillness', text: 'The only instruction we give, to the sitter and to ourselves.', image: m('iris-profile')}),
      s('tiles', 'columns', {title: 'Work', items: [['iris-ceramic', 'Five Vessels', '2026'], ['iris-loop', 'Soft Loop', '2026'], ['iris-bread', 'Loaf, Standing', '2025'], ['iris-chair', 'Chair with Cup', '2025'], ['iris-drift', 'Low Tide', '2024'], ['iris-bust', 'Head, Backlit', '2024']].map(([i, title, text]) => ({image: m(i), title, text, cta: '', to: 'shop', tag: ''}))}),
      s('media', 'grow', {title: 'Look closer', text: 'Prints are made in the studio, checked under daylight and signed on the back.', items: [{image: m('iris-eye'), title: '', text: '', to: 'shop'}]}),
      s('products', 'atelier', {title: 'Prints', text: '', cta: 'All prints', to: 'shop:Prints', category: 'Prints', limit: 4, filters: false}),
      s('footer', 'block', {call: 'Write to us', email: 'hello@example.com', wordmark: 'Iris', note: 'Commissions are booked twice a year, in March and September.', legal: '© Iris', links: foot('Shop>Prints>shop:Prints', 'Shop>Commissions>shop:Commissions', 'Elsewhere>Instagram>https://instagram.com', 'Elsewhere>Vimeo>https://vimeo.com')}),
    ]),
  },
  {
    id: 'cirrus', name: 'Cirrus', blurb: 'One long shot through the clouds: rings part, the page peels, a laptop fills the screen.', suits: 'Launches, agencies, one big idea',
    make: () => design('cirrus', 'Cirrus', launches(), [
      s('header', 'glass', {logo: 'cirrus', cta: 'Shop now', links: links('Rings>shop:Rings', 'Sound>shop:Sound', 'Wear>shop:Wear')}),
      s('hero', 'drift', {kicker: 'Autumn release', title: 'Things that fit together.', text: 'Rings, sound and glass, designed in pairs and sold on their own.', cta: 'See the release', back: m('cloud-day'), object: m('ring-pearl'), object2: m('ring-sea')}),
      s('statement', 'steps', {title: 'How a pair is made', steps: [{title: 'One shape.', text: 'It has to stand up by itself first.', image: m('cloud-high')}, {title: 'Then another.', text: 'Cut to answer the first, never to copy it.', image: m('cloud-day')}, {title: 'Let go.', text: 'If they find each other, we keep them.', image: m('cloud-lake')}]}),
      s('statement', 'peel', {title: 'And here is the other side.', text: 'Six objects, each made in one run and never quite repeated.', cta: 'Shop everything', image: m('cloud-lake')}),
      s('products', 'ring', {title: 'The release', text: 'Turn it. Everything is in stock today.', limit: 8}),
      s('media', 'device', {title: 'See it at your size.', text: 'Our fitting tool works from one photo of your hand.', items: [{image: m('cloud-day'), title: 'No tape measure needed.', text: '', to: 'shop'}]}),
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
    id: 'playhouse', name: 'Playhouse', blurb: 'Wooden toys on linen, with ages, ratings and pictures you can shop from.', suits: 'Toys, children, gifts, craft makers',
    make: () => design('playhouse', 'Playhouse', toys(), [
      s('header', 'block', {logo: 'Playhouse', cta: 'Find a gift', ctaTo: 'shop:Sets', links: links('Animals>shop:Animals', 'Building>shop:Building', 'First toys>shop:First toys', 'Sets>shop:Sets')}),
      s('hero', 'framed', {kicker: '', title: 'Wooden toys, made to be handed down', text: 'Carved from beech in a workshop of nine, stained with water-based colour and finished with beeswax.', cta: 'Shop all toys', to: 'shop', cta2: 'Toys by age', to2: 'shop:First toys', image: m('wood-hero')}),
      s('tiles', 'quartet', {title: '', text: '', items: [['wood-floor', 'Animals', 'From 18 months', 'Animals'], ['wood-tower', 'Building', 'From 2 years', 'Building'], ['wood-counting', 'First toys', 'From 2 years', 'First toys'], ['wood-puzzles', 'Sets', 'Ready to give', 'Sets']].map(([i, title, text, c]) => ({image: m(i), title, text, cta: '', to: `shop:${c}`, tag: ''}))}),
      s('products', 'toybox', {title: 'In the workshop now', cta: 'All toys', limit: 9, filters: true}),
      s('media', 'story', {kicker: 'How they are made', title: 'Drawn by hand, then cut, sanded and oiled', text: 'Each animal starts as a pencil drawing. We cut it in one piece, so there is nothing to come loose and nothing to swallow.', cta: '', items: [{image: m('wood-draw'), title: 'Wood', text: 'European beech and maple, dried for two years', to: 'shop'}, {image: '', title: 'Colour', text: 'Water-based stain, tested to the toy safety standard', to: 'shop'}, {image: '', title: 'Repairs', text: 'Send it back at any age and we will mend it', to: 'shop'}]}),
      s('hotspots', 'mosaic', {title: 'Shop the picture', items: [{image: m('wood-table'), x: '60', y: '76', to: 'product:toy-dinosaurs'}, {image: m('wood-domino'), x: '46', y: '70', to: 'product:toy-blocks'}, {image: m('wood-hands'), x: '52', y: '62', to: 'product:toy-dinosaurs'}, {image: m('wood-pair'), x: '46', y: '66', to: 'product:toy-safari'}]}),
      s('faq', 'lines', {title: 'Before you buy', items: [{title: 'Is the colour safe to chew?', text: 'Yes. It is water-based and meets the toy safety standard for children under three.'}, {title: 'How do we clean them?', text: 'Wipe with a damp cloth and dry straight away. A little beeswax once a year keeps the surface soft.'}, {title: 'Do you wrap gifts?', text: 'Yes, in plain paper with cotton string and a card written by hand.'}]}),
      s('newsletter', 'ruled', {title: 'New animals, twice a year', text: 'We write when there is something to show.', cta: 'Subscribe'}),
      s('footer', 'ledger', {wordmark: 'Playhouse', legal: '© Playhouse', note: 'Workshop open Thursday to Saturday, ten until four.', links: foot('Shop>Animals>shop:Animals', 'Shop>Building>shop:Building', 'Shop>Sets>shop:Sets', 'Help>Repairs', 'Help>Delivery and returns', 'Elsewhere>Instagram>https://instagram.com')}),
    ]),
  },
  {
    id: 'supper', name: 'Supper', blurb: 'A bright dining room, a printed-style menu and a table request form.', suits: 'Restaurants, cafés, wine bars, takeaway',
    make: () => design('supper', 'Supper', menu(), [
      s('header', 'atelier', {logo: 'Supper', cta: 'Order for pickup', ctaTo: 'shop', links: links('Menu>shop', 'Wine>shop:Wine', 'The room>home')}),
      s('hero', 'opening', {title: 'Lunch, dinner and a long table', text: 'A neighbourhood dining room with forty seats. The menu is short and changes when the market does.', cta: 'See the menu', to: 'shop', cta2: 'Call to book', to2: 'tel:+61000000000', image: m('sup-room'), image2: m('sup-hero'), badges: [{title: 'Lunch', text: 'Wednesday to Sunday, 12 to 3'}, {title: 'Dinner', text: 'Tuesday to Saturday, 5.30 to 10'}, {title: 'Address', text: '14 Example Lane'}]}),
      s('products', 'menu', {title: 'Menu', text: 'Tell us about allergies when you order. The kitchen can change most plates.', cta: 'Order for pickup', limit: 12, filters: false}),
      s('tiles', 'quartet', {title: 'From the kitchen', text: 'Pasta is rolled before lunch, bread comes out at four, and the wine list fits on one page.', items: [['sup-ravioli', 'Pasta, every morning', '', 'Mains'], ['sup-bread', 'Bread, out at four', '', 'To start'], ['sup-wine', 'Thirty wines, all by the glass', '', 'Wine']].map(([i, title, text, c]) => ({image: m(i), title, text, cta: '', to: c ? `shop:${c}` : 'shop', tag: ''}))}),
      s('media', 'story', {flip: true, title: 'The long table', text: 'Sixteen seats at the back of the room, for birthdays, wakes and everything in between. One menu, brought to the table to share.', cta: 'Ask about a date', to: 'mailto:hello@example.com', items: [{image: m('sup-pass'), title: 'Seats', text: 'Ten to sixteen', to: 'shop'}, {image: '', title: 'Menu', text: '95 a head, four courses', to: 'shop'}, {image: '', title: 'Notice', text: 'A week is usually enough', to: 'shop'}]}),
      s('booking', 'table', {title: 'Request a table', text: 'We confirm by email. For more than eight people, please call.', image: m('sup-table'), services: 'Dinner, Lunch', times: '12:00 pm, 1:30 pm, 5:30 pm, 7:00 pm, 8:30 pm', guests: true, cta: 'Request table'}),
      s('footer', 'ledger', {wordmark: 'Supper', legal: '© Supper', note: '14 Example Lane. Step-free entrance from the lane.', links: foot('Eat>Menu>shop', 'Eat>Wine>shop:Wine', 'Contact>Email>mailto:hello@example.com', 'Contact>Call>tel:+61000000000', 'Elsewhere>Instagram>https://instagram.com')}),
    ]),
  },
  {
    id: 'haven', name: 'Haven', blurb: 'A clear, calm clinic site with services, figures and appointment requests.', suits: 'Clinics, practices, care, any service by appointment',
    make: () => design('haven', 'Haven', care(), [
      s('header', 'clinic', {logo: 'Haven', phone: '03 5550 0123', cta: 'Book an appointment', ctaTo: 'shop:Appointments', links: links('Appointments>shop:Appointments', 'Classes>shop:Classes', 'Gift vouchers>shop:Gifts')}),
      s('hero', 'badges', {kicker: 'Private medical practice, est. 2014', title: 'Care with time to listen', text: 'Appointments last as long as they need to, and you see the same doctor each time.', cta: 'Book an appointment', to: 'shop:Appointments', cta2: 'See all services', to2: 'shop', image: m('hav-hero'), badges: [{title: '50 min', text: 'first appointment'}, {title: '2 days', text: 'typical wait'}, {title: '6', text: 'doctors and therapists'}]}),
      s('perks', 'plain', {title: '', items: [{text: 'No referral needed', note: 'Book directly, online or by phone', icon: 'chat'}, {text: 'One doctor', note: 'Your notes stay with the person who knows you', icon: 'star'}, {text: 'Clear fees', note: 'Listed beside every service', icon: 'lock'}, {text: 'Step-free access', note: 'Parking at the door', icon: 'truck'}]}),
      s('media', 'story', {title: 'A small practice, run by the people who work in it', text: 'Haven was opened by two doctors who wanted longer appointments. There are six of us now, and we still keep Friday afternoons free for calls.', items: [{image: m('hav-consult'), title: 'Before', text: 'We read your history before you arrive', to: 'shop'}, {image: '', title: 'During', text: 'You leave with a written plan', to: 'shop'}, {image: '', title: 'After', text: 'We call within the week', to: 'shop'}]}),
      s('tiles', 'services', {title: 'What we do', text: 'If something else would suit you better, we will say so and write the referral.', items: [['hav-visit', 'General practice', 'Longer consultations, health checks, prescriptions and referrals.', 'Appointments'], ['hav-treat', 'Physiotherapy', 'Assessment and hands-on treatment, with exercises you can keep up.', 'Appointments'], ['hav-move', 'Movement classes', 'Six people at most. A chair is always within reach.', 'Classes'], ['hav-rest', 'Recovery at home', 'Visits after surgery or illness, for as many weeks as you need.', 'Appointments']].map(([i, title, text, c]) => ({image: m(i), title, text, cta: 'View', to: `shop:${c}`, tag: ''}))}),
      s('stats', 'count', {title: '', items: [{title: '12', text: 'years in the same building, with most of the same patients'}, {title: '50 min', text: 'for every first appointment'}, {title: '94%', text: 'see the same doctor each visit'}, {title: '2 days', text: 'typical wait for an appointment'}, {title: '6', text: 'doctors and therapists'}]}, {bg: '#e9eff2', fg: '#16232c'}),
      s('journal', 'grid', {title: 'Practice notes', items: [{image: m('hav-meal'), title: 'Eating well when cooking feels like work', meta: '4 minute read', to: 'home'}, {image: m('hav-read'), title: 'What to bring to a first appointment', meta: '2 minute read', to: 'home'}, {image: m('hav-class'), title: 'Starting to move again after an injury', meta: '5 minute read', to: 'home'}]}),
      s('quotes', 'cards', {title: 'From patients'}),
      s('faq', 'lines', {title: 'Common questions', items: [{title: 'Do I need a referral?', text: 'No. You can book directly, and we will write to your doctor if you want us to.'}, {title: 'What should I bring?', text: 'A list of anything you take regularly, and any recent results.'}, {title: 'Can someone come with me?', text: 'Of course. There is room for a second chair in every consulting room.'}, {title: 'What if I need to cancel?', text: 'Let us know a day ahead and there is nothing to pay.'}]}),
      s('booking', 'card', {title: 'Request an appointment', text: 'Choose a day and time. We confirm by email within one working day.', image: m('hav-room'), services: 'General practice, Physiotherapy, Movement class, Not sure yet', cta: 'Send request'}),
      s('footer', 'ledger', {wordmark: 'Haven', legal: '© Haven', note: 'Weekdays, 8 am to 6 pm. In an emergency, call your local emergency number.', links: foot('Visit>Appointments>shop:Appointments', 'Visit>Classes>shop:Classes', 'Visit>Gift vouchers>shop:Gifts', 'Contact>Email>mailto:hello@example.com', 'Contact>Call>tel:0355500123')}, {bg: '#16232c', fg: '#e9eff2'}),
    ]),
  },
  {
    id: 'remix', name: 'Marlow', blurb: 'A fragrance and beauty house. Large portraits, one quiet card, plenty of white.', suits: 'Fragrance, beauty, jewellery, small luxury ranges',
    make: () => design('remix', 'Marlow', scents().map(x => ({...x, brand: 'Marlow'})), [
      s('header', 'atelier', {logo: 'Marlow', cta: '', links: links('Fragrance>shop:Fragrance', 'Colour>shop:Colour', 'Body>shop:Body')}),
      s('hero', 'still', {kicker: '', title: 'Paper Iris', text: 'Iris root, rice and clean linen. Our new eau de parfum.', cta: 'Discover the scent', to: 'shop:Fragrance', image: m('mar-hero')}),
      s('products', 'atelier', {title: 'Fragrance', text: '', cta: 'View all', to: 'shop:Fragrance', category: 'Fragrance', limit: 4, filters: false}),
      s('statement', 'letter', {title: 'The house', text: 'Marlow is a perfumer’s studio. We blend in batches of four hundred, let them rest for six weeks, and sell them when they are ready.', cta: '', to: 'home'}),
      s('tiles', 'pair', {title: '', items: [{image: m('mar-jars'), title: 'What goes in', text: 'Flowers, resins and woods from eleven growers, listed on every box.', cta: 'Fragrance', to: 'shop:Fragrance', tag: ''}, {image: m('mar-red'), title: 'Wear it close', text: 'Two drops at the wrist are enough.', cta: '', to: 'shop:Fragrance', tag: ''}]}),
      s('products', 'atelier', {title: 'Colour', text: '', cta: 'View all', to: 'shop:Colour', category: 'Colour', limit: 4, filters: false}),
      s('media', 'story', {kicker: '', title: 'Come and smell them', text: 'The studio is open three days a week. Try the whole collection on paper, then on skin, and take your time.', cta: 'Write to the studio', to: 'mailto:hello@example.com', items: [{image: m('mar-nose'), title: 'Open', text: 'Thursday to Saturday, 11 to 5', to: 'home'}, {image: '', title: 'Find us', text: '8 Example Street, first floor', to: 'home'}, {image: '', title: 'Samples', text: 'Three for 18, taken off your first bottle', to: 'home'}]}),
      s('newsletter', 'ruled', {title: 'Letters from the studio', text: 'Four a year, when a new scent is ready.', cta: 'Subscribe'}),
      s('footer', 'ledger', {wordmark: 'Marlow', legal: '© Marlow', note: 'Orders are packed by hand and leave within two working days.', links: foot('Shop>Fragrance>shop:Fragrance', 'Shop>Colour>shop:Colour', 'Shop>Body>shop:Body', 'Help>Delivery and returns', 'Help>Contact>mailto:hello@example.com', 'Elsewhere>Instagram>https://instagram.com')}),
    ]),
  },
];

export const blankDesign = (): Design => ({
  v: 1, name: 'My store', template: 'parade', currency: 'AUD', look: {...LOOKS.parade}, products: beauty().slice(0, 4).map(x => ({...x, brand: 'My store'})),
  sections: [s('header', 'saas', {logo: 'my store'}), s('hero', 'poster', {title: 'Your headline here', image: m('bottles-blush')}), s('products', 'gallery', {title: 'Shop', text: ''}), s('footer', 'quiet', {wordmark: 'My store'})],
});
export const newSection = (type: string, variant: string): Section => s(type, variant);
export {LOOKS};
