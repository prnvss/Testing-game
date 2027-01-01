<?php
// What the shop can change: services, shops, barbers, rules and website words.
if (!defined('ABSPATH')) exit;

function bx_table() { global $wpdb; return $wpdb->prefix . 'bx_bookings'; }

function bx_defaults() {
    $week = [1 => '09:00-17:30', 2 => '09:00-17:30', 3 => '09:00-17:30', 4 => '09:00-21:00', 5 => '09:00-17:30', 6 => '09:00-17:00', 7 => '11:00-17:00'];
    $s = function ($id, $cat, $name, $mins, $img, $text) { return ['id' => $id, 'cat' => $cat, 'name' => $name, 'mins' => $mins, 'price' => '', 'img' => $img, 'text' => $text, 'on' => 1]; };
    return [
        'cats' => [
            ['id' => 'hair', 'tab' => 'Hair', 'a' => 'Hair', 'b' => 'CutX', 'img' => 'cut'],
            ['id' => 'beard', 'tab' => 'Beard', 'a' => 'Beard', 'b' => 'CareX', 'img' => 'beard'],
            ['id' => 'shave', 'tab' => 'Shaves', 'a' => 'Precision', 'b' => 'ShavesX', 'img' => 'lather'],
            ['id' => 'face', 'tab' => 'Facials', 'a' => 'Face', 'b' => 'CareX', 'img' => 'towel'],
        ],
        'services' => [
            $s('mastercut', 'hair', 'Mastercut Experience', 45, 'cut', 'Our premium, tailored grooming service designed for the modern gentleman. This includes a custom haircut, complete with a relaxing scalp and neck massage, and a hot lather neck shave for a polished finish.'),
            $s('elite', 'hair', 'Elite Precision Cut', 60, 'clippers', 'The ultimate haircut experience, perfect for those looking for extra care. This service includes a detailed shampoo and allows additional time for more intricate styles such as skin fades, longer haircuts, or for first-time clients wanting to indulge and unwind.'),
            $s('refine', 'hair', 'Quick Refine', 20, 'shears', 'Ideal for freshening up between full haircuts. This service sharpens your look with a lineup touch-up, fade refresh, neck clean-up, or bulk reduction to keep you looking sharp for an extra week or two.'),
            $s('sculpt', 'beard', 'Beard Sculpting', 20, 'beard', 'Your beard deserves attention. This service customises the length and shape of your beard, giving it a defined and powerful outline to suit your style perfectly.'),
            $s('luxbeard', 'beard', 'Luxury Beard Refinement', 35, 'pomade', 'An elevated grooming experience for your beard. This includes the same precise shaping and line-up as our Beard Sculpting service, enhanced with a cleansing pre-cut astringent and finished with a hot lather shave for a clean, polished look.'),
            $s('signature', 'shave', 'Classic Signature Shave', 45, 'lather', 'Experience the timeless art of a straight razor shave with all the luxury of modern skincare. Our Signature Shave includes steam towels, premium oils, rich lathers, and finishing products for the ultimate in comfort and skin care, blending old-school tradition with contemporary grooming techniques for a refreshing experience every time.'),
            $s('headshave', 'shave', 'Ultimate Head Shave', 40, 'razor', 'Our Head Shave offers the same traditional rituals as the Signature Shave, tailored for your scalp. Using premium skin and shave care products, we ensure a smooth, comfortable shave that caters to the specific needs of your skin and scalp, leaving you feeling refreshed and revitalised.'),
            $s('hottowel', 'face', 'Hot Towel Rejuvenation', 20, 'towel', 'A deeply relaxing facial treatment featuring steam-infused hot towels to open your pores and refresh your skin. Perfect for soothing and hydrating tired skin while promoting circulation and relaxation.'),
            $s('charcoal', 'face', 'Detoxifying Charcoal Mask', 25, 'hot-towel', 'Revitalise your skin with our charcoal mask treatment, designed to detoxify and draw out impurities. This facial leaves your skin feeling clean, refreshed, and restored, giving you a healthy glow.'),
            $s('hydrating', 'face', 'Hydrating Facial Therapy', 30, 'kit', 'A moisture-rich facial treatment tailored to replenish and hydrate dry skin. Featuring premium skin care products, this service nourishes and revitalises your complexion for a refreshed, glowing look.'),
        ],
        'shops' => [
            ['id' => 'castle', 'name' => 'Castle Plaza', 'address' => '992 South Rd, Edwardstown SA 5039', 'where' => 'In between EB Games & Zing Pop Culture and Strand', 'phone' => '(08) 8177 0446', 'map' => 'https://maps.app.goo.gl/LjcfAca4LinKbshD6', 'embed' => 'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d16123.590417733487!2d138.5730144!3d-34.9820255!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6ab0d11fb15fbac9%3A0x5e6e602717ef3c35!2sBarber%20x!5e1!3m2!1sen!2sau!4v1731730390745!5m2!1sen!2sau', 'email' => '', 'chairs' => 2, 'hours' => $week],
            ['id' => 'teatree', 'name' => 'Tea Tree Plaza', 'address' => '976 North East Rd, Modbury SA 5092', 'where' => 'Level 2, near the Concierge Desk', 'phone' => '(08) 8396 1175', 'map' => 'https://maps.app.goo.gl/fAQjsDyPET4Ys1rh6', 'embed' => 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4038.328779797109!2d138.6922377!3d-34.830784699999995!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6ab0b525a023cd0b%3A0x2f812f3a47aa49bc!2sBarber%20X!5e1!3m2!1sen!2sau!4v1731730465565!5m2!1sen!2sau', 'email' => '', 'chairs' => 2, 'hours' => $week],
        ],
        'barbers' => [],
        'closed' => [],
        'rules' => ['step' => 15, 'lead' => 30, 'ahead' => 42, 'cancel' => 2, 'remind' => 1],
        'checked' => 0,
        'text' => [
            'hero1' => "Xperience Adelaide's", 'hero2' => 'best barbers',
            'intro' => "Where classic barbering meets today's style. We offer the perfect blend of tradition and contemporary for the modern gentleman.",
            'band' => 'Precision Grooming Services Tailored to You',
            'about1' => "At Barber X, we believe grooming is an art form, not just a routine. Located at the crossroads of tradition and modern style, we are committed to delivering precision cuts, sharp fades, and tailored services that suit each individual's style.",
            'about2' => "Our team of skilled barbers brings passion and expertise to every client, ensuring you leave feeling confident and looking your best. Whether it's a classic cut or a modern transformation, Barber X is where craftsmanship meets creativity, offering a space where every gentleman can relax, rejuvenate, and rediscover their best look.",
            'caption' => 'Xperience Adelaide Best Barbers',
            'feedback' => "We value your feedback and believe it's key to helping us improve. Let us know how we can enhance your experience or recognise our team's efforts.\n\nWhile we periodically send out a rating and feedback form to our customers, we also encourage you to use the contact form below to share your thoughts anytime.\n\nFor urgent inquiries or immediate assistance, please call and ask for our Shop Manager during business hours.",
            'facebook' => 'https://www.facebook.com/profile.php?id=61566452993137', 'instagram' => 'https://www.instagram.com/barberx.au/',
        ],
        'quotes' => [
            ['name' => 'D. Cross', 'text' => "I've been searching for a barbershop that really understands how to blend classic techniques with a modern edge, and Barber X nails it. The atmosphere is welcoming, and the barbers are friendly yet highly professional. The precision of my haircut was amazing, and I'll definitely be returning!"],
            ['name' => 'Johanna H.', 'text' => "Barber X is a game changer. The attention to detail, the relaxed environment, and the skill of the barbers are second to none. I've never been more satisfied with a haircut. They know how to cater to your personal style while making sure you leave feeling fresh and confident. Absolutely recommend!"],
            ['name' => 'Ronnie G.', 'text' => "Fantastic experience at Barber X! From the moment I walked in, I knew I was in good hands. The barbers are incredibly skilled and took the time to listen to what I wanted. The result was a flawless haircut that got compliments all day. If you're looking for a professional and stylish barber, this is the place!"],
            ['name' => 'Sammy K', 'text' => "Barber X is hands down the best barbershop I've been to! The attention to detail is unmatched, and they really take the time to make sure you get exactly what you want. I walked out with the cleanest fade and feeling confident. The atmosphere is relaxed, and the barbers are true professionals. Highly recommend for anyone looking for top-notch service!"],
            ['name' => 'Ahmed A', 'text' => "Exceptional experience at Barber X! From the moment I walked in, I was treated like a VIP. The barbers are incredibly skilled and gave me one of the sharpest cuts I've ever had. The modern vibe, combined with their expertise, makes this place a standout. Definitely my go-to spot for grooming from now on!"],
            ['name' => 'S.S.', 'text' => "Barber X exceeded my expectations! The barbers are true craftsmen, and the shop itself has such a cool, modern vibe. I got a perfect cut that suited my style, and the service was top-tier. I've been to many barbershops, but this one truly stands out. Highly recommended for anyone who cares about quality grooming."],
        ],
        'photos' => [],
    ];
}

function bx_all() {
    $o = get_option('barberx'); $d = bx_defaults();
    if (!is_array($o)) return $d;
    $o += $d; $o['rules'] += $d['rules']; $o['text'] += $d['text'];
    return $o;
}
function bx_get($key) { $a = bx_all(); return $a[$key] ?? null; }
function bx_text($key) { return bx_all()['text'][$key] ?? ''; }
function bx_find($list, $id) { foreach (bx_get($list) as $x) if ($x['id'] === (string) $id) return $x; return null; }
function bx_services() { return array_values(array_filter(bx_get('services'), function ($s) { return !empty($s['on']); })); }
function bx_barbers($shop) { return array_values(array_filter(bx_get('barbers'), function ($b) use ($shop) { return !empty($b['on']) && $b['shop'] === $shop; })); }
function bx_price($s) { $p = trim((string) $s['price']); return $p === '' ? '' : (is_numeric($p) ? '$' . (fmod((float) $p, 1) ? number_format((float) $p, 2) : (int) $p) : $p); }
function bx_page($slug, $args = []) { $p = get_page_by_path($slug); return add_query_arg($args, $p ? get_permalink($p) : home_url("/$slug/")); }

// A short public version of the settings for the booking form.
function bx_public() {
    $r = bx_get('rules');
    return [
        'services' => array_map(function ($s) { return ['id' => $s['id'], 'cat' => $s['cat'], 'name' => $s['name'], 'mins' => (int) $s['mins'], 'price' => bx_price($s)]; }, bx_services()),
        'cats' => array_map(function ($c) { return ['id' => $c['id'], 'name' => $c['tab']]; }, bx_get('cats')),
        'shops' => array_map(function ($s) { return ['id' => $s['id'], 'name' => $s['name'], 'where' => $s['where'], 'address' => $s['address'], 'phone' => $s['phone'], 'map' => $s['map'], 'barbers' => array_map(function ($b) { return ['id' => $b['id'], 'name' => $b['name']]; }, bx_barbers($s['id']))]; }, bx_get('shops')),
        'ahead' => (int) $r['ahead'], 'cancel' => (int) $r['cancel'],
    ];
}
