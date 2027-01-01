<?php
// Deleting the plugin keeps the bookings. Add define('BX_REMOVE_DATA', true); to wp-config.php first to wipe them.
if (!defined('WP_UNINSTALL_PLUGIN')) exit;
remove_role('bx_staff');
if (defined('BX_REMOVE_DATA') && BX_REMOVE_DATA) {
    global $wpdb; $wpdb->query("DROP TABLE IF EXISTS {$wpdb->prefix}bx_bookings");
    foreach (['barberx', 'bx_devices', 'bx_db'] as $o) delete_option($o);
}
