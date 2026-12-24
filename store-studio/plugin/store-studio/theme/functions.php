<?php
/** A store made in Store Studio. */

defined( 'ABSPATH' ) || exit;

require_once get_template_directory() . '/inc/core.php';
require_once get_template_directory() . '/inc/elementor.php';

function store_studio_theme_core() {
	static $core;
	if ( ! $core ) {
		$core = new Store_Studio_Core( get_template_directory() . '/app/', get_template_directory_uri() . '/app/' );
	}
	return $core;
}
store_studio_theme_core();

function store_studio_theme_option() {
	return 'store_studio_design_' . get_template();
}

/** Photos shipped with the theme are stored as theme-file://..., so moving the site never breaks them. */
function store_studio_theme_urls( $json, $to_urls ) {
	$pair = array( 'theme-file://', trailingslashit( get_template_directory_uri() ) );
	return $to_urls ? str_replace( $pair[0], $pair[1], $json ) : str_replace( $pair[1] . 'photos/', $pair[0] . 'photos/', $json );
}

/** The file behind a photo that ships with this theme, or ''. */
function store_studio_theme_file( $ref ) {
	$ref = store_studio_theme_urls( $ref, false );
	return preg_match( '#^theme-file://(photos/[a-f0-9]+\.[a-z]+)$#', $ref, $m ) ? get_template_directory() . '/' . $m[1] : '';
}

function store_studio_theme_design() {
	$json = get_option( store_studio_theme_option() );
	if ( ! $json ) {
		$json = file_get_contents( get_template_directory() . '/design.json' );
	}
	return json_decode( store_studio_theme_urls( $json, true ), true );
}

function store_studio_theme_save( $design ) {
	return update_option( store_studio_theme_option(), store_studio_theme_urls( wp_json_encode( $design, JSON_UNESCAPED_SLASHES ), false ), false );
}

add_action(
	'after_setup_theme',
	function () {
		add_theme_support( 'title-tag' );
		add_theme_support( 'post-thumbnails' );
		add_theme_support( 'html5', array( 'search-form', 'gallery', 'caption', 'style', 'script' ) );
		add_theme_support( 'woocommerce' );
		add_theme_support( 'wc-product-gallery-zoom' );
		add_theme_support( 'wc-product-gallery-lightbox' );
		add_theme_support( 'wc-product-gallery-slider' );
	}
);

/** Gives WordPress and WooCommerce pages the design's fonts and colours. */
add_action(
	'wp_enqueue_scripts',
	function () {
		foreach ( store_studio_theme_core()->assets( 'store' )['styles'] as $i => $css ) {
			wp_enqueue_style( 'store-fonts-' . $i, $css, array(), null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters
		}
		wp_enqueue_style( 'store-theme', get_stylesheet_uri(), array(), wp_get_theme()->get( 'Version' ) );
		$look  = store_studio_theme_design()['look'];
		$fonts = store_studio_theme_schema()['fonts'];
		$vars  = '';
		foreach ( array( 'bg' => 'bg', 'surface' => 'surface', 'text' => 'text', 'muted' => 'muted', 'line' => 'line', 'accent' => 'accent', 'on' => 'onAccent' ) as $css => $key ) {
			$c = sanitize_hex_color( isset( $look[ $key ] ) ? $look[ $key ] : '' );
			$vars .= '--ss-' . $css . ':' . ( $c ? $c : ( 'bg' === $css || 'on' === $css ? '#ffffff' : '#111111' ) ) . ';';
		}
		$display = isset( $fonts[ $look['display'] ] ) ? $fonts[ $look['display'] ] : $fonts['inter'];
		$body    = isset( $fonts[ $look['body'] ] ) ? $fonts[ $look['body'] ] : $fonts['inter'];
		$btn     = array( 'pill' => '99px', 'soft' => '6px', 'square' => '0px' );
		$vars   .= '--ss-display:' . $display['stack'] . ';--ss-weight:' . ( empty( $look['weight'] ) ? (int) $display['weight'] : max( 100, min( 900, absint( $look['weight'] ) ) ) ) . ';--ss-body:' . $body['stack'] . ';--ss-radius:' . absint( $look['radius'] ) . 'px;--ss-btn:' . ( isset( $btn[ $look['button'] ] ) ? $btn[ $look['button'] ] : '6px' ) . ';';
		wp_add_inline_style( 'store-theme', ':root{' . $vars . '}' );
	}
);

/* --------------------------------------------------------------- editing */

add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'store-studio/v1',
			'/theme-design',
			array(
				'methods'             => 'POST',
				'permission_callback' => function () {
					return current_user_can( 'edit_theme_options' );
				},
				'callback'            => function ( $req ) {
					$design = Store_Studio_Core::clean_design( $req->get_param( 'design' ) );
					if ( is_wp_error( $design ) ) {
						return $design;
					}
					store_studio_theme_save( $design );
					return rest_ensure_response( array( 'ok' => true ) );
				},
			)
		);
	}
);

/** Google's ownership tag on the home page, and Analytics on every page. */
add_action(
	'wp_head',
	function () {
		$seo = Store_Studio_Core::seo( store_studio_theme_design() );
		if ( $seo['verify'] && is_front_page() ) {
			echo '<meta name="google-site-verification" content="' . esc_attr( $seo['verify'] ) . '">';
		}
		if ( $seo['analytics'] && ! current_user_can( 'edit_theme_options' ) ) {
			echo '<script async src="https://www.googletagmanager.com/gtag/js?id=' . esc_attr( $seo['analytics'] ) . '"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","' . esc_js( $seo['analytics'] ) . '")</script>'; // phpcs:ignore WordPress.WP.EnqueuedResources
		}
	}
);

/** The home page when Elementor draws it still needs its search tags. */
add_action(
	'wp_head',
	function () {
		if ( is_front_page() && store_studio_theme_elementor_is_home() && ! Store_Studio_Core::has_seo_plugin() ) {
			remove_action( 'wp_head', 'rel_canonical' );
			echo store_studio_theme_core()->seo_tags( store_studio_theme_design(), home_url( '/' ) ); // phpcs:ignore WordPress.Security.EscapeOutput
		}
	},
	2
);
add_filter(
	'pre_get_document_title',
	function ( $title ) {
		return '' === $title && is_front_page() && store_studio_theme_elementor_is_home() && ! Store_Studio_Core::has_seo_plugin() ? Store_Studio_Core::seo( store_studio_theme_design() )['title'] : $title;
	}
);

/** The whole store, wherever the home page has gone. */
function store_studio_theme_send() {
	$else = store_studio_theme_elementor_is_home();
	store_studio_theme_core()->send_store( store_studio_theme_design(), 0, home_url( '/' ), true, array( 'homeIsElsewhere' => $else ) );
}

add_action(
	'template_redirect',
	function () {
		if ( isset( $_GET['store'] ) && is_front_page() ) { // phpcs:ignore WordPress.Security.NonceVerification
			store_studio_theme_send();
		}
		if ( isset( $_GET['store_design'] ) && current_user_can( 'edit_theme_options' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			$core = store_studio_theme_core();
			$core->send( 'index', $core->config( array( 'mode' => 'theme', 'design' => $core->refresh( store_studio_theme_design() ) ) ) );
		}
	},
	1
);

add_action(
	'admin_menu',
	function () {
		add_theme_page( 'Store design', 'Store design', 'edit_theme_options', 'store-design', 'store_studio_theme_editor' );
		add_theme_page( 'Store setup', 'Store setup', 'edit_theme_options', 'store-setup', 'store_studio_theme_setup' );
	}
);

// WordPress clears its own "just switched" flag after this hook, so the redirect has to wait
// for the next step. Leaving from inside the hook would loop forever.
add_action(
	'after_switch_theme',
	function () {
		set_transient( 'store_studio_open_setup', 1, MINUTE_IN_SECONDS );
	}
);
add_action(
	'admin_init',
	function () {
		if ( ! get_transient( 'store_studio_open_setup' ) || wp_doing_ajax() || ! current_user_can( 'edit_theme_options' ) ) {
			return;
		}
		delete_transient( 'store_studio_open_setup' );
		wp_safe_redirect( admin_url( 'themes.php?page=store-setup' ) );
		exit;
	}
);

function store_studio_theme_editor() {
	echo '<style>#wpcontent{padding-left:0}#wpbody-content{padding-bottom:0}#wpfooter,.notice{display:none}</style><iframe title="Store design" src="' . esc_url( add_query_arg( 'store_design', '1', home_url( '/' ) ) ) . '" style="display:block;width:100%;height:calc(100vh - 32px);border:0"></iframe>';
}

/** Creates the design's products in WooCommerce and links them. */
function store_studio_theme_import() {
	check_admin_referer( 'store_import' );
	if ( ! current_user_can( 'edit_theme_options' ) || ! current_user_can( 'edit_products' ) ) {
		wp_die( esc_html__( 'You need to be a shop manager to do this.', 'store-studio' ) );
	}
	if ( function_exists( 'set_time_limit' ) ) {
		@set_time_limit( 300 ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
	}
	$core   = store_studio_theme_core();
	$design = store_studio_theme_design();
	$done   = 0;
	$failed = 0;
	foreach ( $design['products'] as $i => $p ) {
		if ( ! empty( $p['wooId'] ) && wc_get_product( $p['wooId'] ) ) {
			continue;
		}
		unset( $p['wooId'] );
		try {
			$made = $core->to_woo( $p );
		} catch ( Exception $e ) {
			$made = new WP_Error( 'product', $e->getMessage() );
		}
		if ( is_wp_error( $made ) ) {
			++$failed;
			continue;
		}
		$design['products'][ $i ]['wooId'] = $made->get_id();
		// Saved as we go, so a timeout never leads to duplicates on the next try.
		store_studio_theme_save( $design );
		++$done;
	}
	wp_safe_redirect( admin_url( 'themes.php?page=store-setup&added=' . $done . '&failed=' . $failed ) );
	exit;
}
add_action( 'admin_post_store_import', 'store_studio_theme_import' );

function store_studio_theme_setup() {
	$woo    = Store_Studio_Core::has_woo();
	$design = store_studio_theme_design();
	$total  = count( $design['products'] );
	$linked = 0;
	foreach ( $design['products'] as $p ) {
		$linked += $woo && ! empty( $p['wooId'] ) && wc_get_product( $p['wooId'] ) ? 1 : 0;
	}
	$zones = 0;
	$pays  = false;
	if ( $woo ) {
		foreach ( WC_Shipping_Zones::get_zones() as $z ) {
			$zones += count( $z['shipping_methods'] );
		}
		$zones += count( ( new WC_Shipping_Zone( 0 ) )->get_shipping_methods( true ) );
		foreach ( WC()->payment_gateways()->payment_gateways() as $g ) {
			$pays = $pays || 'yes' === $g->enabled;
		}
	}
	$step = function ( $done, $title, $text, $action = '' ) {
		echo '<li style="display:flex;gap:16px;padding:20px;background:#fff;border:1px solid #c3c4c7;margin:0 0 -1px"><span class="dashicons dashicons-' . ( $done ? 'yes-alt' : 'marker' ) . '" style="color:' . ( $done ? '#00853e' : '#8c8f94' ) . '"></span><div><h2 style="margin:0 0 6px">' . esc_html( $title ) . '</h2><p style="margin:0 0 10px;max-width:60em">' . esc_html( $text ) . '</p>' . $action . '</div></li>'; // phpcs:ignore WordPress.Security.EscapeOutput
	};
	$button = function ( $url, $label, $main = true ) {
		return '<a class="button' . ( $main ? ' button-primary' : '' ) . '" href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a> ';
	};
	echo '<div class="wrap"><h1>Store setup</h1>';
	// phpcs:disable WordPress.Security.NonceVerification
	if ( isset( $_GET['added'] ) ) {
		$failed = isset( $_GET['failed'] ) ? absint( $_GET['failed'] ) : 0;
		echo '<div class="notice notice-' . ( $failed ? 'warning' : 'success' ) . '"><p>' . esc_html( absint( $_GET['added'] ) . ' products added to WooCommerce.' . ( $failed ? ' ' . $failed . ' could not be added. Check their name and photo in Store design, then try again.' : '' ) ) . '</p></div>';
	}
	// phpcs:enable
	echo '<ol style="margin:20px 0 0;list-style:none">';
	$step( true, 'Theme installed', 'Your home page already shows your design.', $button( home_url( '/' ), 'View your site', false ) );
	$step( $woo, 'Install WooCommerce', 'WooCommerce handles your products, checkout and orders. Install it, activate it, then come back here.', $woo ? '' : $button( self_admin_url( 'plugin-install.php?s=woocommerce&tab=search&type=term' ), 'Find WooCommerce' ) );
	$import = $woo && $linked < $total ? '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="store_import">' . wp_nonce_field( 'store_import', '_wpnonce', true, false ) . '<button class="button button-primary">Add ' . ( $total - $linked ) . ' products to WooCommerce</button></form>' : '';
	$step( $woo && $total && $linked === $total, 'Load your products', $linked . ' of ' . $total . ' products from your design are in WooCommerce. Sample products are placeholders: replace their names, photos and prices with your own before you open.', $import . ( $linked ? $button( admin_url( 'edit.php?post_type=product' ), 'Edit products', false ) : '' ) );
	$step( $pays, 'Take payments', 'Turn on at least one way to pay, such as cards or bank transfer.', $woo ? $button( admin_url( 'admin.php?page=wc-settings&tab=checkout' ), 'Payment settings', ! $pays ) : '' );
	$step( $zones > 0, 'Set up delivery', 'Add the places you send to and what it costs.', $woo ? $button( admin_url( 'admin.php?page=wc-settings&tab=shipping' ), 'Shipping settings', ! $zones ) : '' );
	$step( (bool) get_option( store_studio_theme_option() ), 'Make it yours', 'Change words, photos, colours and sections in the same editor you designed it in.', $button( admin_url( 'themes.php?page=store-design' ), 'Open Store design' ) );
	$el = store_studio_theme_elementor_step();
	$step( $el[0], 'Edit with Elementor', $el[1], $el[2] );
	$step( (bool) get_option( Store_Studio_Forms::OPTION ), 'Check your emails', 'Booking requests and email sign-ups are kept under Bookings in the menu. Choose where notices go, write your replies and send yourself a test.', $button( admin_url( Store_Studio_Forms::MENU . '&page=ss-mail' ), 'Booking and email settings', false ) );
	$step( '1' === (string) get_option( 'blog_public' ) && Store_Studio_Core::seo( $design )['verify'], 'Get found on Google', '1' === (string) get_option( 'blog_public' ) ? 'Fill in the SEO tab in Store design, then follow the Google chapter in START-HERE.html.' : 'Your site is telling search engines to stay away. Untick "Discourage search engines" under Settings, Reading when you are ready to open.', '1' === (string) get_option( 'blog_public' ) ? '' : $button( admin_url( 'options-reading.php' ), 'Reading settings', false ) );
	echo '</ol></div>';
}
