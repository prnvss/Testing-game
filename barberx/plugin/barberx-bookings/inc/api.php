<?php
// The addresses the booking form, dashboard, tablets and widgets talk to.
if (!defined('ABSPATH')) exit;

// Signed-in staff see every shop; a tablet sees the shop its key was made for.
function bx_who(?WP_REST_Request $r = null) {
    static $who = [];
    $key = $r ? (string) $r->get_header('x_bx_key') : '';
    if ($key !== '') { if (!array_key_exists($key, $who)) { $d = bx_device($key); $who[$key] = $d && $d['kind'] === 'tablet' ? $d : null; } return $who[$key]; } // A calendar link never opens the board.
    return current_user_can('bx_bookings') ? ['name' => wp_get_current_user()->display_name, 'shop' => '', 'id' => ''] : null;
}
function bx_device($key) {
    if (!preg_match('/^[a-f0-9]{40}$/', $key)) return null;
    $all = get_option('bx_devices', []); $h = hash('sha256', $key);
    foreach ($all as $i => $d) if (hash_equals($d['hash'], $h)) {
        if (time() - ($d['seen'] ?? 0) > 300) { $all[$i]['seen'] = time(); update_option('bx_devices', $all, false); }
        return $d;
    }
    return null;
}
function bx_view($r) {
    return ['id' => (int) $r->id, 'shop' => $r->shop, 'chair' => $r->chair, 'with' => bx_chair_name($r), 'service' => $r->label, 'name' => $r->name, 'phone' => $r->phone, 'note' => $r->note, 'start' => (int) $r->starts, 'end' => (int) $r->ends, 'time' => bx_date($r->starts, 'g:i'), 'ap' => bx_date($r->starts, 'a'), 'status' => $r->status, 'source' => $r->source, 'created' => (int) $r->created];
}
function bx_mine($r) {
    $s = bx_find('shops', $r->shop);
    return ['service' => $r->label, 'serviceId' => $r->service, 'shop' => $r->shop, 'shopName' => $s['name'] ?? '', 'address' => $s['address'] ?? '', 'phone' => $s['phone'] ?? '', 'map' => $s['map'] ?? '', 'with' => bx_find('barbers', $r->chair) ? bx_chair_name($r) : '', 'when' => bx_when($r->starts), 'start' => (int) $r->starts, 'status' => $r->status, 'change' => bx_can_change($r), 'token' => $r->token, 'name' => $r->name, 'ics' => add_query_arg('bx_ics', $r->token, home_url('/'))];
}
function bx_err($msg, $status = 400) { return new WP_Error('bx', $msg, ['status' => $status]); }
// Stops one visitor from filling the book.
function bx_slow($what, $max, $secs) {
    $k = 'bx_' . $what . md5(wp_salt() . ($_SERVER['REMOTE_ADDR'] ?? '')); $n = (int) get_transient($k);
    if ($n >= $max) return true;
    set_transient($k, $n + 1, $secs); return false;
}

add_action('rest_api_init', function () {
    $open = '__return_true'; $staff = function ($r) { return bx_who($r) ? true : new WP_Error('bx_auth', 'This tablet is not connected. Ask for a new link.', ['status' => 401]); };
    $add = function ($path, $method, $fn, $ok) { register_rest_route('barberx/v1', $path, ['methods' => $method, 'permission_callback' => $ok, 'callback' => function ($r) use ($fn) { $x = $fn($r); if (is_wp_error($x)) return $x; $x = rest_ensure_response($x); $x->header('Cache-Control', 'no-store, private'); return $x; }]); };

    $add('/slots', 'GET', function ($r) {
        $shop = bx_find('shops', $r['shop']); $service = bx_find('services', $r['service']);
        if (!$shop || !$service) return bx_err('Please choose a shop and a service.');
        $staff = (bool) bx_who($r) && $r['staff']; $mine = bx_by_token($r['manage']); $except = $mine ? (int) $mine->id : 0;
        $from = bx_day($r['from']) ?: new DateTimeImmutable('today', wp_timezone()); $days = [];
        for ($i = 0; $i < min(14, max(1, (int) $r['days'])); $i++) {
            $d = $from->modify("+$i day"); $ymd = $d->format('Y-m-d');
            $days[] = ['day' => $ymd, 'open' => (bool) bx_open($shop, $d), 'slots' => array_map(function ($t) { return ['t' => $t, 'l' => bx_date($t, 'g:i a'), 'h' => (int) bx_date($t, 'G')]; }, bx_slots($shop, $service, $ymd, (string) $r['barber'], $except, $staff))];
        }
        return ['days' => $days, 'today' => wp_date('Y-m-d')];
    }, $open);

    $add('/next', 'GET', function () {
        $out = []; $all = bx_services(); if (!$all) return $out;
        usort($all, function ($a, $b) { return $a['mins'] <=> $b['mins']; });
        foreach (bx_get('shops') as $s) { $t = bx_next($s, $all[0]); $d = $t ? bx_date($t, 'Y-m-d') : ''; $out[$s['id']] = $t ? ($d === wp_date('Y-m-d') ? 'Today' : ($d === wp_date('Y-m-d', time() + DAY_IN_SECONDS) ? 'Tomorrow' : bx_date($t, 'l'))) . ', ' . bx_date($t, 'g:i a') : ''; }
        return $out;
    }, $open);

    $add('/book', 'POST', function ($r) {
        if ((string) $r['website'] !== '') return bx_err('Please try again.');
        $name = mb_substr(sanitize_text_field($r['name']), 0, 80); $phone = mb_substr(preg_replace('/[^0-9+() ]/', '', (string) $r['phone']), 0, 30); $email = sanitize_email($r['email']);
        $n = strlen(preg_replace('/\D/', '', $phone));
        if (mb_strlen($name) < 2) return bx_err('Please tell us your name.');
        if ($n < 8 || $n > 15) return bx_err('Please check your phone number.');
        if (!is_email($email)) return bx_err('Please check your email address.');
        global $wpdb;
        if ((int) $wpdb->get_var($wpdb->prepare('SELECT COUNT(*) FROM ' . bx_table() . " WHERE status='booked' AND starts>%d AND email=%s", time(), $email)) >= 4) return bx_err('You already have four bookings coming up. Please call the shop to add more.', 429);
        if (bx_slow('book', 60, HOUR_IN_SECONDS)) return bx_err('That is a lot of bookings in one hour. Please call the shop.', 429);
        $row = bx_take(['shop' => (string) $r['shop'], 'service' => (string) $r['service'], 'start' => (int) $r['start'], 'chair' => bx_find('barbers', $r['barber']) ? (string) $r['barber'] : '', 'name' => $name, 'phone' => $phone, 'email' => $email, 'note' => mb_substr(sanitize_textarea_field($r['note']), 0, 400), 'source' => 'web']);
        if (is_wp_error($row)) return $row;
        bx_tell($row, 'new'); do_action('bx_booked', $row);
        return bx_mine($row);
    }, $open);

    $add('/mine', 'GET', function ($r) { $b = bx_by_token($r['token']); return $b ? bx_mine($b) : bx_err('We could not find that booking.', 404); }, $open);
    $add('/mine', 'POST', function ($r) {
        global $wpdb; $b = bx_by_token($r['token']);
        if (!$b) return bx_err('We could not find that booking.', 404);
        if (!bx_can_change($b)) return bx_err('It is too close to your booking to change it online. Please call the shop.', 403);
        if ($r['do'] === 'cancel') { $wpdb->update(bx_table(), ['status' => 'cancelled'], ['id' => $b->id]); $b = bx_row($b->id); bx_tell($b, 'cancelled'); }
        else { $b = bx_move($b, (int) $r['start']); if (is_wp_error($b)) return $b; bx_tell($b, 'moved'); }
        return bx_mine($b);
    }, $open);

    $add('/feedback', 'POST', function ($r) {
        if ((string) $r['website'] !== '') return bx_err('Please try again.');
        $name = sanitize_text_field($r['name']); $email = sanitize_email($r['email']); $msg = mb_substr(sanitize_textarea_field($r['message']), 0, 4000);
        if ($name === '' || !is_email($email) || mb_strlen($msg) < 5) return bx_err('Please fill in your name, email and message.');
        if (bx_slow('say', 5, HOUR_IN_SECONDS)) return bx_err('Thanks, we already have your messages.', 429);
        $id = wp_insert_post(['post_type' => 'bx_feedback', 'post_status' => 'private', 'post_title' => mb_substr($name, 0, 80) . ', ' . $email, 'post_content' => $msg]);
        if (!$id) return bx_err('That did not send. Please call the shop.', 500);
        bx_mail(get_option('admin_email'), "Website feedback from $name", 'New feedback', ['From' => $name, 'Email' => $email], $msg, null, null, $email);
        return ['ok' => true];
    }, $open);

    // Staff only from here.
    $add('/board', 'GET', function ($r) {
        global $wpdb; $who = bx_who($r); $day = bx_day($r['day']) ?: new DateTimeImmutable('today', wp_timezone());
        $want = $who['shop'] ?: (bx_find('shops', $r['shop']) ? (string) $r['shop'] : bx_get('shops')[0]['id']);
        $shop = bx_find('shops', $want); if (!$shop) return bx_err('That shop is no longer listed.', 404);
        $a = $day->getTimestamp(); $z = $day->modify('+1 day')->getTimestamp(); $T = bx_table();
        $rows = $wpdb->get_results($wpdb->prepare("SELECT * FROM $T WHERE shop=%s AND starts<%d AND ends>%d AND status<>'cancelled' ORDER BY starts,id", $want, $z, $a));
        $scope = $who['shop'] ? $wpdb->prepare(' AND shop=%s', $who['shop']) : '';
        $last = (int) $wpdb->get_var("SELECT MAX(id) FROM $T");
        $new = $wpdb->get_results($wpdb->prepare("SELECT * FROM $T WHERE source='web' AND status<>'cancelled' AND id<=$last AND id>%d$scope ORDER BY id DESC LIMIT 5", (int) $r['after']));
        $today = new DateTimeImmutable('today', wp_timezone()); $week = []; $open = bx_open($shop, $day);
        for ($i = 0; $i < 7; $i++) { $d = $today->modify("+$i day"); $week[] = ['day' => $d->format('Y-m-d'), 'n' => (int) $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $T WHERE shop=%s AND starts>=%d AND starts<%d AND status NOT IN ('cancelled','block')", $want, $d->getTimestamp(), $d->modify('+1 day')->getTimestamp())), 'open' => (bool) bx_open($shop, $d)]; }
        return ['shop' => ['id' => $want, 'name' => $shop['name']], 'shops' => $who['shop'] ? [] : array_map(function ($s) { return ['id' => $s['id'], 'name' => $s['name']]; }, bx_get('shops')),
            'day' => $day->format('Y-m-d'), 'today' => wp_date('Y-m-d'), 'title' => wp_date('l j F', $a + 43200), 'now' => time(), 'offset' => $day->setTime(12, 0)->getOffset(), 'open' => $open, 'chairs' => bx_chairs($shop, $day),
            'bookings' => array_map('bx_view', $rows), 'new' => $r['after'] === null ? [] : array_map('bx_view', $new), 'last' => $last, 'week' => $week,
            'services' => array_map(function ($s) { return ['id' => $s['id'], 'name' => $s['name'], 'mins' => (int) $s['mins']]; }, bx_services())];
    }, $staff);

    $add('/board', 'POST', function ($r) {
        global $wpdb; $who = bx_who($r); $do = (string) $r['do']; $T = bx_table();
        if ($do === 'add' || $do === 'block') {
            $shop = $who['shop'] ?: (string) $r['shop']; $s = bx_find('shops', $shop); if (!$s) return bx_err('Please choose a shop.');
            if ($do === 'block') {
                $a = (int) $r['start']; $z = $a + max(5, min(1440, (int) $r['mins'])) * 60; $chair = (string) $r['chair'] ?: '*';
                if ($a < time() - DAY_IN_SECONDS) return bx_err('That time has passed.');
                return bx_locked($shop, function () use ($wpdb, $T, $shop, $chair, $a, $z, $r) {
                    foreach (bx_taken($shop, $a, $z) as $t) if ($chair === '*' || $t->chair === $chair || $t->chair === '*') return bx_err('There is already something in that time.', 409);
                    $wpdb->insert($T, ['shop' => $shop, 'chair' => $chair, 'label' => mb_substr(sanitize_text_field($r['label']), 0, 80) ?: 'Blocked', 'starts' => $a, 'ends' => $z, 'status' => 'block', 'source' => 'shop', 'created' => time()]);
                    return bx_view(bx_row($wpdb->insert_id));
                });
            }
            $name = mb_substr(sanitize_text_field($r['name']), 0, 80) ?: 'Walk-in';
            $row = bx_take(['shop' => $shop, 'service' => (string) $r['service'], 'start' => (int) $r['start'], 'chair' => (string) $r['chair'], 'name' => $name, 'phone' => mb_substr(preg_replace('/[^0-9+() ]/', '', (string) $r['phone']), 0, 30), 'email' => '', 'note' => '', 'source' => 'shop'], true);
            return is_wp_error($row) ? $row : bx_view($row);
        }
        $b = bx_row((int) $r['id']);
        if (!$b || ($who['shop'] && $b->shop !== $who['shop'])) return bx_err('That booking was not found.', 404);
        if ($do === 'unblock' && $b->status === 'block') { $wpdb->delete($T, ['id' => $b->id]); return ['ok' => true]; }
        $to = ['booked' => 'booked', 'arrived' => 'arrived', 'done' => 'done', 'noshow' => 'noshow', 'cancel' => 'cancelled'][$do] ?? '';
        if (!$to || $b->status === 'block') return bx_err('That cannot be done.');
        // Bringing a booking back must not land it on top of another one.
        if ($to !== 'cancelled' && $to !== 'noshow' && in_array($b->status, ['cancelled', 'noshow'], true)) foreach (bx_taken($b->shop, (int) $b->starts, (int) $b->ends, (int) $b->id) as $t) if ($t->chair === $b->chair || $t->chair === '*') return bx_err('Someone else now has that time.', 409);
        $wpdb->update($T, ['status' => $to], ['id' => $b->id]); $b = bx_row($b->id);
        if ($to === 'cancelled') { $b->source = 'shop'; bx_tell($b, 'cancelled'); }
        return bx_view($b);
    }, $staff);

    // A light check for the counter in the admin bar.
    $add('/pulse', 'GET', function ($r) {
        global $wpdb; $T = bx_table(); $t = new DateTimeImmutable('today', wp_timezone()); $after = $r['after']; $last = (int) $wpdb->get_var("SELECT MAX(id) FROM $T");
        return ['today' => (int) $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $T WHERE starts>=%d AND starts<%d AND status NOT IN ('cancelled','block','noshow')", $t->getTimestamp(), $t->modify('+1 day')->getTimestamp())), 'last' => $last,
            'new' => $after === null ? [] : array_map(function ($b) { $s = bx_find('shops', $b->shop); return bx_view($b) + ['when' => bx_when($b->starts), 'shopName' => $s['name'] ?? '']; }, $wpdb->get_results($wpdb->prepare("SELECT * FROM $T WHERE source='web' AND status<>'cancelled' AND id<=$last AND id>%d ORDER BY id DESC LIMIT 3", (int) $after)))];
    }, function () { return current_user_can('bx_bookings'); });
});
