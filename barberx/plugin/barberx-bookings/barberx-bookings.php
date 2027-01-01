<?php
/**
 * Plugin Name: Barber X Bookings
 * Description: Online bookings for Barber X. New bookings show on the WordPress dashboard and on shop tablets.
 * Version: 1.0.0
 * Requires at least: 6.2
 * Requires PHP: 7.4
 * Author: TJ Frames x PS Websites
 * License: GPL-2.0-or-later
 * Text Domain: barberx
 */
if (!defined('ABSPATH')) exit;
define('BX_VER', '1.0.0');
define('BX_DIR', __DIR__);
define('BX_URL', plugin_dir_url(__FILE__));
foreach (['data', 'engine', 'mail', 'api', 'board', 'admin'] as $f) require BX_DIR . "/inc/$f.php";

register_activation_hook(__FILE__, 'bx_install');
register_deactivation_hook(__FILE__, function () { wp_clear_scheduled_hook('bx_hourly'); });
add_action('plugins_loaded', function () { if (get_option('bx_db') !== BX_VER) bx_install(); });

function bx_install() {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    dbDelta('CREATE TABLE ' . bx_table() . " (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        token varchar(40) NOT NULL DEFAULT '',
        shop varchar(32) NOT NULL DEFAULT '',
        chair varchar(32) NOT NULL DEFAULT '',
        service varchar(32) NOT NULL DEFAULT '',
        label varchar(120) NOT NULL DEFAULT '',
        name varchar(80) NOT NULL DEFAULT '',
        phone varchar(30) NOT NULL DEFAULT '',
        email varchar(120) NOT NULL DEFAULT '',
        note varchar(400) NOT NULL DEFAULT '',
        starts int(10) unsigned NOT NULL DEFAULT 0,
        ends int(10) unsigned NOT NULL DEFAULT 0,
        status varchar(12) NOT NULL DEFAULT 'booked',
        source varchar(12) NOT NULL DEFAULT 'web',
        created int(10) unsigned NOT NULL DEFAULT 0,
        reminded tinyint(1) NOT NULL DEFAULT 0,
        PRIMARY KEY  (id),
        KEY shop_time (shop,starts),
        KEY token (token)
    ) " . $wpdb->get_charset_collate() . ';');
    add_option('barberx', bx_defaults());
    add_option('bx_devices', [], '', false);
    // A new WordPress site runs on UTC; the shops are in Adelaide.
    if (!get_option('timezone_string') && !(float) get_option('gmt_offset')) update_option('timezone_string', 'Australia/Adelaide');
    if (!get_role('bx_staff')) add_role('bx_staff', 'Barber X staff', ['read' => true, 'bx_bookings' => true]);
    foreach (['administrator', 'editor'] as $r) if ($r = get_role($r)) $r->add_cap('bx_bookings');
    if (!wp_next_scheduled('bx_hourly')) wp_schedule_event(time() + 300, 'hourly', 'bx_hourly');
    update_option('bx_db', BX_VER);
}
