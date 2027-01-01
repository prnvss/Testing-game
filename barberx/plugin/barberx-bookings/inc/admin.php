<?php
// WordPress side: the board on the dashboard, the counter in the top bar, and the settings pages.
if (!defined('ABSPATH')) exit;

function bx_board_html($full = false) {
    wp_enqueue_style('bx-board', BX_URL . 'assets/board.css', [], BX_VER);
    wp_enqueue_script('bx-board', BX_URL . 'assets/board.js', [], BX_VER, true);
    wp_add_inline_script('bx-board', 'window.BXB=' . wp_json_encode(bx_board_config(['mode' => 'admin', 'nonce' => wp_create_nonce('wp_rest'), 'logo' => bx_logo()])), 'before');
    echo '<div class="bx-wrap"><div id="bx-board"></div></div>';
}
// First thing on the dashboard after signing in. Nothing to open, nothing to click.
add_action('all_admin_notices', function () {
    $s = get_current_screen(); if (!$s || $s->id !== 'dashboard' || !current_user_can('bx_bookings')) return;
    bx_board_html(); bx_checklist();
});
function bx_checklist() {
    if (!current_user_can('manage_options') || bx_get('checked')) return;
    echo '<div class="bx-check"><div><strong>Before you take real bookings</strong><p>The opening hours, number of chairs and minutes for each service are starting guesses. Prices are empty. Please check them.</p></div><p><a class="button button-primary" href="' . esc_url(admin_url('admin.php?page=bx-shops')) . '">Check hours and chairs</a> <a class="button" href="' . esc_url(admin_url('admin.php?page=bx-services')) . '">Check services and prices</a></p></div>';
}

add_action('admin_menu', function () {
    add_menu_page('Barber X', 'Barber X', 'bx_bookings', 'bx-bookings', 'bx_p_bookings', 'data:image/svg+xml;base64,' . base64_encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="#a7aaad" d="M1 1h5l4 6 4-6h5l-6.500 9L19 19h-5l-4-6-4 6H1l6.500-9z"/></svg>'), 2);
    $add = function ($t, $slug, $fn, $cap = 'manage_options') { add_submenu_page('bx-bookings', $t, $t, $cap, $slug, $fn); };
    $add('Bookings', 'bx-bookings', 'bx_p_bookings', 'bx_bookings');
    $add('Services & prices', 'bx-services', 'bx_p_services');
    $add('Shops & hours', 'bx-shops', 'bx_p_shops');
    $add('Barbers', 'bx-barbers', 'bx_p_barbers');
    $add('Tablets & widgets', 'bx-tablets', 'bx_p_tablets');
    $add('Website words & photos', 'bx-words', 'bx_p_words');
});
add_action('init', function () {
    register_post_type('bx_feedback', ['labels' => ['name' => 'Feedback', 'singular_name' => 'Feedback', 'edit_item' => 'Feedback', 'menu_name' => 'Feedback', 'not_found' => 'No feedback yet.'], 'public' => false, 'show_ui' => true, 'show_in_menu' => 'bx-bookings', 'supports' => ['title', 'editor'], 'capabilities' => ['create_posts' => 'do_not_allow'], 'map_meta_cap' => true]);
});

add_action('admin_bar_menu', function ($bar) {
    if (!is_admin() || !current_user_can('bx_bookings')) return;
    $bar->add_node(['id' => 'bx', 'title' => '<span class="bx-n" aria-live="polite">Bookings</span>', 'href' => admin_url('admin.php?page=bx-bookings')]);
}, 80);
add_action('admin_enqueue_scripts', function () {
    if (!current_user_can('bx_bookings')) return;
    wp_enqueue_style('bx-admin', BX_URL . 'assets/admin.css', [], BX_VER);
    wp_enqueue_script('bx-admin', BX_URL . 'assets/admin.js', [], BX_VER, true);
    wp_add_inline_script('bx-admin', 'window.BXA=' . wp_json_encode(['api' => esc_url_raw(rest_url('barberx/v1')), 'nonce' => wp_create_nonce('wp_rest'), 'url' => admin_url('admin.php?page=bx-bookings')]), 'before');
    if (isset($_GET['page']) && in_array($_GET['page'], ['bx-words', 'bx-services'], true)) wp_enqueue_media();
    if (isset($_GET['page']) && $_GET['page'] === 'bx-tablets') wp_enqueue_script('bx-qr', BX_URL . 'assets/qrcode.js', [], BX_VER, true);
});
add_action('wp_dashboard_setup', function () { if (current_user_can('bx_bookings') && !current_user_can('edit_posts')) { remove_meta_box('dashboard_activity', 'dashboard', 'normal'); remove_meta_box('dashboard_primary', 'dashboard', 'side'); } });

/* ---------- Bookings ---------- */
function bx_p_bookings() {
    global $wpdb; echo '<div class="wrap bx"><h1 class="screen-reader-text">Bookings</h1>'; bx_board_html(true); bx_checklist();
    $q = sanitize_text_field(wp_unslash($_GET['s'] ?? '')); $page = max(1, (int) ($_GET['paged'] ?? 1)); $T = bx_table(); $like = '%' . $wpdb->esc_like($q) . '%';
    $where = "status<>'block'" . ($q !== '' ? $wpdb->prepare(' AND (name LIKE %s OR phone LIKE %s OR email LIKE %s)', $like, $like, $like) : '');
    $total = (int) $wpdb->get_var("SELECT COUNT(*) FROM $T WHERE $where"); $rows = $wpdb->get_results("SELECT * FROM $T WHERE $where ORDER BY starts DESC LIMIT 30 OFFSET " . (($page - 1) * 30));
    echo '<h2>Every booking</h2><form class="bx-find"><input type="hidden" name="page" value="bx-bookings"><label class="screen-reader-text" for="bx-s">Search</label><input id="bx-s" type="search" name="s" value="' . esc_attr($q) . '" placeholder="Name, phone or email"> <button class="button">Search</button></form><table class="widefat striped"><thead><tr><th>When</th><th>Customer</th><th>Contact</th><th>Service</th><th>Shop</th><th>Status</th></tr></thead><tbody>';
    $st = ['booked' => 'Booked', 'arrived' => 'In the shop', 'done' => 'Finished', 'noshow' => 'Did not show', 'cancelled' => 'Cancelled'];
    foreach ($rows as $r) { $s = bx_find('shops', $r->shop); printf('<tr><td>%s</td><td><strong>%s</strong>%s</td><td>%s<br>%s</td><td>%s</td><td>%s<br>%s</td><td>%s</td></tr>', esc_html(bx_date($r->starts, 'D j M Y, g:i a')), esc_html($r->name), $r->note ? '<br>' . esc_html($r->note) : '', esc_html($r->phone), $r->email ? '<a href="mailto:' . esc_attr($r->email) . '">' . esc_html($r->email) . '</a>' : '', esc_html($r->label), esc_html($s['name'] ?? $r->shop), esc_html(bx_chair_name($r)), esc_html($st[$r->status] ?? $r->status)); }
    if (!$rows) echo '<tr><td colspan="6">No bookings found.</td></tr>';
    echo '</tbody></table>' . ($total > 30 ? '<p class="bx-pages">' . paginate_links(['base' => add_query_arg('paged', '%#%'), 'format' => '', 'current' => $page, 'total' => ceil($total / 30)]) . '</p>' : '') . '</div>';
}

/* ---------- Saving ---------- */
function bx_form($title, $what, $intro, callable $body, $button = 'Save changes') {
    echo '<div class="wrap bx"><h1>' . esc_html($title) . '</h1>' . (isset($_GET['saved']) ? '<div class="notice notice-success is-dismissible"><p>Saved.</p></div>' : '') . '<p class="bx-intro">' . esc_html($intro) . '</p><form method="post" action="' . esc_url(admin_url('admin-post.php')) . '"><input type="hidden" name="action" value="bx_save"><input type="hidden" name="what" value="' . esc_attr($what) . '">'; wp_nonce_field('bx_save_' . $what);
    $body(); echo '<p><button class="button button-primary button-hero">' . esc_html($button) . '</button></p></form></div>';
}
function bx_in($name, $label, $value, $type = 'text', $attr = '', $class = '') {
    $v = $type === 'area' ? '<textarea name="' . esc_attr($name) . '" rows="4">' . esc_textarea($value) . '</textarea>' : '<input type="' . $type . '" name="' . esc_attr($name) . '" value="' . esc_attr($value) . '" ' . $attr . '>';
    echo '<label class="bx-f ' . $class . '"><span>' . esc_html($label) . '</span>' . $v . '</label>';
}
function bx_pick($name, $label, $value, $opts, $class = '') {
    echo '<label class="bx-f ' . $class . '"><span>' . esc_html($label) . '</span><select name="' . esc_attr($name) . '">'; foreach ($opts as $k => $v) echo '<option value="' . esc_attr($k) . '"' . selected((string) $value, (string) $k, false) . '>' . esc_html($v) . '</option>'; echo '</select></label>';
}
function bx_photo($name, $label, $value, $fallback) {
    $src = $value && is_numeric($value) ? wp_get_attachment_image_url((int) $value, 'medium') : (function_exists('bx_theme_img') ? bx_theme_img($fallback) : '');
    echo '<div class="bx-photo" data-own="' . esc_url(function_exists('bx_theme_img') ? bx_theme_img($fallback) : '') . '"><span>' . esc_html($label) . '</span><img src="' . esc_url($src) . '" alt=""><input type="hidden" name="' . esc_attr($name) . '" value="' . esc_attr(is_numeric($value) ? $value : '') . '"><p><button type="button" class="button bx-choose">Change photo</button> <button type="button" class="button-link bx-reset">Use the original</button></p></div>';
}
function bx_days_from($v) { $v = array_values(array_intersect(range(1, 7), array_map('intval', (array) $v))); return $v; }

add_action('admin_post_bx_save', function () {
    $what = sanitize_key($_POST['what'] ?? ''); check_admin_referer('bx_save_' . $what);
    if (!current_user_can('manage_options')) wp_die('You cannot change these settings.', '', 403);
    $p = wp_unslash($_POST); $o = bx_all(); $t = 'sanitize_text_field'; $clock = function ($v) { return preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) $v) ? $v : ''; };
    $id = function ($v, $pre) { $v = sanitize_key($v); return $v !== '' ? $v : $pre . strtolower(wp_generate_password(8, false)); };
    if ($what === 'services') {
        $out = []; $cats = array_column($o['cats'], 'id');
        foreach ((array) ($p['s'] ?? []) as $s) { $name = mb_substr($t($s['name'] ?? ''), 0, 120); if ($name === '') continue; $sid = $id($s['id'] ?? '', 's'); $old = bx_find('services', $sid);
            $out[] = ['id' => $sid, 'cat' => in_array($s['cat'] ?? '', $cats, true) ? $s['cat'] : $cats[0], 'name' => $name, 'mins' => max(5, min(480, (int) ($s['mins'] ?? 30))), 'price' => $t(ltrim($s['price'] ?? '', '$ ')), 'img' => is_numeric($s['img'] ?? '') ? (string) (int) $s['img'] : ($old && !is_numeric($old['img']) ? $old['img'] : ($old['own'] ?? 'kit')), 'text' => sanitize_textarea_field($s['text'] ?? ''), 'on' => empty($s['on']) ? 0 : 1, 'own' => $old['own'] ?? ($old && !is_numeric($old['img']) ? $old['img'] : 'kit')]; }
        $o['services'] = $out;
    } elseif ($what === 'shops') {
        $out = [];
        foreach ((array) ($p['shop'] ?? []) as $s) { $name = mb_substr($t($s['name'] ?? ''), 0, 80); if ($name === '') continue; $sid = $id($s['id'] ?? '', 'shop'); $old = bx_find('shops', $sid) ?: []; $h = [];
            for ($d = 1; $d <= 7; $d++) { $a = $clock($s['h'][$d][0] ?? ''); $z = $clock($s['h'][$d][1] ?? ''); $h[$d] = !empty($s['h'][$d]['on']) && $a && $z && $a < $z ? "$a-$z" : ''; }
            $out[] = ['id' => $sid, 'name' => $name, 'address' => $t($s['address'] ?? ''), 'where' => $t($s['where'] ?? ''), 'phone' => $t($s['phone'] ?? ''), 'map' => esc_url_raw($s['map'] ?? ''), 'embed' => $old['embed'] ?? '', 'email' => sanitize_email($s['email'] ?? ''), 'chairs' => max(1, min(30, (int) ($s['chairs'] ?? 1))), 'hours' => $h]; }
        if ($out) $o['shops'] = $out;
        $o['closed'] = []; foreach ((array) ($p['closed'] ?? []) as $c) if (bx_day($c['from'] ?? '')) $o['closed'][] = ['shop' => in_array($c['shop'] ?? '', array_column($o['shops'], 'id'), true) ? $c['shop'] : '', 'from' => $c['from'], 'to' => bx_day($c['to'] ?? '') && $c['to'] >= $c['from'] ? $c['to'] : $c['from'], 'note' => $t($c['note'] ?? '')];
        $r = (array) ($p['rules'] ?? []); $o['rules'] = ['step' => in_array((int) $r['step'], [5, 10, 15, 20, 30, 60], true) ? (int) $r['step'] : 15, 'lead' => max(0, min(10080, (int) $r['lead'])), 'ahead' => max(1, min(365, (int) $r['ahead'])), 'cancel' => max(0, min(168, (int) $r['cancel'])), 'remind' => empty($r['remind']) ? 0 : 1];
        $o['checked'] = 1;
    } elseif ($what === 'barbers') {
        $o['barbers'] = []; $shops = array_column($o['shops'], 'id');
        foreach ((array) ($p['b'] ?? []) as $b) { $name = mb_substr($t($b['name'] ?? ''), 0, 60); if ($name !== '') $o['barbers'][] = ['id' => $id($b['id'] ?? '', 'b'), 'name' => $name, 'shop' => in_array($b['shop'] ?? '', $shops, true) ? $b['shop'] : $shops[0], 'days' => bx_days_from($b['days'] ?? []), 'on' => empty($b['on']) ? 0 : 1]; }
    } elseif ($what === 'words') {
        foreach ((array) ($p['t'] ?? []) as $k => $v) if (isset($o['text'][$k])) $o['text'][$k] = in_array($k, ['facebook', 'instagram'], true) ? esc_url_raw($v) : sanitize_textarea_field($v);
        $o['quotes'] = []; foreach ((array) ($p['q'] ?? []) as $q) if (trim($q['text'] ?? '') !== '') $o['quotes'][] = ['name' => $t($q['name'] ?? ''), 'text' => sanitize_textarea_field($q['text'])];
        $o['photos'] = []; foreach ((array) ($p['ph'] ?? []) as $k => $v) if (is_numeric($v)) $o['photos'][sanitize_key($k)] = (int) $v;
    } else wp_die('Unknown page.');
    update_option('barberx', $o); wp_safe_redirect(add_query_arg(['page' => "bx-$what", 'saved' => 1], admin_url('admin.php'))); exit;
});

/* ---------- Settings pages ---------- */
function bx_rows($list, callable $row, $blank, $add) {
    echo '<div class="bx-rows">'; foreach ($list as $i => $x) { echo '<div class="bx-row">'; $row($i, $x); echo '<button type="button" class="button-link-delete bx-del">Remove</button></div>'; } echo '</div><template><div class="bx-row">'; $row('__i__', $blank); echo '<button type="button" class="button-link-delete bx-del">Remove</button></div></template><p><button type="button" class="button bx-add">' . esc_html($add) . '</button></p>';
}
function bx_p_services() {
    bx_form('Services & prices', 'services', 'These appear on the website and in the booking form. Leave a price empty to hide it.', function () {
        $cats = array_column(bx_get('cats'), 'tab', 'id');
        echo '<div class="bx-set">'; bx_rows(bx_get('services'), function ($i, $s) use ($cats) {
            echo '<input type="hidden" name="s[' . $i . '][id]" value="' . esc_attr($s['id']) . '">'; bx_photo("s[$i][img]", 'Photo', $s['img'], is_numeric($s['img']) ? ($s['own'] ?? 'kit') : $s['img']);
            echo '<div class="bx-g">'; bx_in("s[$i][name]", 'Name', $s['name'], 'text', 'maxlength="120"', 'w2'); bx_pick("s[$i][cat]", 'Group', $s['cat'], $cats); bx_in("s[$i][mins]", 'Minutes', $s['mins'], 'number', 'min="5" max="480" step="5"'); bx_in("s[$i][price]", 'Price ($)', $s['price'], 'text', 'inputmode="decimal"'); bx_in("s[$i][text]", 'Description', $s['text'], 'area', '', 'w4'); echo '<label class="bx-tick"><input type="checkbox" name="s[' . $i . '][on]" value="1"' . checked(!empty($s['on']), true, false) . '> Show and allow bookings</label></div>';
        }, ['id' => '', 'cat' => 'hair', 'name' => '', 'mins' => 30, 'price' => '', 'img' => 'kit', 'text' => '', 'on' => 1], 'Add a service'); echo '</div>';
    });
}
function bx_p_shops() {
    bx_form('Shops & hours', 'shops', 'Customers can only book inside these hours.', function () {
        $days = [1 => 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        foreach (bx_get('shops') as $i => $s) {
            echo '<div class="bx-set"><h2>' . esc_html($s['name']) . '</h2><input type="hidden" name="shop[' . $i . '][id]" value="' . esc_attr($s['id']) . '"><div class="bx-g">';
            bx_in("shop[$i][name]", 'Name', $s['name']); bx_in("shop[$i][phone]", 'Phone', $s['phone']); bx_in("shop[$i][address]", 'Address', $s['address'], 'text', '', 'w2'); bx_in("shop[$i][where]", 'How to find it', $s['where'], 'text', '', 'w2'); bx_in("shop[$i][map]", 'Google Maps link', $s['map'], 'url', '', 'w2'); bx_in("shop[$i][email]", 'Email for new bookings (empty uses ' . get_option('admin_email') . ')', $s['email'], 'email', '', 'w2'); bx_in("shop[$i][chairs]", 'Customers at once (when no barbers are listed)', $s['chairs'], 'number', 'min="1" max="30"', 'w2');
            echo '</div><table class="bx-hours">'; foreach ($days as $d => $n) { $h = array_pad(explode('-', $s['hours'][$d] ?? ''), 2, ''); printf('<tr><th scope="row">%1$s</th><td><label><input type="checkbox" name="shop[%2$s][h][%3$d][on]" value="1"%4$s> Open</label></td><td><input type="time" aria-label="%1$s opens" name="shop[%2$s][h][%3$d][0]" value="%5$s"> to <input type="time" aria-label="%1$s closes" name="shop[%2$s][h][%3$d][1]" value="%6$s"></td></tr>', $n, $i, $d, checked((bool) $h[0], true, false), esc_attr($h[0] ?: '09:00'), esc_attr($h[1] ?: '17:30')); } echo '</table></div>';
        }
        $r = bx_get('rules'); $sh = ['' => 'Both shops'] + array_column(bx_get('shops'), 'name', 'id');
        echo '<div class="bx-set"><h2>Closed days</h2><p>Public holidays and time off. Nobody can book these days.</p>'; bx_rows(bx_get('closed'), function ($i, $c) use ($sh) { echo '<div class="bx-g">'; bx_pick("closed[$i][shop]", 'Shop', $c['shop'], $sh); bx_in("closed[$i][from]", 'From', $c['from'], 'date'); bx_in("closed[$i][to]", 'To', $c['to'], 'date'); bx_in("closed[$i][note]", 'Reason', $c['note']); echo '</div>'; }, ['shop' => '', 'from' => '', 'to' => '', 'note' => ''], 'Add closed days');
        echo '</div><div class="bx-set"><h2>Booking rules</h2><div class="bx-g">'; bx_pick('rules[step]', 'Offer a time every', $r['step'], [5 => '5 minutes', 10 => '10 minutes', 15 => '15 minutes', 20 => '20 minutes', 30 => '30 minutes', 60 => 'hour']); bx_in('rules[lead]', 'Shortest notice (minutes)', $r['lead'], 'number', 'min="0"'); bx_in('rules[ahead]', 'How far ahead (days)', $r['ahead'], 'number', 'min="1" max="365"'); bx_in('rules[cancel]', 'Online changes until (hours before)', $r['cancel'], 'number', 'min="0"'); echo '<label class="bx-tick"><input type="checkbox" name="rules[remind]" value="1"' . checked($r['remind'], 1, false) . '> Email customers a reminder the day before</label></div></div>';
    }, 'Save hours and rules');
}
function bx_p_barbers() {
    bx_form('Barbers', 'barbers', 'Optional. Add your barbers and customers can choose one. With nobody listed, bookings go to numbered chairs.', function () {
        $sh = array_column(bx_get('shops'), 'name', 'id'); $dn = [1 => 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        echo '<div class="bx-set">'; bx_rows(bx_get('barbers'), function ($i, $b) use ($sh, $dn) { echo '<input type="hidden" name="b[' . $i . '][id]" value="' . esc_attr($b['id']) . '"><div class="bx-g">'; bx_in("b[$i][name]", 'Name', $b['name'], 'text', 'maxlength="60"'); bx_pick("b[$i][shop]", 'Shop', $b['shop'], $sh); echo '<fieldset class="bx-f w2"><span>Works on</span><div class="bx-days">'; foreach ($dn as $d => $n) echo '<label><input type="checkbox" name="b[' . $i . '][days][]" value="' . $d . '"' . checked(in_array($d, $b['days'], true), true, false) . '> ' . $n . '</label>'; echo '</div></fieldset><label class="bx-tick"><input type="checkbox" name="b[' . $i . '][on]" value="1"' . checked(!empty($b['on']), true, false) . '> Taking bookings</label></div>'; }, ['id' => '', 'name' => '', 'shop' => '', 'days' => [1, 2, 3, 4, 5, 6], 'on' => 1], 'Add a barber'); echo '</div>';
    });
}
function bx_p_words() {
    bx_form('Website words & photos', 'words', 'Everything here came from your current website. Change it any time.', function () {
        $x = bx_all(); $f = ['hero1' => 'Big heading, line one', 'hero2' => 'Big heading, line two', 'intro' => 'Opening words', 'band' => 'Handwritten line', 'about1' => 'About, first paragraph', 'about2' => 'About, second paragraph', 'caption' => 'Orange photo caption', 'feedback' => 'Feedback page', 'facebook' => 'Facebook link', 'instagram' => 'Instagram link'];
        echo '<div class="bx-set"><h2>Words</h2><div class="bx-g">'; foreach ($f as $k => $l) bx_in("t[$k]", $l, $x['text'][$k], in_array($k, ['intro', 'about1', 'about2', 'feedback'], true) ? 'area' : 'text', '', 'w2'); echo '</div></div><div class="bx-set"><h2>Photos</h2><div class="bx-photos">';
        foreach (['floor' => 'Inside the shop', 'cut' => 'Hair', 'beard' => 'Beard', 'lather' => 'Shaves', 'towel' => 'Facials', 'tools' => 'Tools band', 'chair' => 'About, large', 'counter' => 'About, small', 'shears' => 'Booking band'] as $k => $l) bx_photo("ph[$k]", $l, $x['photos'][$k] ?? '', $k); echo '</div></div><div class="bx-set"><h2>What customers say</h2>';
        bx_rows($x['quotes'], function ($i, $q) { echo '<div class="bx-g">'; bx_in("q[$i][name]", 'Name', $q['name']); bx_in("q[$i][text]", 'Words', $q['text'], 'area', '', 'w3'); echo '</div>'; }, ['name' => '', 'text' => ''], 'Add a quote'); echo '</div>';
    });
}

/* ---------- Tablets ---------- */
function bx_new_device($name, $shop, $kind) {
    $key = bin2hex(random_bytes(20)); $all = get_option('bx_devices', []);
    $all[] = ['id' => substr(hash('sha256', $key), 0, 10), 'name' => $name, 'shop' => $shop, 'kind' => $kind, 'hash' => hash('sha256', $key), 'made' => time(), 'seen' => 0];
    update_option('bx_devices', $all, false); return $key;
}
add_action('admin_post_bx_tablet', function () {
    check_admin_referer('bx_tablet'); if (!current_user_can('manage_options')) wp_die('You cannot do that.', '', 403);
    $to = admin_url('admin.php?page=bx-tablets');
    if (!empty($_POST['off'])) { update_option('bx_devices', array_values(array_filter(get_option('bx_devices', []), function ($d) { return $d['id'] !== $_POST['off']; })), false); wp_safe_redirect($to); exit; }
    $shop = bx_find('shops', sanitize_key($_POST['shop'] ?? '')); if (!$shop) wp_die('Please choose a shop.'); $kind = ($_POST['kind'] ?? '') === 'calendar' ? 'calendar' : 'tablet';
    $name = mb_substr(sanitize_text_field(wp_unslash($_POST['name'] ?? '')), 0, 60) ?: ($kind === 'calendar' ? 'Calendar' : 'Tablet') . ', ' . $shop['name'];
    // The link is shown once; only a fingerprint of it is stored.
    set_transient('bx_link_' . get_current_user_id(), [$kind, bx_new_device($name, $shop['id'], $kind), $name], 600); wp_safe_redirect($to); exit;
});
function bx_p_tablets() {
    $new = get_transient('bx_link_' . get_current_user_id()); delete_transient('bx_link_' . get_current_user_id()); $post = esc_url(admin_url('admin-post.php'));
    echo '<div class="wrap bx"><h1>Tablets & widgets</h1><p class="bx-intro">Show live bookings on an iPad or Android tablet without signing in to WordPress.</p>';
    if ($new) {
        [$kind, $key, $name] = $new; $url = $kind === 'calendar' ? preg_replace('/^https?:/', 'webcal:', home_url('/?bx_cal=' . $key)) : bx_board_url($key);
        echo '<div class="bx-set bx-new"><div class="bx-qr" data-url="' . esc_attr($url) . '"></div><div><h2>' . esc_html($name) . ' is ready</h2><p>' . ($kind === 'calendar' ? 'Scan this with the phone or tablet camera, or open the link on it, and choose Subscribe.' : 'Point the tablet\'s camera at this code and open the link. The tablet then shows how to go full screen and add the widget.') . '</p><p><input type="text" readonly value="' . esc_attr($url) . '" aria-label="Link"> <button type="button" class="button bx-copy">Copy link</button></p><p><strong>This is shown once.</strong> Anyone with the link can see customer names' . ($kind === 'calendar' ? '' : ' and phone numbers') . ', so treat it like a key. If a tablet is lost, switch it off below.</p></div></div>';
    }
    echo '<div class="bx-set"><h2>Connect a tablet</h2><form method="post" action="' . $post . '" class="bx-g"><input type="hidden" name="action" value="bx_tablet">'; wp_nonce_field('bx_tablet'); bx_pick('shop', 'Shop', '', array_column(bx_get('shops'), 'name', 'id')); bx_pick('kind', 'Type', 'tablet', ['tablet' => 'Live board and widget', 'calendar' => 'Calendar feed (Apple or Google)']); bx_in('name', 'Name, so you can tell them apart', '', 'text', 'placeholder="Front counter iPad"'); echo '<p class="bx-end"><button class="button button-primary">Make a link</button></p></form></div><div class="bx-set"><h2>Connected</h2>';
    $all = get_option('bx_devices', []); if (!$all) echo '<p>Nothing connected yet.</p>';
    else { echo '<table class="widefat striped"><thead><tr><th>Name</th><th>Shop</th><th>Type</th><th>Last used</th><th></th></tr></thead><tbody>'; foreach ($all as $d) { echo '<tr><td><strong>' . esc_html($d['name']) . '</strong></td><td>' . esc_html(bx_find('shops', $d['shop'])['name'] ?? '') . '</td><td>' . ($d['kind'] === 'calendar' ? 'Calendar feed' : 'Board and widget') . '</td><td>' . ($d['seen'] ? esc_html(human_time_diff($d['seen']) . ' ago') : 'Not yet') . '</td><td><form method="post" action="' . $post . '"><input type="hidden" name="action" value="bx_tablet"><input type="hidden" name="off" value="' . esc_attr($d['id']) . '">'; wp_nonce_field('bx_tablet', '_wpnonce', false); echo '<button class="button-link-delete">Switch off</button></form></td></tr>'; } echo '</tbody></table>'; }
    echo '</div></div>';
}

/* Customer details are included when WordPress exports or erases a person's data. */
add_filter('wp_privacy_personal_data_exporters', function ($x) { $x['barberx'] = ['exporter_friendly_name' => 'Barber X bookings', 'callback' => function ($email) { global $wpdb; $o = []; foreach ($wpdb->get_results($wpdb->prepare('SELECT * FROM ' . bx_table() . ' WHERE email=%s', $email)) as $r) $o[] = ['group_id' => 'bookings', 'group_label' => 'Bookings', 'item_id' => 'bx-' . $r->id, 'data' => [['name' => 'When', 'value' => bx_when($r->starts)], ['name' => 'Service', 'value' => $r->label], ['name' => 'Name', 'value' => $r->name], ['name' => 'Phone', 'value' => $r->phone], ['name' => 'Note', 'value' => $r->note]]]; return ['data' => $o, 'done' => true]; }]; return $x; });
add_filter('wp_privacy_personal_data_erasers', function ($x) { $x['barberx'] = ['eraser_friendly_name' => 'Barber X bookings', 'callback' => function ($email) { global $wpdb; $n = $wpdb->query($wpdb->prepare('UPDATE ' . bx_table() . " SET name='Removed',phone='',email='',note='',token='' WHERE email=%s AND ends<%d", $email, time())); $left = (int) $wpdb->get_var($wpdb->prepare('SELECT COUNT(*) FROM ' . bx_table() . ' WHERE email=%s', $email)); return ['items_removed' => (bool) $n, 'items_retained' => (bool) $left, 'messages' => $left ? ['Upcoming bookings were kept.'] : [], 'done' => true]; }]; return $x; });

// Bookings first in the menu, feedback last.
add_action('admin_menu', function () {
    global $submenu; if (empty($submenu['bx-bookings'])) return; $a = $b = [];
    foreach ($submenu['bx-bookings'] as $i) { if (strpos($i[2], 'edit.php') === 0) $b[] = $i; else $a[] = $i; }
    $submenu['bx-bookings'] = array_merge($a, $b);
}, 999);
