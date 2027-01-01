<?php
if (!defined('ABSPATH')) exit;
define('BXT_VER', wp_get_theme('barberx')->get('Version') ?: '1.0.0');
// The words and services live in the Bookings plugin. Until it is running, read the copy that came with the theme.
if (!function_exists('bx_get') && is_readable(__DIR__ . '/plugin/barberx-bookings/inc/data.php')) require __DIR__ . '/plugin/barberx-bookings/inc/data.php';
function bx_ready() { return defined('BX_VER'); }

add_action('after_setup_theme', function () {
    add_theme_support('title-tag'); add_theme_support('post-thumbnails'); add_theme_support('html5', ['search-form', 'style', 'script']);
});

/* One upload: turning the theme on also installs the bookings plugin and makes the pages. */
add_action('after_switch_theme', function () {
    $from = __DIR__ . '/plugin/barberx-bookings'; $to = WP_PLUGIN_DIR . '/barberx-bookings'; $file = 'barberx-bookings/barberx-bookings.php';
    if (!file_exists("$to/barberx-bookings.php") && is_dir($from)) {
        require_once ABSPATH . 'wp-admin/includes/file.php';
        if (WP_Filesystem()) { wp_mkdir_p($to); copy_dir($from, $to); }
    }
    if (file_exists("$to/barberx-bookings.php")) { $on = (array) get_option('active_plugins', []); if (!in_array($file, $on, true)) { $on[] = $file; sort($on); update_option('active_plugins', $on); } }
    foreach (['services' => 'Services', 'locations' => 'Locations', 'feedback' => 'Feedback', 'book' => 'Book'] as $slug => $title) if (!get_page_by_path($slug)) wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => $title, 'post_name' => $slug]);
    // Keep an existing policy. WordPress ships an unfinished draft, which is replaced by ours.
    $pp = get_page_by_path('privacy-policy');
    if (!$pp || ($pp->post_status === 'draft' && $pp->post_modified === $pp->post_date)) { $d = ['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Privacy Policy', 'post_name' => 'privacy-policy', 'post_content' => file_get_contents(__DIR__ . '/inc/privacy.html')]; if ($pp) $d['ID'] = $pp->ID; update_option('wp_page_for_privacy_policy', wp_insert_post($d)); }
    if (!get_option('permalink_structure')) { global $wp_rewrite; $wp_rewrite->set_permalink_structure('/%postname%/'); }
    flush_rewrite_rules();
});
add_action('admin_notices', function () {
    if (!bx_ready() && current_user_can('activate_plugins')) echo '<div class="notice notice-error"><p><strong>Barber X Bookings is not running</strong>, so customers cannot book. Upload barberx-bookings.zip under Plugins, Add New, then activate it.</p></div>';
});
// The old site kept its feedback page at /author/.
add_action('template_redirect', function () {
    $p = trim((string) wp_parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH), '/'); $b = trim((string) wp_parse_url(home_url(), PHP_URL_PATH), '/'); if ($b !== '' && strpos($p, $b) === 0) $p = trim(substr($p, strlen($b)), '/');
    if ($p === 'author') { wp_safe_redirect(home_url('/feedback/'), 301); exit; }
});

function bx_theme_img($name) {
    $own = bx_get('photos')[$name] ?? ''; $id = is_numeric($name) ? (int) $name : (int) $own;
    if ($id && ($u = wp_get_attachment_image_url($id, '2048x2048') ?: wp_get_attachment_url($id))) return $u;
    $f = preg_replace('/[^a-z-]/', '', (string) $name); if (!is_file(__DIR__ . "/img/$f.webp")) $f = 'kit';
    return get_template_directory_uri() . "/img/$f.webp";
}
function bx_img($name, $alt = '', $attr = '', $lazy = true) {
    static $size = []; $u = bx_theme_img($name); $f = __DIR__ . '/img/' . basename($u); $wh = '';
    if (is_file($f)) { $s = $size[$f] ?? ($size[$f] = getimagesize($f)); if ($s) $wh = ' width="' . $s[0] . '" height="' . $s[1] . '"'; }
    return '<img src="' . esc_url($u) . '" alt="' . esc_attr($alt) . '"' . $wh . ($lazy ? ' loading="lazy"' : ' fetchpriority="high"') . ' decoding="async" ' . $attr . '>';
}
// The logo, with the stripes on its barber pole turning.
function bx_mascot($alt = 'Barber X, established 2024', $class = '') {
    static $n = 0; $n++;
    $s = ''; for ($y = 60; $y < 1100; $y += 203) $s .= '<path fill="#b7b3ad" d="M40 ' . ($y + 178) . 'L220 ' . ($y - 20) . 'v54L40 ' . ($y + 232) . 'z"/><path fill="#b86414" d="M40 ' . ($y + 232) . 'L220 ' . ($y + 34) . 'v68L40 ' . ($y + 300) . 'z"/>';
    return '<span class="mascot ' . $class . '">' . bx_img('logo', $alt, '', false) . '<svg viewBox="0 0 937 1318" aria-hidden="true"><clipPath id="pole' . $n . '"><path d="M60 487l45-5 91-4v134l-11 16-35 44-15 24-13 4-12 12-4 16-10 17-1 20 5 18 18 11 22 6 4 8-4 4H60z"/></clipPath><g clip-path="url(#pole' . $n . ')"><path d="M50 470h160v350H50z"/><g class="stripes">' . $s . '</g></g></svg></span>';
}
function bx_cross($class = '') { return '<svg class="cross ' . $class . '" viewBox="0 0 100 100" aria-hidden="true"><path class="c1" d="M8 8 92 92"/><path class="c2" d="M92 8 8 92"/></svg>'; }
// The two-tone stacked heading from the original site.
function bx_duo($a, $b, $tag = 'h2', $class = '') { return "<$tag class=\"duo $class\"><span>" . esc_html($a) . '</span> <em>' . esc_html($b) . "</em></$tag>"; }
function bx_words($s) { return implode(' ', array_map(function ($w) { return '<span>' . esc_html($w) . '</span>'; }, preg_split('/\s+/', trim($s)))); }
function bx_book_link($label, $args = [], $class = 'btn') { return '<a class="' . $class . '" href="' . esc_url(bx_page('book', $args)) . '" data-book="' . esc_attr(wp_json_encode((object) $args)) . '">' . esc_html($label) . '</a>'; }
function bx_tel($p) { return 'tel:' . preg_replace('/[^0-9+]/', '', $p); }
function bx_hours_text($shop) {
    $n = [1 => 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; $o = []; $f = function ($h) { return $h ? implode(' to ', array_map(function ($t) { return ltrim(date('g:ia', strtotime($t)), '0'); }, explode('-', $h))) : 'Closed'; };
    for ($d = 1; $d <= 7; $d++) { $h = $f($shop['hours'][$d] ?? ''); $l = count($o) - 1; if ($l >= 0 && $o[$l][2] === $h) $o[$l][1] = $n[$d]; else $o[] = [$n[$d], '', $h]; }
    return array_map(function ($x) { return [$x[0] . ($x[1] ? ' to ' . $x[1] : ''), $x[2]]; }, $o);
}

add_action('wp_enqueue_scripts', function () {
    $u = get_template_directory_uri(); wp_dequeue_style('wp-block-library'); wp_dequeue_style('global-styles'); wp_dequeue_style('classic-theme-styles');
    wp_enqueue_style('barberx', "$u/css/site.css", [], BXT_VER);
    wp_enqueue_script('lenis', "$u/js/lenis.min.js", [], '1.3', ['strategy' => 'defer', 'in_footer' => true]);
    wp_enqueue_script('barberx', "$u/js/site.js", ['lenis'], BXT_VER, ['strategy' => 'defer', 'in_footer' => true]);
    wp_enqueue_script('barberx-book', "$u/js/book.js", ['barberx'], BXT_VER, ['strategy' => 'defer', 'in_footer' => true]);
    wp_add_inline_script('barberx', 'window.BX=' . wp_json_encode(['on' => bx_ready(), 'api' => esc_url_raw(rest_url('barberx/v1')), 'home' => home_url('/'), 'privacy' => get_privacy_policy_url()] + (bx_ready() ? bx_public() : [])) . ';', 'before');
}, 20);
remove_action('wp_head', 'print_emoji_detection_script', 7); remove_action('wp_print_styles', 'print_emoji_styles');

add_filter('pre_get_document_title', function ($t) { return is_front_page() ? 'Barber X | Barbers at Castle Plaza and Tea Tree Plaza, Adelaide' : $t; });
add_filter('document_title_parts', function ($p) { if (!is_front_page()) $p['site'] = 'Barber X'; return $p; });
add_action('wp_head', function () {
    echo '<meta name="theme-color" content="#14100d"><link rel="preload" href="' . esc_url(get_template_directory_uri()) . '/fonts/as-900.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="' . esc_url(get_template_directory_uri()) . '/fonts/as-400.woff2" as="font" type="font/woff2" crossorigin>' . "\n";
    if (!has_site_icon() && bx_ready()) echo '<link rel="icon" href="' . esc_url(BX_URL . 'assets/icon-192.png') . '"><link rel="apple-touch-icon" href="' . esc_url(BX_URL . 'assets/icon-180.png') . '">' . "\n";
    if (defined('WPSEO_VERSION') || defined('RANK_MATH_VERSION') || defined('AIOSEO_VERSION')) return;
    $d = ['services' => 'Haircuts, beards, straight razor shaves and facials at Barber X Adelaide. See every service and book online.', 'locations' => 'Find Barber X at Castle Plaza, Edwardstown and Tea Tree Plaza, Modbury. Addresses, phone numbers and the next free chair.', 'feedback' => 'Tell Barber X how we did.', 'book' => 'Book a haircut, beard trim, shave or facial at Barber X Castle Plaza or Tea Tree Plaza.'];
    $x = is_front_page() ? bx_text('intro') : ($d[get_post_field('post_name')] ?? ''); if (!$x) return;
    echo '<meta name="description" content="' . esc_attr($x) . '"><meta property="og:title" content="' . esc_attr(wp_get_document_title()) . '"><meta property="og:description" content="' . esc_attr($x) . '"><meta property="og:type" content="website"><meta property="og:image" content="' . esc_url(bx_theme_img('floor')) . '">' . "\n";
    if (!is_front_page() && !is_page('locations')) return;
    $g = []; foreach (bx_get('shops') as $s) { $i = ['@type' => 'HairSalon', 'name' => 'Barber X ' . $s['name'], 'telephone' => $s['phone'], 'address' => $s['address'], 'hasMap' => $s['map'], 'url' => home_url('/'), 'image' => bx_theme_img('floor'), 'potentialAction' => ['@type' => 'ReserveAction', 'target' => bx_page('book', ['shop' => $s['id']])]];
        if (bx_get('checked')) { $w = [1 => 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']; foreach ($s['hours'] as $k => $h) if ($h) $i['openingHours'][] = $w[$k] . ' ' . $h; } $g[] = $i; }
    echo '<script type="application/ld+json">' . wp_json_encode(['@context' => 'https://schema.org', '@graph' => $g], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . "</script>\n";
}, 5);
