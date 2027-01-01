import type {Item, Look, Motion, Product, Section} from './model';
import {foot, links, m, p, s} from './template-tools';

/**
 * Eight designs built to be filmed: each opens on a scene of its own, keeps one strong colour idea,
 * and uses the Showreel blocks (storefront/show.ts) all the way down.
 */
export const SHOW_LOOKS: Record<string, Look> = {
  playhouse: {bg: '#fff1d6', surface: '#ffffff', text: '#24124a', muted: '#5f5180', line: '#ecd6ac', accent: '#ff5a36', onAccent: '#24124a', display: 'fredoka', weight: 600, mark: 'fredoka', body: 'nunito', radius: 34, button: 'pill', caps: false},
  supper: {bg: '#ffdcd2', surface: '#fff3ee', text: '#0d3b2c', muted: '#3f6355', line: '#e7b9ab', accent: '#0d3b2c', onAccent: '#ffdcd2', display: 'dmserif', mark: 'dmserif', body: 'instrument', radius: 20, button: 'pill', caps: false},
  haven: {bg: '#d9eef6', surface: '#ffffff', text: '#082f42', muted: '#3c5f70', line: '#b4d3df', accent: '#ff7d5e', onAccent: '#082f42', display: 'outfit', weight: 500, mark: 'outfit', body: 'outfit', radius: 36, button: 'pill', caps: false},
  aster: {bg: '#f1efe9', surface: '#ffffff', text: '#0f1014', muted: '#55565c', line: '#d2cfc6', accent: '#2340ff', onAccent: '#ffffff', display: 'archivo', weight: 800, mark: 'archivo', body: 'archivo', radius: 10, button: 'soft', caps: false},
  stacked: {bg: '#ffb800', surface: '#fff4d6', text: '#1d0f06', muted: '#5f3f12', line: '#dd9c00', accent: '#d91f16', onAccent: '#ffffff', display: 'archivoblack', mark: 'archivoblack', body: 'rubik', radius: 26, button: 'pill', caps: true},
  aldwin: {bg: '#e5e2d3', surface: '#f6f4ea', text: '#20261a', muted: '#565d48', line: '#c5c3b0', accent: '#3c4a25', onAccent: '#f1efdf', display: 'instrument', weight: 600, mark: 'instrument', body: 'instrument', radius: 14, button: 'pill', caps: false},
  osteria: {bg: '#cf2318', surface: '#fff1de', text: '#fff1de', muted: '#ffd6bf', line: '#e2604f', accent: '#fff1de', onAccent: '#b41a10', display: 'anton', mark: 'anton', body: 'worksans', radius: 0, button: 'square', caps: true},
  carrow: {bg: '#f3c6a6', surface: '#fbe6d6', text: '#35130a', muted: '#6d4030', line: '#dda986', accent: '#35130a', onAccent: '#ffdcc2', display: 'syne', weight: 700, mark: 'syne', body: 'jost', radius: 18, button: 'pill', caps: false},
};
export const SHOW_MOTIONS: Record<string, Partial<Motion>> = {
  playhouse: {hover: 'none'}, supper: {hover: 'zoom'}, haven: {hover: 'none'}, aster: {hover: 'none'}, stacked: {hover: 'none'}, aldwin: {hover: 'none'}, osteria: {hover: 'none'}, carrow: {hover: 'none'},
};

type Row = [image: string, title: string, text?: string, to?: string, color?: string, ink?: string, cta?: string];
const rows = (...r: Row[]): Item[] => r.map(([image, title, text = '', to = 'shop', color = '', ink = '', cta = '']) => ({image: image && m(image), title, text, to, color, ink, cta, tag: ''}));
const words = (...w: string[]): Item[] => w.map(x => {const [label, image = ''] = x.split('|'); return {label, image: image && m(image)};});
const steps = (...w: [icon: string, text: string, note: string][]): Item[] => w.map(([icon, text, note]) => ({icon, text, note, cta: '', to: 'home'}));
const figures = (...w: [title: string, text: string][]): Item[] => w.map(([title, text]) => ({title, text, icon: 'star'}));
const voices = (...w: [text: string, meta: string][]): Item[] => w.map(([text, meta]) => ({title: 'Sample customer', meta, text, image: ''}));
const of = (c: string) => `shop:${c}`;
const MAIL = 'mailto:hello@example.com', CALL = 'tel:+61000000000';

export const SHOW: {id: string; name: string; blurb: string; suits: string; products: () => Product[]; sections: () => Section[]}[] = [
  {
    id: 'playhouse', name: 'Playhouse', blurb: 'Wooden animals that swim, walk and roll in on floods of colour.', suits: 'Toys, children, gifts, craft makers',
    products: () => [
      p('Little Elephant', 'Animals', 34, 'cut-elephant', {id: 'toy-elephant', word: 'elephant', tagline: 'From 18 months, carved beech', badge: 'Most loved', rating: 4.9, reviews: 318, swatches: ['#ffc42e']}),
      p('Blue Whale', 'Animals', 32, 'cut-whale', {id: 'toy-whale', word: 'whale', tagline: 'From 18 months, stained ash', rating: 4.8, reviews: 204, swatches: ['#8fd2ff']}),
      p('Reef Fish', 'Animals', 28, 'cut-fish', {id: 'toy-fish', word: 'fish', tagline: 'From 18 months, two colours', rating: 4.9, reviews: 176, swatches: ['#a7e3c0']}),
      p('Crocodile', 'Animals', 30, 'cut-crocodile', {id: 'toy-crocodile', word: 'croc', tagline: 'From 18 months, grins at everyone', rating: 4.7, reviews: 143, swatches: ['#ffb0cf']}),
      p('Dinosaur Set', 'Sets', 84, 'wood-dinosaurs', {id: 'toy-dinosaurs', tagline: 'From 3 years, three pieces', badge: 'New', rating: 4.9, reviews: 167}),
      p('Plain Blocks', 'Building', 56, 'wood-blocks', {id: 'toy-blocks', tagline: 'From 2 years, sixty pieces', rating: 4.8, reviews: 251}),
      p('Counting Rings', 'First toys', 44, 'wood-counting', {id: 'toy-counting', tagline: 'From 2 years, one to five', rating: 4.8, reviews: 121}),
      p('Safari Set', 'Sets', 92, 'wood-safari', {id: 'toy-safari', tagline: 'From 18 months, three pieces', rating: 4.9, reviews: 98}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Playhouse', cta: 'Find a gift', ctaTo: of('Sets'), links: links('Animals>shop:Animals', 'Building>shop:Building', 'First toys>shop:First toys', 'Sets>shop:Sets')}),
      s('hero', 'flood', {frames: rows(
        ['cut-elephant', 'Stomp', 'The little elephant, 34', 'product:toy-elephant', '#ffb80f', '#d8310f', 'Take it home'],
        ['cut-whale', 'Splash', 'The blue whale, 32', 'product:toy-whale', '#6cc4ff', '#14308c', 'Take it home'],
        ['cut-fish', 'Wiggle', 'The reef fish, 28', 'product:toy-fish', '#16835f', '#ffe08a', 'Take it home'],
        ['cut-crocodile', 'Snap', 'The crocodile, 30', 'product:toy-crocodile', '#ff9ac1', '#8a1550', 'Take it home'],
      )}),
      s('statement', 'ink', {title: 'Nine people in a small workshop carve wooden animals that outlive the sofa and the dog.', text: 'Every one is cut from a single piece, so there is nothing to come loose and nothing to swallow.', image: m('cut-crocodile'), image2: m('cut-fish')}),
      s('products', 'pop', {title: 'Pick a friend', text: '', cta: 'All toys', limit: 8, filters: true}),
      s('logos', 'bands', {items: words('Chew it|cut-whale', 'Drop it|cut-elephant', 'Share it|cut-fish', 'Hand it down|cut-crocodile')}),
      s('perks', 'path', {title: 'How an elephant happens', intro: '', items: steps(['pen', 'Someone draws it', 'Forty pencil sketches, then one that makes us laugh.'], ['settings', 'We cut it in one go', 'From a single block of beech, dried for two years.'], ['palette', 'It gets its colours', 'Water-based stain, safe to chew.'], ['gift', 'Off it goes', 'Wrapped in paper with cotton string.'])}),
      s('tiles', 'slats', {title: 'How old are they?', text: '', items: rows(['wood-hands', 'One and a half', 'Big shapes for small hands.', of('Animals')], ['wood-tower', 'Two', 'Things to stack, then knock over.', of('Building')], ['wood-table', 'Three', 'Sets with a story in them.', of('Sets')], ['wood-solitaire', 'Five and up', 'Games with rules, and ways around them.', of('First toys')])}, {bg: '#8fd2ff'}),
      s('quotes', 'lean', {title: 'Heard at bedtime', items: voices(['Replace this with a real parent. One odd, true detail beats ten stars.', 'Your customer, their suburb'], ['Ask after the first birthday. That is when people have stories.', 'Your customer, their suburb'], ['Short ones work best on a phone.', 'Your customer, their suburb'], ['Add a small photo and it reads as real, because it is.', 'Your customer, their suburb'])}),
      s('newsletter', 'morph', {title: 'New animals, twice a year', text: 'One letter when they are ready to leave the workshop.', cta: 'Tell me'}),
      s('footer', 'big', {wordmark: 'Playhouse', legal: '© Playhouse', note: 'Workshop open Thursday to Saturday, ten until four.', links: foot('Shop>Animals>shop:Animals', 'Shop>Building>shop:Building', 'Shop>Sets>shop:Sets', 'Help>Repairs', 'Help>Delivery', 'Hello>Email>' + MAIL, 'Hello>Instagram>https://instagram.com')}),
    ],
  },
  {
    id: 'supper', name: 'Supper', blurb: 'Walk in through an arched door, sit down, read the menu, book the table.', suits: 'Restaurants, cafés, wine bars, takeaway',
    products: () => [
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
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Supper', cta: 'Order for pickup', ctaTo: 'shop', links: links('Menu>shop', 'Mains>shop:Mains', 'Wine>shop:Wine')}),
      s('hero', 'door', {shape: 'arch', kicker: 'Lunch Wednesday to Sunday. Dinner Tuesday to Saturday.', title: 'Come in, sit down', inside: 'Forty seats and one long table', text: 'The menu is short and changes when the market does.', cta: 'See the menu', to: 'shop', cta2: 'Call to book', to2: CALL, image: m('sup-room')}),
      s('statement', 'ink', {title: 'Pasta is rolled before lunch, bread comes out at four, and the wine list fits on one page.', text: '', image: m('cut-gemelli'), image2: m('sup-bread')}),
      s('media', 'chapters', {title: 'A day in the kitchen', items: rows(['sup-bread', 'Four', 'The ovens go on. Rye first, then wheat.'], ['sup-ravioli', 'Ten', 'Eighty ravioli an hour, two pairs of hands.'], ['sup-pass', 'Six', 'First plates. Nobody talks much.'], ['sup-glasses', 'Late', 'Somebody opens the good one.'])}),
      s('products', 'menu', {title: 'Tonight', text: 'Tell us about allergies when you order. The kitchen can change most plates.', cta: 'Order for pickup', limit: 12, filters: false}, {bg: '#0d3b2c', fg: '#ffdcd2'}),
      s('tiles', 'slide', {title: 'Coming out now', text: 'Five plates we would order ourselves.', items: rows(['sup-hero', 'The rib', 'For two, rested for half an hour'], ['sup-wine', 'The pour', 'One glass, or three'], ['sup-table', 'The long table', 'Sixteen seats, one menu'], ['sup-clams', 'The clams', 'Cider, peas, charred shallot'], ['sup-pasta', 'The gemelli', 'Slow tomatoes, good oil'])}),
      s('quotes', 'lean', {title: 'Overheard', items: voices(['Replace this with a real guest. Name the dish they loved.', 'Your guest, table four'], ['Ask on the way out, when they are still happy.', 'Your guest, the window'], ['One line is plenty.', 'Your guest, the bench'])}),
      s('booking', 'ticket', {title: 'Save me a seat', text: 'We confirm by email. For more than eight people, please call.', image: m('sup-room'), services: 'Dinner, Lunch', times: '12:00 pm, 1:30 pm, 5:30 pm, 7:00 pm, 8:30 pm', guests: true, cta: 'Request table'}, {bg: '#e5482d', fg: '#26080a'}),
      s('footer', 'big', {wordmark: 'Supper', legal: '© Supper', note: '14 Example Lane. Step-free from the lane.', links: foot('Eat>Menu>shop', 'Eat>Wine>shop:Wine', 'Contact>Email>' + MAIL, 'Contact>Call>' + CALL, 'Elsewhere>Instagram>https://instagram.com')}),
    ],
  },
  {
    id: 'haven', name: 'Haven', blurb: 'A clinic that breathes: a circle opens into the room, then care explained step by step.', suits: 'Clinics, practices, care, any service by appointment',
    products: () => [
      p('First Appointment', 'Appointments', 180, 'hav-visit', {tagline: '50 minutes with a doctor'}),
      p('Follow-Up', 'Appointments', 95, 'hav-desk', {tagline: '20 minutes, in person or by phone'}),
      p('Physiotherapy', 'Appointments', 130, 'hav-treat', {tagline: '40 minutes, assessment included'}),
      p('Small Group Movement', 'Classes', 28, 'hav-class', {tagline: 'Six people, weekday mornings'}),
      p('Gift Voucher', 'Gifts', 100, 'hav-home', {tagline: 'Valid for three years', options: ['$100', '$200', '$400']}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Haven', cta: 'Book a visit', ctaTo: of('Appointments'), links: links('Appointments>shop:Appointments', 'Classes>shop:Classes', 'Gift vouchers>shop:Gifts')}),
      s('hero', 'door', {shape: 'round', kicker: 'A small medical practice. New patients welcome.', title: 'Take a breath', inside: 'We have time to listen', text: 'Fifty minutes for a first visit, and the same doctor every time.', cta: 'Book a visit', to: of('Appointments'), cta2: 'See the fees', to2: 'shop', image: m('hav-hero')}),
      s('statement', 'ink', {title: 'Two doctors wanted longer appointments, so they opened a practice where nobody watches the clock.', text: 'There are six of us now. We still keep Friday afternoons free for calls.', cta: '', image: m('hav-consult'), image2: m('hav-read')}),
      s('tiles', 'deck', {title: 'What we do', text: '', items: rows(['hav-visit', 'General practice', 'Longer consultations, health checks, prescriptions and referrals.', of('Appointments'), '#ffffff', '', 'See times'], ['hav-treat', 'Physio', 'Hands-on treatment, with exercises you can keep up.', of('Appointments'), '#ff7d5e', '#082f42', 'See times'], ['hav-move', 'Movement', 'Six people at most. A chair is always within reach.', of('Classes'), '#082f42', '#d9eef6', 'Join a class'], ['hav-rest', 'Care at home', 'Visits after surgery or illness, for as long as you need.', of('Appointments'), '#ffe08f', '#082f42', 'Ask about it'])}),
      s('perks', 'path', {title: 'Your first visit', intro: '', items: steps(['phone', 'You book', 'No referral needed. Online or by phone.'], ['clipboard', 'We read first', 'Your history is read before you arrive.'], ['stethoscope', 'We talk', 'Fifty minutes, one doctor, a written plan.'], ['care', 'We call you', 'Within the week, to see how it is going.'])}),
      s('stats', 'wave', {title: 'In plain numbers', items: figures(['50 min', 'for every first appointment'], ['2 days', 'typical wait'], ['6', 'doctors and therapists'], ['94%', 'see the same doctor each visit'])}, {bg: '#082f42', fg: '#d9eef6'}),
      s('quotes', 'lean', {title: 'From patients', items: voices(['Replace this with a real patient, with their permission.', 'First name only is fine'], ['What changed for them matters more than what we did.', 'First name only is fine'], ['Keep it short and kind.', 'First name only is fine'])}),
      s('faq', 'lines', {title: 'Good to know', items: [{title: 'Do I need a referral?', text: 'No. You can book directly, and we will write to your doctor if you want us to.'}, {title: 'What should I bring?', text: 'A list of anything you take regularly, and any recent results.'}, {title: 'Can someone come with me?', text: 'Of course. There is room for a second chair in every consulting room.'}, {title: 'What if I need to cancel?', text: 'Let us know a day ahead and there is nothing to pay.'}]}),
      s('booking', 'ticket', {title: 'When suits you?', text: 'Choose a day and time. We confirm by email within one working day.', image: m('hav-home'), services: 'General practice, Physiotherapy, Movement class, Not sure yet', cta: 'Send request'}),
      s('footer', 'big', {wordmark: 'Haven', legal: '© Haven', note: 'Weekdays, 8 am to 6 pm. In an emergency, call your local emergency number.', links: foot('Visit>Appointments>shop:Appointments', 'Visit>Classes>shop:Classes', 'Visit>Gift vouchers>shop:Gifts', 'Contact>Email>' + MAIL, 'Contact>Call>' + CALL)}),
    ],
  },
  {
    id: 'aster', name: 'Aster', blurb: 'Fly through the name, into the room, and out into the work.', suits: 'Consultancies, studios, portfolios, professional services',
    products: () => [
      p('Strategy Day', 'Workshops', 1450, 'ast-n1', {tagline: 'One day, up to eight people', rating: 4.9, reviews: 46}),
      p('Brand Review', 'Reviews', 890, 'ast-w3', {tagline: 'Written, with a call to follow', rating: 4.8, reviews: 61, badge: 'Popular'}),
      p('Pricing Workshop', 'Workshops', 980, 'ast-n2', {tagline: 'Half a day on what to charge', rating: 4.7, reviews: 33}),
      p('Website Review', 'Reviews', 560, 'ast-w1', {tagline: 'Forty notes, in order of effect', rating: 4.8, reviews: 88}),
      p('Launch Plan', 'Reviews', 1200, 'ast-w2', {tagline: 'Eight weeks, on one page', rating: 4.6, reviews: 27}),
      p('Monthly Advice', 'Retainers', 640, 'ast-n3', {tagline: 'Two calls and a direct line', rating: 4.9, reviews: 52}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Aster', cta: 'Talk to us', ctaTo: MAIL, links: links('Workshops>shop:Workshops', 'Reviews>shop:Reviews', 'Retainers>shop:Retainers')}),
      s('hero', 'through', {kicker: 'Advice and design for companies of five to fifty people.', title: 'ASTER', inside: 'Bring the hard question', text: 'Nine advisers and designers. We join for a season and leave you something you can run without us.', cta: 'Book a strategy day', to: of('Workshops'), cta2: '', image: m('ast-hero')}),
      s('statement', 'ink', {title: 'We take four companies at a time, pick the two things worth doing this year, and stop the rest.', text: '', image: m('mon-news1'), image2: m('ast-n2')}),
      s('tiles', 'slide', {title: 'Recent work', text: 'Names, shops, launches and the odd rescue.', items: rows(['mon-work1', 'Paper Lane', 'Campaign'], ['ast-w2', 'Morrow Paper', 'Packaging'], ['mon-work3', 'Vela Halls', 'Identity'], ['ast-w6', 'Post Office', 'Stationery'], ['mon-work2', 'Lumen', 'Launch'], ['ast-w3', 'Northside Desk', 'Website'])}),
      s('tiles', 'deck', {title: 'Three ways in', text: '', items: rows(['ast-n1', 'A day', 'Up to eight people in one room. You leave with a plan on one page.', of('Workshops'), '#2340ff', '#ffffff', 'Workshops'], ['lin-hero2', 'A review', 'We read everything and send forty notes, in order of effect.', of('Reviews'), '#0f1014', '#f1efe9', 'Reviews'], ['mon-about', 'A season', 'Three months alongside your team, with a direct line.', of('Retainers'), '#ffd23d', '#0f1014', 'Retainers'])}),
      s('stats', 'wave', {title: 'Since we opened', items: figures(['84', 'companies, most of them still friends'], ['9', 'people on the team'], ['4', 'companies at a time'], ['12 wks', 'in a season'])}),
      s('statement', 'curtain', {title: 'Ask us anything', text: 'The first call is half an hour and costs nothing.', cta: 'Write to us', to: MAIL, image: m('mon-news3')}),
      s('newsletter', 'morph', {title: 'One useful letter a month', text: 'What we learned, and what we got wrong.', cta: 'Send it'}, {bg: '#ffd23d', fg: '#0f1014'}),
      s('footer', 'big', {wordmark: 'Aster', legal: '© Aster', note: 'Advice and design, one season at a time.', links: foot('Services>Workshops>shop:Workshops', 'Services>Reviews>shop:Reviews', 'Services>Retainers>shop:Retainers', 'Contact>Email>' + MAIL, 'Contact>LinkedIn>https://linkedin.com')}),
    ],
  },
  {
    id: 'stacked', name: 'Stacked', blurb: 'A burger that comes apart as you scroll, then lands with the price on it.', suits: 'Burgers, pizza, takeaway, food trucks',
    products: () => [
      p('The Double', 'Burgers', 17, 'cut-double', {word: 'double', tagline: 'Two patties, cheese, lettuce, tomato', badge: 'Best seller', rating: 4.9, reviews: 812, swatches: ['#ff8a1f']}),
      p('Hot Chick', 'Chicken', 16.5, 'cut-chicken', {word: 'hot', tagline: 'Buttermilk thigh, cheese, chilli', badge: 'Hot', rating: 4.8, reviews: 421, swatches: ['#ff6b4a']}),
      p('Garden Pizza', 'Pizza', 24, 'cut-pizza', {word: 'pizza', tagline: 'Spinach, feta, roast peppers', rating: 4.6, reviews: 188, swatches: ['#8fca5a']}),
      p('Cookie Sundae', 'Sweet', 11, 'cut-sundae', {word: 'sundae', tagline: 'Vanilla, wafers, chocolate cookies', rating: 4.9, reviews: 233, swatches: ['#ffb3c7']}),
      p('Mango Smoothie', 'Drinks', 9.5, 'cut-smoothie', {word: 'mango', tagline: 'Mango, kiwi, yoghurt', rating: 4.7, reviews: 142, swatches: ['#7ad0ff']}),
      p('Bacon Stack', 'Burgers', 18.5, 'cut-burger', {word: 'bacon', tagline: 'Bacon, red onion, house sauce', rating: 4.8, reviews: 540, swatches: ['#ffd75e']}),
      p('Mushroom Melt', 'Burgers', 17.5, 'cut-cheeseburger', {word: 'melt', tagline: 'Fried mushrooms, garlic mayo', rating: 4.7, reviews: 305, swatches: ['#e9d2b4']}),
      p('Tenders, box of ten', 'Chicken', 19, 'cut-nuggets', {word: 'crunch', tagline: 'With lime and two dips', rating: 4.8, reviews: 266, swatches: ['#bfe38a']}),
      p('Lunch Wraps', 'Wraps', 14, 'cut-wraps', {word: 'wraps', tagline: 'Three halves, mixed fillings', rating: 4.5, reviews: 97, swatches: ['#ffb9a0']}),
      p('Party Donut', 'Sweet', 6, 'cut-donut', {word: 'donut', tagline: 'Strawberry glaze, sprinkles', rating: 4.8, reviews: 311, swatches: ['#b9a7ff']}),
      p('Lime Soda', 'Drinks', 5.5, 'cut-soda-lime', {word: 'soda', tagline: 'Cold, sharp, not too sweet', rating: 4.6, reviews: 84, swatches: ['#9fe0d0']}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Stacked', cta: 'Order now', ctaTo: 'shop', links: links('Burgers>shop:Burgers', 'Chicken>shop:Chicken', 'Pizza>shop:Pizza', 'Sweet>shop:Sweet', 'Drinks>shop:Drinks')}),
      s('hero', 'apart', {title: 'Stacked', text: 'The Bacon Stack. Smashed, melted and built while you watch.', cta: 'Order one', to: of('Burgers'), cta2: '', object: m('cut-burger'), stamp: '$18.50'}),
      s('logos', 'bands', {items: words('Smash|cut-cheeseburger', 'Melt|cut-pizza', 'Crunch|cut-nuggets', 'Repeat|cut-double')}),
      s('products', 'stage', {title: 'Hungry for', limit: 5}),
      s('tiles', 'deck', {title: 'Deals, piled up', text: '', items: rows(['cut-combo', 'The combo', 'Any burger, hot chips and a cold drink for 22.', of('Burgers'), '#d91f16', '#fff4d6', 'Get it'], ['cut-nuggets', 'Box night', 'Twenty tenders, four dips, one film.', of('Chicken'), '#1d0f06', '#ffb800', 'Get it'], ['cut-pizza', 'Pizza pair', 'Two pizzas on a Friday for 40.', of('Pizza'), '#fff4d6', '#1d0f06', 'Get it'])}),
      s('products', 'pop', {title: 'The whole board', text: 'Cooked when you order. Ready in twelve minutes.', cta: 'Full menu', limit: 11, filters: true}, {bg: '#fff4d6', fg: '#1d0f06'}),
      s('stats', 'wave', {title: 'Every single day', items: figures(['12 min', 'from your order to your hands'], ['4', 'ways to do chips'], ['11 am', 'until late'], ['0', 'frozen patties'])}, {bg: '#1d0f06', fg: '#ffb800'}),
      s('newsletter', 'morph', {title: 'Free chips, first order', text: 'Join and we send the code.', cta: 'Send it'}),
      s('footer', 'big', {wordmark: 'Stacked', legal: '© Stacked', note: '88 Example Road, corner window. Open until late.', links: foot('Menu>Burgers>shop:Burgers', 'Menu>Chicken>shop:Chicken', 'Menu>Pizza>shop:Pizza', 'Find us>Call>' + CALL, 'Find us>Email>' + MAIL, 'Find us>Instagram>https://instagram.com')}),
    ],
  },
  {
    id: 'aldwin', name: 'Aldwin', blurb: 'A tilted wall of rooms that lands flat, with chapters and a shop behind it.', suits: 'Interiors, builders, studios, trades with photos to show',
    products: () => [
      p('Cloud Armchair', 'Furniture', 1480, 'cut-sofa', {word: 'cloud', tagline: 'Boiled wool over a beech frame', badge: 'Made to order', rating: 4.9, reviews: 41, swatches: ['#c9cfae']}),
      p('Cord Dining Chair', 'Furniture', 420, 'iris-chair', {word: 'cord', tagline: 'Solid oak, woven seat', rating: 4.8, reviews: 88}),
      p('Stoneware Set', 'Objects', 180, 'iris-ceramic', {word: 'stone', tagline: 'Five pieces, glazed by hand', rating: 4.7, reviews: 63}),
      p('Plinth Mug', 'Objects', 32, 'mug-plinth', {word: 'plinth', tagline: 'Holds 300 ml', rating: 4.8, reviews: 120}),
      p('Loop Vase', 'Objects', 95, 'iris-loop', {word: 'loop', tagline: 'One stem is enough', rating: 4.9, reviews: 57}),
      p('Stone Jar', 'Objects', 58, 'jar-stone', {word: 'jar', tagline: 'Lidded, for the bathroom or kitchen', rating: 4.6, reviews: 34}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Aldwin', cta: 'Start a project', ctaTo: MAIL, links: links('Furniture>shop:Furniture', 'Objects>shop:Objects', 'Shop all>shop')}),
      s('hero', 'wall', {kicker: '', title: 'Rooms with a bit of nerve', text: 'Aldwin plans, builds and furnishes homes. Eleven rooms at a time, never more.', cta: 'Start a project', to: MAIL, cta2: 'Shop the pieces', to2: 'shop', inside: 'Every room here is lived in', frames: rows(['sunroom', ''], ['lounge-art', ''], ['room-white', ''], ['chairs-teal', ''], ['iris-chair', ''], ['hav-home', ''], ['iris-ceramic', ''], ['sup-room', ''], ['studio-plans', ''], ['iris-loop', ''], ['mug-plinth', ''], ['sofa-rest', ''])}),
      s('media', 'chapters', {title: 'How a room comes together', items: rows(['studio-plans', 'Draw', 'A morning in the room, watching where the light goes. Then a pencil.'], ['chairs-teal', 'Choose', 'Three chairs to sit in for twenty minutes each.'], ['lounge-art', 'Live', 'We come back after a season and move the lamp.'])}),
      s('statement', 'ink', {title: 'A good room has one brave thing in it and a great many quiet ones.', text: '', image: m('cut-sofa'), image2: m('iris-loop')}),
      s('tiles', 'slats', {title: 'Lately', text: '', items: rows(['sunroom', 'The sun house', 'Four arches, eleven plants, one long lunch.'], ['room-white', 'Flat nine', 'Forty square metres that feel like seventy.'], ['lounge-art', 'Grey street', 'A quiet room around one loud painting.'], ['chairs-teal', 'The back room', 'For cards, mostly.'], ['hav-home', 'Winter flat', 'Long curtains, low lamps.'])}),
      s('products', 'pop', {title: 'Take a piece home', text: '', cta: 'Shop all', limit: 6, filters: false}, {bg: '#3c4a25', fg: '#f1efdf'}),
      s('stats', 'wave', {title: 'Twelve years of it', items: figures(['137', 'rooms finished'], ['11', 'at a time'], ['6', 'joiners in our own shop'])}),
      s('statement', 'curtain', {title: 'Show us the room', text: 'Send three photos and one thing you would never change.', cta: 'Start a project', to: MAIL, image: m('sunroom')}),
      s('footer', 'big', {wordmark: 'Aldwin', legal: '© Aldwin', note: 'The studio is open on Thursdays. Bring a floor plan.', links: foot('Shop>Furniture>shop:Furniture', 'Shop>Objects>shop:Objects', 'Studio>Email>' + MAIL, 'Studio>Call>' + CALL, 'Elsewhere>Instagram>https://instagram.com')}),
    ],
  },
  {
    id: 'osteria', name: 'Osteria', blurb: 'Plates roll past on a giant wheel while the names change above them.', suits: 'Italian, bistro, pizza, any kitchen with good-looking plates',
    products: () => [
      p('Rib of Beef', 'Mains', 110, 'cut-steak', {id: 'ost-beef', word: 'beef', tagline: 'For two, one kilo, rested', badge: 'To share', rating: 4.9, reviews: 212, swatches: ['#ffc3a8']}),
      p('Gemelli al Pomodoro', 'Pasta', 27, 'cut-gemelli', {id: 'ost-gemelli', word: 'gemelli', tagline: 'Slow tomatoes, garlic, basil', rating: 4.8, reviews: 341, swatches: ['#ffd978']}),
      p('Clams and Peas', 'To start', 24, 'cut-clams', {id: 'ost-clams', word: 'clams', tagline: 'Steamed in cider, charred shallot', rating: 4.7, reviews: 156, swatches: ['#c4dca0']}),
      p('Chicken al Mattone', 'Mains', 34, 'cut-grill', {id: 'ost-chicken', word: 'mattone', tagline: 'Pressed under a brick, green beans', rating: 4.8, reviews: 198, swatches: ['#f7b58a']}),
      p('Tiramisu', 'Dolci', 16, 'cut-tiramisu', {id: 'ost-tiramisu', word: 'tiramisu', tagline: 'Spooned from the dish', rating: 5, reviews: 407, swatches: ['#e8cdb4']}),
      p('Olive Pizza', 'Pizza', 26, 'cut-pizza', {id: 'ost-pizza', word: 'pizza', tagline: 'Forty hours of dough', rating: 4.7, reviews: 289, swatches: ['#ffb199']}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Osteria', cta: 'Order in', ctaTo: 'shop', links: links('Pasta>shop:Pasta', 'Mains>shop:Mains', 'Pizza>shop:Pizza', 'Dolci>shop:Dolci')}, {bg: '#fff1de', fg: '#8f130b'}),
      s('hero', 'wheel', {kicker: '', cta: 'Order in', to: 'shop', frames: rows(['cut-steak', 'Rib of beef', 'For two. Rested for half an hour.', 'product:ost-beef'], ['cut-gemelli', 'Gemelli', 'Slow tomatoes. Good oil.', 'product:ost-gemelli'], ['cut-clams', 'Clams', 'Cider, peas, charred shallot.', 'product:ost-clams'], ['cut-grill', 'Mattone', 'Chicken, pressed under a brick.', 'product:ost-chicken'], ['cut-tiramisu', 'Tiramisu', 'One dish. Bring spoons.', 'product:ost-tiramisu'])}),
      s('logos', 'bands', {items: words('Mangia', 'Bevi|cut-gemelli', 'Parla|cut-clams', 'Ancora|cut-tiramisu')}, {bg: '#cf2318', fg: '#ffb52e'}),
      s('statement', 'ink', {title: 'The kitchen is open, the music is loud and the last order is whenever you stop asking.', text: '', image: m('sup-wine'), image2: m('cut-steak')}),
      s('products', 'pop', {title: 'Eat this', text: '', cta: 'All of it', limit: 6, filters: false}, {bg: '#fff1de', fg: '#8f130b'}),
      s('tiles', 'slats', {title: 'Where you sit', text: '', items: rows(['dining-room', 'The floor', 'Loud, warm, near the kitchen.'], ['sup-wine', 'The bar', 'No booking. Pull up a stool.'], ['chef-steam', 'The pass', 'Two seats, right in the steam.'], ['sup-glasses', 'The yard', 'Until it gets cold, and a bit after.'])}),
      s('statement', 'curtain', {title: 'Open late', text: 'Every night but Monday, five until the candles go.', cta: 'Call us', to: CALL, image: m('dining-room')}),
      s('booking', 'ticket', {title: 'Get a table', text: 'We hold it for fifteen minutes. We are soft, so maybe twenty.', image: m('sup-pass'), services: 'Dinner, Birthday, First date', times: '5:30 pm, 7:00 pm, 8:30 pm, 10:00 pm', guests: true, cta: 'Hold it'}, {bg: '#ffb52e', fg: '#4a0a06'}),
      s('footer', 'big', {wordmark: 'Osteria', legal: '© Osteria', note: 'Down the lane, second red door.', links: foot('Eat>Pasta>shop:Pasta', 'Eat>Mains>shop:Mains', 'Eat>Dolci>shop:Dolci', 'Contact>Call>' + CALL, 'Contact>Email>' + MAIL, 'Elsewhere>Instagram>https://instagram.com')}),
    ],
  },
  {
    id: 'carrow', name: 'Carrow', blurb: 'Opens like a title sequence, then hangs the bag in front of you.', suits: 'Bags, shoes, fashion, one-product launches',
    products: () => [
      p('The Carry', 'Bags', 340, 'cut-bag-tan', {word: 'carry', tagline: 'Full-grain leather, one long seam', badge: 'Our first', rating: 4.9, reviews: 212, swatches: ['#f0a873']}),
      p('The Clay', 'Bags', 285, 'cut-bag-clay', {word: 'clay', tagline: 'Small, structured, long strap', rating: 4.8, reviews: 126, swatches: ['#a9c0a0']}),
      p('The Plum', 'Bags', 310, 'cut-bag-plum', {word: 'plum', tagline: 'Opens flat, holds a laptop', badge: 'New', rating: 4.7, reviews: 74, swatches: ['#c9b6e4']}),
      p('The Court', 'Shoes', 260, 'cut-heels', {word: 'court', tagline: 'Nine centimetres, steadier than it looks', rating: 4.6, reviews: 91, options: ['36', '37', '38', '39', '40'], swatches: ['#f5d37a']}),
      p('The Ruby', 'Bags', 295, 'bag-red', {word: 'ruby', tagline: 'Glazed, with a turn lock', rating: 4.8, reviews: 58}),
      p('The Long Boot', 'Shoes', 480, 'boots-red', {word: 'boot', tagline: 'To the knee, side zip', rating: 4.7, reviews: 49, options: ['36', '37', '38', '39', '40']}),
      p('The Wedge', 'Shoes', 220, 'wedge-tan', {word: 'wedge', tagline: 'Cork under leather', rating: 4.5, reviews: 37, options: ['36', '37', '38', '39', '40']}),
    ],
    sections: () => [
      s('header', 'capsule', {logo: 'Carrow', cta: '', links: links('Bags>shop:Bags', 'Shoes>shop:Shoes', 'Everything>shop')}),
      s('hero', 'reel', {kicker: '', title: 'Carry it for years', text: 'Cut and stitched in small runs. We repair every one, for as long as you own it.', cta: 'Shop the bags', to: of('Bags'), cta2: '', object: m('cut-bag-tan'), frames: rows(['bag-terracotta', 'Cut'], ['cut-bag-clay', '', '', '', '#a9c0a0'], ['', 'Stitch', '', '', '#35130a', '#ffb98d'], ['bag-red', ''], ['', 'Carry', '', '', '#e8632c', '#35130a'])}),
      s('products', 'stage', {title: 'The bags', category: 'Bags', limit: 3}),
      s('statement', 'ink', {title: 'One hide, one seam, one pair of hands. Then it is yours to scratch, soak and mend.', text: '', image: m('cut-bag-clay'), image2: m('cut-heels')}),
      s('media', 'chapters', {title: 'Made slowly', items: rows(['bag-tan', 'Hide', 'Tanned with bark for six weeks. It darkens where you hold it.'], ['bag-terracotta', 'Seam', 'Waxed linen thread, twelve stitches to the inch.'], ['model-ruched', 'Life', 'Send it back when a corner goes. We like seeing them again.'])}),
      s('products', 'pop', {title: 'Everything', text: '', cta: 'Shop all', limit: 8, filters: true}, {bg: '#fbe6d6', fg: '#35130a'}),
      s('tiles', 'slide', {title: 'Out with it', text: 'Worn, not modelled.', items: rows(['bags-peach', 'Monday', 'Two, in case', of('Bags')], ['boots-red', 'Thursday', 'The long boot', of('Shoes')], ['bags-floor', 'Friday', 'All of them', of('Bags')], ['boots-tan', 'Saturday', 'Heel and hide', of('Shoes')], ['model-pink', 'Sunday', 'Red, obviously', of('Bags')])}),
      s('newsletter', 'morph', {title: 'Small runs go fast', text: 'We write the day before the next one.', cta: 'Tell me first'}, {bg: '#e8632c', fg: '#35130a'}),
      s('footer', 'big', {wordmark: 'Carrow', legal: '© Carrow', note: 'Free repairs for as long as you own it.', links: foot('Shop>Bags>shop:Bags', 'Shop>Shoes>shop:Shoes', 'Help>Repairs>' + MAIL, 'Help>Delivery', 'Elsewhere>Instagram>https://instagram.com')}),
    ],
  },
];
