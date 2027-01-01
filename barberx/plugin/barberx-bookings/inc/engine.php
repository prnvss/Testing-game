<?php
// Free times, taking a booking and changing one.
if (!defined('ABSPATH')) exit;

function bx_day($ymd) {
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', (string) $ymd, wp_timezone());
    return $d && $d->format('Y-m-d') === $ymd ? $d : null;
}
function bx_date($ts, $format) { return wp_date($format, (int) $ts); }

// Opening and closing moments of a shop on a day, or null when shut.
function bx_open($shop, DateTimeImmutable $day) {
    foreach (bx_get('closed') as $c) if (in_array($c['shop'], ['', $shop['id']], true) && $day->format('Y-m-d') >= $c['from'] && $day->format('Y-m-d') <= ($c['to'] ?: $c['from'])) return null;
    $h = $shop['hours'][(int) $day->format('N')] ?? '';
    if (!preg_match('/^(\d\d):(\d\d)-(\d\d):(\d\d)$/', $h, $m)) return null;
    return [$day->setTime((int) $m[1], (int) $m[2])->getTimestamp(), $day->setTime((int) $m[3], (int) $m[4])->getTimestamp()];
}
// Who can take a booking that day: named barbers, or numbered chairs when none are listed.
function bx_chairs($shop, DateTimeImmutable $day) {
    $b = bx_barbers($shop['id']);
    if (!$b) { $o = []; for ($i = 1; $i <= max(1, (int) $shop['chairs']); $i++) $o[] = ['id' => "chair$i", 'name' => "Chair $i"]; return $o; }
    $n = (int) $day->format('N');
    return array_values(array_filter($b, function ($x) use ($n) { return in_array($n, array_map('intval', $x['days']), true); }));
}
function bx_taken($shop, $from, $to, $except = 0) {
    global $wpdb;
    return $wpdb->get_results($wpdb->prepare('SELECT id,chair,starts,ends FROM ' . bx_table() . " WHERE shop=%s AND starts<%d AND ends>%d AND status NOT IN ('cancelled','noshow') AND id<>%d", $shop, $to, $from, $except));
}
// The chairs that are free for the whole of a slot.
function bx_free($chairs, $taken, $from, $to) {
    $ids = array_column($chairs, 'id'); $busy = []; $spare = 0;
    foreach ($taken as $t) if ($t->starts < $to && $t->ends > $from) {
        if ($t->chair === '*') return [];
        if (in_array($t->chair, $ids, true)) $busy[$t->chair] = 1; else $spare++;
    }
    $free = array_values(array_diff($ids, array_keys($busy)));
    return $spare ? array_slice($free, $spare) : $free;
}
function bx_slots($shop, $service, $ymd, $chair = '', $except = 0, $staff = false) {
    $day = bx_day($ymd); $r = bx_get('rules');
    if (!$day || !($open = bx_open($shop, $day))) return [];
    $now = time(); $last = $now + $r['ahead'] * DAY_IN_SECONDS;
    $len = $service['mins'] * 60; $step = max(5, (int) $r['step']) * 60; $chairs = bx_chairs($shop, $day);
    $taken = bx_taken($shop['id'], $open[0], $open[1], $except); $out = [];
    for ($t = $open[0]; $t + $len <= $open[1]; $t += $step) {
        if ($t < $now + ($staff ? -$step : $r['lead'] * 60) || (!$staff && $t > $last)) continue;
        $free = bx_free($chairs, $taken, $t, $t + $len);
        if ($chair ? in_array($chair, $free, true) : $free) $out[] = $t;
    }
    return $out;
}
function bx_next($shop, $service, $days = 10) {
    for ($i = 0; $i < $days; $i++) if ($s = bx_slots($shop, $service, wp_date('Y-m-d', time() + $i * DAY_IN_SECONDS))) return $s[0];
    return 0;
}
function bx_row($id) { global $wpdb; return $wpdb->get_row($wpdb->prepare('SELECT * FROM ' . bx_table() . ' WHERE id=%d', $id)); }
function bx_by_token($t) { global $wpdb; return preg_match('/^[a-f0-9]{32}$/', (string) $t) ? $wpdb->get_row($wpdb->prepare('SELECT * FROM ' . bx_table() . ' WHERE token=%s', $t)) : null; }

// Runs $do while nobody else can take a time in the same shop.
function bx_locked($shop, callable $do) {
    global $wpdb; $k = 'bx_' . $wpdb->prefix . $shop;
    if (!$wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s,8)', $k))) return new WP_Error('bx_busy', 'The booking book is busy. Please try again.', ['status' => 503]);
    try { return $do(); } finally { $wpdb->query($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $k)); }
}
function bx_gone() { return new WP_Error('bx_taken', 'That time has just been taken. Please choose another.', ['status' => 409]); }

// $b: shop, service, start, chair, name, phone, email, note, source
function bx_take($b, $staff = false) {
    global $wpdb;
    $shop = bx_find('shops', $b['shop']); $service = bx_find('services', $b['service']);
    if (!$shop || !$service || (!$staff && empty($service['on']))) return new WP_Error('bx_bad', 'Please choose a shop and a service.', ['status' => 400]);
    return bx_locked($shop['id'], function () use ($b, $shop, $service, $staff, $wpdb) {
        $start = (int) $b['start']; $ymd = bx_date($start, 'Y-m-d');
        if (!in_array($start, bx_slots($shop, $service, $ymd, $b['chair'], 0, $staff), true)) return bx_gone();
        $end = $start + $service['mins'] * 60; $chair = $b['chair'];
        if (!$chair) $chair = bx_quietest($shop, $ymd, $start, $end);
        $row = ['token' => bin2hex(random_bytes(16)), 'shop' => $shop['id'], 'chair' => $chair, 'service' => $service['id'], 'label' => $service['name'], 'name' => $b['name'], 'phone' => $b['phone'], 'email' => $b['email'], 'note' => $b['note'], 'starts' => $start, 'ends' => $end, 'status' => 'booked', 'source' => $b['source'], 'created' => time()];
        if (!$wpdb->insert(bx_table(), $row)) return new WP_Error('bx_db', 'The booking could not be saved. Please call the shop.', ['status' => 500]);
        return bx_row($wpdb->insert_id);
    });
}
// "Anyone" goes to the free chair with the fewest bookings that day.
function bx_quietest($shop, $ymd, $start, $end, $except = 0) {
    $day = bx_day($ymd); $taken = bx_taken($shop['id'], $day->getTimestamp(), $day->modify('+1 day')->getTimestamp(), $except);
    $free = bx_free(bx_chairs($shop, $day), $taken, $start, $end); $n = array_count_values(array_column($taken, 'chair'));
    usort($free, function ($a, $b) use ($n) { return ($n[$a] ?? 0) <=> ($n[$b] ?? 0); });
    return $free[0];
}
function bx_move($row, $start) {
    global $wpdb; $shop = bx_find('shops', $row->shop); $service = bx_find('services', $row->service);
    if (!$shop || !$service) return new WP_Error('bx_bad', 'Please call the shop to change this booking.', ['status' => 400]);
    return bx_locked($shop['id'], function () use ($row, $start, $shop, $service, $wpdb) {
        $ymd = bx_date($start, 'Y-m-d'); $len = $row->ends - $row->starts;
        if (!in_array($start, bx_slots($shop, $service, $ymd, '', $row->id), true)) return bx_gone();
        $keep = in_array($start, bx_slots($shop, $service, $ymd, $row->chair, $row->id), true);
        $wpdb->update(bx_table(), ['starts' => $start, 'ends' => $start + $len, 'reminded' => 0, 'chair' => $keep ? $row->chair : bx_quietest($shop, $ymd, $start, $start + $len, $row->id)], ['id' => $row->id]);
        return bx_row($row->id);
    });
}
function bx_can_change($row) { return $row->status === 'booked' && $row->starts - time() > bx_get('rules')['cancel'] * HOUR_IN_SECONDS; }
function bx_chair_name($row) {
    if ($row->chair === '*') return 'Whole shop';
    if ($b = bx_find('barbers', $row->chair)) return $b['name'];
    return preg_match('/^chair(\d+)$/', $row->chair, $m) ? 'Chair ' . $m[1] : '';
}
