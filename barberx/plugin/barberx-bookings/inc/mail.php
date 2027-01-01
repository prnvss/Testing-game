<?php
// Emails to the customer and the shop, and the calendar file.
if (!defined('ABSPATH')) exit;

function bx_ics_text($s) { return str_replace(["\\", ';', ',', "\r", "\n"], ["\\\\", '\;', '\,', '', '\n'], $s); }
function bx_ics($rows, $name = 'Barber X', $forShop = false) {
    $o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Barber X//Bookings//EN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' . bx_ics_text($name), 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M'];
    foreach ($rows as $r) {
        $shop = bx_find('shops', $r->shop); $title = $forShop ? $r->name . ' · ' . $r->label : 'Barber X: ' . $r->label;
        array_push($o, 'BEGIN:VEVENT', 'UID:bx-' . $r->id . '@' . wp_parse_url(home_url(), PHP_URL_HOST), 'DTSTAMP:' . gmdate('Ymd\THis\Z'), 'DTSTART:' . gmdate('Ymd\THis\Z', $r->starts), 'DTEND:' . gmdate('Ymd\THis\Z', $r->ends),
            'SUMMARY:' . bx_ics_text($title), 'LOCATION:' . bx_ics_text($shop ? 'Barber X ' . $shop['name'] . ', ' . $shop['address'] : ''), 'DESCRIPTION:' . bx_ics_text($forShop ? bx_chair_name($r) : ($shop ? 'Phone ' . $shop['phone'] : '')), 'END:VEVENT');
    }
    $o[] = 'END:VCALENDAR';
    // Calendar files may not have lines longer than 75 bytes.
    return implode("\r\n", array_map(function ($l) { $r = ''; while (strlen($l) > 73) { $p = mb_strcut($l, 0, 73); $r .= $p . "\r\n "; $l = substr($l, strlen($p)); } return $r . $l; }, $o)) . "\r\n";
}

function bx_mail($to, $subject, $title, $rows, $text, $button = null, $ics = null, $reply = '') {
    $td = ''; foreach ($rows as $k => $v) if ((string) $v !== '') $td .= '<tr><td style="padding:10px 0;border-bottom:1px solid #ddd6ca;color:#6d665e;width:110px">' . esc_html($k) . '</td><td style="padding:10px 0;border-bottom:1px solid #ddd6ca;font-weight:bold">' . esc_html($v) . '</td></tr>';
    $html = '<div style="background:#14100d;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#14100d"><div style="max-width:520px;margin:auto;background:#f1ece2;border-radius:20px;overflow:hidden"><div style="background:#f4831f;padding:20px 28px;font-weight:900;font-size:22px;letter-spacing:1px">BARBER X</div><div style="padding:28px"><h1 style="margin:0 0 10px;font-size:26px;line-height:1.2">' . esc_html($title) . '</h1><p style="margin:0 0 18px">' . nl2br(esc_html($text)) . '</p><table width="100%" cellspacing="0" cellpadding="0" style="font-size:16px">' . $td . '</table>'
        . ($button ? '<p style="margin:26px 0 0"><a href="' . esc_url($button[1]) . '" style="background:#14100d;color:#f1ece2;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:12px;display:inline-block">' . esc_html($button[0]) . '</a></p>' : '') . '</div></div></div>';
    $file = []; $dir = '';
    if ($ics) { $dir = trailingslashit(get_temp_dir()) . 'bx' . wp_generate_password(12, false); if (wp_mkdir_p($dir)) { file_put_contents("$dir/barber-x.ics", $ics); $file[] = "$dir/barber-x.ics"; } }
    $head = ['Content-Type: text/html; charset=UTF-8']; if (is_email($reply)) $head[] = "Reply-To: $reply";
    $ok = wp_mail($to, $subject, $html, $head, $file);
    foreach ($file as $f) { unlink($f); rmdir($dir); }
    return $ok;
}
function bx_shop_email($shop) { return is_email($shop['email'] ?? '') ? $shop['email'] : get_option('admin_email'); }
function bx_when($ts) { return bx_date($ts, 'l j F') . ' at ' . bx_date($ts, 'g:i a'); }

// $what: new, moved, cancelled, reminder
function bx_tell($row, $what) {
    $shop = bx_find('shops', $row->shop); if (!$shop) return;
    $info = ['Service' => $row->label, 'When' => bx_when($row->starts), 'Shop' => $shop['name'] . ', ' . $shop['address'], 'Find us' => $shop['where'], 'Barber' => bx_find('barbers', $row->chair) ? bx_chair_name($row) : '', 'Phone' => $shop['phone']];
    $link = ['Change or cancel', bx_page('book', ['manage' => $row->token])]; $h = (int) bx_get('rules')['cancel'];
    $first = strtok($row->name, ' ');
    $c = ['new' => ["You're booked in, $first", "See you soon. If something comes up, you can change or cancel online until $h hours before."], 'moved' => ["Your new time, $first", 'We have moved your booking. Here are the new details.'], 'cancelled' => ['Your booking is cancelled', 'Thanks for letting us know. Book again whenever you are ready.'], 'reminder' => ["See you soon, $first", "A quick reminder about your booking. You can change or cancel online until $h hours before."]][$what];
    if ($what === 'cancelled' && $row->source === 'shop') $c[1] = "Sorry, the shop had to cancel this one. Book another time below, or call us on {$shop['phone']}.";
    if (is_email($row->email)) bx_mail($row->email, $c[0] . ' · Barber X', $c[0], $info, $c[1], $what === 'cancelled' ? ['Book again', bx_page('book')] : $link, $what === 'cancelled' ? null : bx_ics([$row]), bx_shop_email($shop));
    if ($what !== 'reminder' && $row->source === 'web') {
        $t = ['new' => 'New booking', 'moved' => 'Booking moved', 'cancelled' => 'Booking cancelled'][$what];
        bx_mail(bx_shop_email($shop), "$t: {$row->name}, " . bx_date($row->starts, 'D j M g:i a') . " ({$shop['name']})", $t, ['Customer' => $row->name, 'Phone' => $row->phone, 'Email' => $row->email, 'Service' => $row->label, 'When' => bx_when($row->starts), 'Shop' => $shop['name'], 'With' => bx_chair_name($row), 'Note' => $row->note], 'It is already on your dashboard and tablets.', ['Open the dashboard', admin_url()], null, $row->email);
    }
}

add_action('bx_hourly', function () {
    global $wpdb; if (!bx_get('rules')['remind']) return;
    $rows = $wpdb->get_results($wpdb->prepare('SELECT * FROM ' . bx_table() . " WHERE status='booked' AND reminded=0 AND email<>'' AND starts BETWEEN %d AND %d AND created < starts-43200 LIMIT 100", time() + 7200, time() + 93600));
    foreach ($rows as $r) { $wpdb->update(bx_table(), ['reminded' => 1], ['id' => $r->id]); bx_tell($r, 'reminder'); }
});
