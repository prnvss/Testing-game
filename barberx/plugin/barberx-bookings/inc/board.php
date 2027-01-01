<?php
// The live board for shop tablets, and the feeds the home-screen widgets read.
if (!defined('ABSPATH')) exit;

function bx_board_url($key) { return home_url('/?bx_board=' . $key); }
function bx_board_config($extra) {
    return $extra + ['api' => esc_url_raw(rest_url('barberx/v1')), 'assets' => BX_URL . 'assets/', 'ver' => BX_VER];
}
function bx_logo() { return function_exists('bx_theme_img') ? bx_theme_img('logo') : BX_URL . 'assets/icon-192.png'; }

add_action('template_redirect', function () {
    if (isset($_GET['bx_ics'])) {
        $b = bx_by_token($_GET['bx_ics']); if (!$b) wp_die('We could not find that booking.', '', 404);
        nocache_headers(); header('Content-Type: text/calendar; charset=utf-8'); header('Content-Disposition: attachment; filename="barber-x.ics"'); echo bx_ics([$b]); exit;
    }
    if (isset($_GET['bx_cal'])) {
        global $wpdb; $d = bx_device((string) $_GET['bx_cal']); if (!$d || $d['kind'] !== 'calendar') { status_header(404); exit; }
        $rows = $wpdb->get_results($wpdb->prepare('SELECT * FROM ' . bx_table() . " WHERE shop=%s AND starts>%d AND status NOT IN ('cancelled','noshow','block') ORDER BY starts LIMIT 500", $d['shop'], time() - 7 * DAY_IN_SECONDS));
        nocache_headers(); header('Content-Type: text/calendar; charset=utf-8'); echo bx_ics($rows, 'Barber X ' . (bx_find('shops', $d['shop'])['name'] ?? ''), true); exit;
    }
    if (isset($_GET['bx_sw'])) { header('Content-Type: text/javascript; charset=utf-8'); header('Cache-Control: no-cache'); readfile(BX_DIR . '/assets/board-sw.js'); exit; }
    if (isset($_GET['bx_manifest'])) {
        $key = preg_replace('/[^a-f0-9]/', '', (string) $_GET['bx_manifest']);
        nocache_headers(); header('Content-Type: application/manifest+json');
        echo wp_json_encode(['id' => '/?bx_board', 'name' => 'Barber X Bookings', 'short_name' => 'Bookings', 'start_url' => bx_board_url($key), 'scope' => home_url('/'), 'display' => 'fullscreen', 'display_override' => ['fullscreen', 'standalone'], 'background_color' => '#14100d', 'theme_color' => '#14100d', 'icons' => [['src' => BX_URL . 'assets/icon-192.png', 'sizes' => '192x192', 'type' => 'image/png'], ['src' => BX_URL . 'assets/icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any']]], JSON_UNESCAPED_SLASHES); exit;
    }
    if (isset($_GET['bx_ipad'])) {
        $d = bx_device((string) $_GET['bx_ipad']); if (!$d || $d['kind'] !== 'tablet') { status_header(404); exit; }
        nocache_headers(); header('Content-Type: text/plain; charset=utf-8');
        echo strtr(file_get_contents(BX_DIR . '/assets/ipad-widget.js'), ['{{SITE}}' => rest_url('barberx/v1/board'), '{{KEY}}' => $_GET['bx_ipad'], '{{BOARD}}' => bx_board_url($_GET['bx_ipad'])]); exit;
    }
    if (isset($_GET['bx_board'])) {
        $key = (string) $_GET['bx_board']; $d = bx_device($key); if ($d && $d['kind'] !== 'tablet') $d = null;
        nocache_headers(); header('Referrer-Policy: no-referrer'); header('X-Robots-Tag: noindex, nofollow');
        if (!$d) { status_header(404); wp_die('This tablet link has been switched off. In WordPress, go to Barber X, then Tablets & widgets, and make a new one.', 'Barber X Bookings', 404); }
        $cfg = bx_board_config(['key' => $key, 'mode' => 'tablet', 'device' => $d['name'], 'ipad' => home_url('/?bx_ipad=' . $key), 'apk' => BX_URL . 'assets/barberx-widget.apk', 'pair' => 'barberx://pair?site=' . rawurlencode(rest_url('barberx/v1/board')) . '&key=' . $key . '&board=' . rawurlencode(bx_board_url($key)), 'logo' => bx_logo()]);
        ?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Barber X Bookings</title>
<link rel="manifest" href="<?php echo esc_url(home_url('/?bx_manifest=' . $key)); ?>"><meta name="theme-color" content="#14100d"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Bookings"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="apple-touch-icon" href="<?php echo esc_url(BX_URL . 'assets/icon-180.png'); ?>">
<link rel="stylesheet" href="<?php echo esc_url(BX_URL . 'assets/board.css?ver=' . BX_VER); ?>"></head><body class="bxb-page"><div id="bx-board"></div><script>window.BXB=<?php echo wp_json_encode($cfg, JSON_HEX_TAG | JSON_HEX_AMP); ?></script><script src="<?php echo esc_url(BX_URL . 'assets/board.js?ver=' . BX_VER); ?>"></script></body></html><?php exit;
    }
}, 1);
