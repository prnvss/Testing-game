<?php
/**
 * Plugin Name:       Store Studio
 * Description:       A sandbox where visitors design their own online store, with WooCommerce products, one-click publishing and a paid WordPress theme download. Add [store_studio] to any page.
 * Version:           1.0.0
 * Requires at least: 6.4
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * Text Domain:       store-studio
 */

defined( 'ABSPATH' ) || exit;

define( 'STORE_STUDIO_VERSION', '1.0.0' );
define( 'STORE_STUDIO_DIR', plugin_dir_path( __FILE__ ) );
define( 'STORE_STUDIO_URL', plugin_dir_url( __FILE__ ) );

require_once STORE_STUDIO_DIR . 'inc/core.php';
require_once STORE_STUDIO_DIR . 'inc/studio.php';
require_once STORE_STUDIO_DIR . 'inc/pack.php';
require_once STORE_STUDIO_DIR . 'inc/shop.php';

add_action(
	'before_woocommerce_init',
	function () {
		if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'cart_checkout_blocks', __FILE__, true );
		}
	}
);

$store_studio_core = new Store_Studio_Core( STORE_STUDIO_DIR . 'app/', STORE_STUDIO_URL . 'app/' );
new Store_Studio_Sandbox( $store_studio_core );
new Store_Studio_Shop( $store_studio_core );

register_deactivation_hook(
	__FILE__,
	function () {
		wp_clear_scheduled_hook( 'store_studio_cleanup' );
	}
);
