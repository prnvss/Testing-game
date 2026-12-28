<?php
/** The My website screen: setup steps, starter site and shortcuts. Added by TJ Frames x PS Websites. */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/blocks.php';

const TJPS_PAGE = 'my-website';

function tjps_theme() {
	return json_decode( file_get_contents( __DIR__ . '/theme.json' ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions
}

function tjps_url( $args = array() ) {
	return add_query_arg( $args, admin_url( 'admin.php?page=' . TJPS_PAGE ) );
}

/** The starter site, described by starter.php. */
function tjps_starter() {
	return require __DIR__ . '/starter.php';
}

/* ---------------------------------------------------------------- menu */

add_action(
	'admin_menu',
	function () {
		add_menu_page( 'My website', 'My website', 'edit_theme_options', TJPS_PAGE, 'tjps_screen', 'dashicons-store', 2 );
	}
);
// This screen replaces the theme's own welcome page, which advertises paid upgrades.
add_action(
	'admin_menu',
	function () {
		foreach ( array( get_template() . '-welcome', get_stylesheet() . '-welcome', 'neve-welcome', 'woostify-welcome' ) as $slug ) {
			remove_menu_page( $slug );
		}
	},
	999
);
add_filter( 'woostify_options_admin_menu', '__return_true' );
add_filter( 'neve_about_us_metadata', '__return_empty_array', 99 );
add_filter( 'neve_welcome_metadata', '__return_empty_array', 99 );
add_filter(
	'get_user_metadata',
	function ( $value, $user, $key ) {
		return 'welcome_box' === $key ? array( true ) : $value;
	},
	10,
	3
);
add_filter(
	'woostify_theme_author',
	function () {
		return array( 'theme_name' => 'TJ Frames x PS Websites', 'theme_author_url' => home_url( '/' ) );
	}
);

// WordPress clears its own "just switched" flag after this hook, so the redirect waits for the next load.
add_action(
	'after_switch_theme',
	function () {
		set_transient( 'tjps_open', 1, MINUTE_IN_SECONDS );
	}
);
add_action(
	'admin_init',
	function () {
		if ( ! get_transient( 'tjps_open' ) || wp_doing_ajax() || ! current_user_can( 'edit_theme_options' ) ) {
			return;
		}
		delete_transient( 'tjps_open' );
		wp_safe_redirect( tjps_url() );
		exit;
	}
);

// Small fixes to the theme's own look, set in the importer.
add_action(
	'wp_head',
	function () {
		$css = tjps_theme()['css'];
		if ( $css ) {
			echo '<style id="tjps-css">' . wp_strip_all_tags( $css ) . '</style>'; // phpcs:ignore WordPress.Security.EscapeOutput
		}
	},
	99
);

/* -------------------------------------------------------- starter site */

/** Copies a photo that ships with the theme into the media library, once. */
function tjps_photo( $path ) {
	static $seen = array();
	$path = ltrim( $path, '/' );
	if ( isset( $seen[ $path ] ) ) {
		return $seen[ $path ];
	}
	$known = get_posts( array( 'post_type' => 'attachment', 'post_status' => 'inherit', 'meta_key' => '_tjps_photo', 'meta_value' => get_template() . '/' . $path, 'fields' => 'ids', 'numberposts' => 1 ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
	if ( $known ) {
		$seen[ $path ] = (int) $known[0];
		return $seen[ $path ];
	}
	$file = get_template_directory() . '/' . $path;
	if ( ! is_readable( $file ) ) {
		return 0;
	}
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';
	$tmp = wp_tempnam( basename( $file ) );
	copy( $file, $tmp );
	$id = media_handle_sideload( array( 'name' => basename( $file ), 'tmp_name' => $tmp ), 0, ucfirst( str_replace( '-', ' ', pathinfo( $file, PATHINFO_FILENAME ) ) ) );
	if ( is_wp_error( $id ) ) {
		wp_delete_file( $tmp );
		return 0;
	}
	update_post_meta( $id, '_tjps_photo', get_template() . '/' . $path );
	$seen[ $path ] = $id;
	return $id;
}

/** Points every photo in some page content at the media library, so the page survives a change of theme. */
function tjps_content( $html ) {
	$html = preg_replace_callback(
		'/photo:([a-z0-9-]+)/',
		function ( $m ) {
			return esc_url( (string) wp_get_attachment_url( tjps_photo( 'tjps/photos/' . $m[1] . '.webp' ) ) );
		},
		$html
	);
	return preg_replace_callback(
		'#' . preg_quote( get_template_directory_uri(), '#' ) . '/([a-zA-Z0-9/_-]+\.(?:jpe?g|png|webp))#',
		function ( $m ) {
			$url = wp_get_attachment_url( tjps_photo( $m[1] ) );
			return $url ? esc_url( $url ) : $m[0];
		},
		$html
	);
}

/** What the starter site has already added here: key => ID. */
function tjps_made() {
	return (array) get_option( 'tjps_made_' . get_template(), array() );
}

/** Adds a page or post once. A second run finds it again instead of making a copy. */
function tjps_post( $key, $post, $meta = array() ) {
	$made = tjps_made();
	if ( ! empty( $made[ $key ] ) && get_post( $made[ $key ] ) && 'trash' !== get_post_status( $made[ $key ] ) ) {
		return (int) $made[ $key ];
	}
	$post['post_content'] = tjps_content( isset( $post['post_content'] ) ? $post['post_content'] : '' );
	$id                   = wp_insert_post( wp_slash( array_merge( array( 'post_status' => 'publish', 'post_type' => 'page' ), $post ) ) );
	if ( ! $id ) {
		return 0;
	}
	foreach ( $meta as $k => $v ) {
		update_post_meta( $id, $k, $v );
	}
	$made[ $key ] = $id;
	update_option( 'tjps_made_' . get_template(), $made, false );
	return $id;
}

function tjps_add_products( $products ) {
	foreach ( $products as $i => $p ) {
		$key  = 'product-' . $i;
		$made = tjps_made();
		if ( ! empty( $made[ $key ] ) && wc_get_product( $made[ $key ] ) ) {
			continue;
		}
		$item = new WC_Product_Simple();
		$item->set_name( $p[0] );
		$item->set_regular_price( (string) $p[1] );
		$item->set_short_description( $p[3] );
		$item->set_description( $p[3] );
		$term = term_exists( $p[2], 'product_cat' );
		$term = $term ? $term : wp_insert_term( $p[2], 'product_cat' );
		if ( ! is_wp_error( $term ) ) {
			$item->set_category_ids( array( (int) $term['term_id'] ) );
		}
		$item->set_image_id( tjps_photo( 'tjps/photos/' . str_replace( 'photo:', '', $p[4] ) . '.webp' ) );
		$made[ $key ] = $item->save();
		update_option( 'tjps_made_' . get_template(), $made, false );
	}
}

add_action(
	'admin_post_tjps_starter',
	function () {
		check_admin_referer( 'tjps_starter' );
		if ( ! current_user_can( 'edit_theme_options' ) || ! current_user_can( 'publish_pages' ) || ! current_user_can( 'upload_files' ) ) {
			wp_die( 'You need to be an administrator to do this.' );
		}
		if ( function_exists( 'set_time_limit' ) ) {
			@set_time_limit( 300 ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
		}
		$site = tjps_starter();
		$woo  = class_exists( 'WooCommerce' );
		if ( $woo && current_user_can( 'edit_products' ) ) {
			tjps_add_products( $site['products'] );
		}
		$ids = array();
		foreach ( $site['pages'] as $key => $page ) {
			$ids[ $key ] = tjps_post( $key, array( 'post_title' => $page['title'], 'post_name' => $key, 'post_content' => isset( $page['content'] ) ? $page['content'] : '' ), isset( $page['meta'] ) ? $page['meta'] : array() );
		}
		// Buttons point at /about/ and so on. Follow the real address if this site already had such a page.
		$to = array();
		foreach ( $ids + array( 'shop' => $woo ? wc_get_page_id( 'shop' ) : 0 ) as $key => $id ) {
			if ( $id > 0 && get_permalink( $id ) !== home_url( "/$key/" ) ) {
				$to[ '"' . home_url( "/$key/" ) . '"' ] = '"' . get_permalink( $id ) . '"';
			}
		}
		foreach ( $to ? array_filter( $ids ) : array() as $id ) {
			$old = get_post_field( 'post_content', $id, 'raw' );
			$new = strtr( $old, $to );
			if ( $new !== $old ) {
				wp_update_post( wp_slash( array( 'ID' => $id, 'post_content' => $new ) ) );
			}
		}
		foreach ( $site['posts'] as $i => $post ) {
			$id = tjps_post( 'post-' . $i, array( 'post_type' => 'post', 'post_title' => $post[0], 'post_content' => tjps_p( $post[1] ) ) );
			if ( $id && ! has_post_thumbnail( $id ) ) {
				set_post_thumbnail( $id, tjps_photo( 'tjps/photos/' . str_replace( 'photo:', '', $post[2] ) . '.webp' ) );
			}
		}

		// Looks the theme's makers chose for this site. Anything already changed here is left alone.
		$have = (array) get_theme_mods();
		foreach ( $site['mods'] as $k => $v ) {
			if ( ! isset( $have[ $k ] ) ) {
				set_theme_mod( $k, $v );
			}
		}

		// Each theme has its own menu, so trying a second one does not reuse the first one's pages.
		$title = 'Starter menu, ' . tjps_theme()['name'];
		$menu  = wp_get_nav_menu_object( $title );
		if ( ! $menu ) {
			$menu_id = wp_create_nav_menu( $title );
			if ( ! is_wp_error( $menu_id ) ) {
				$links = $site['menu'];
				if ( $woo && wc_get_page_id( 'shop' ) > 0 ) {
					array_splice( $links, 1, 0, array( 'shop' ) );
				}
				foreach ( $links as $key ) {
					$page = 'shop' === $key ? wc_get_page_id( 'shop' ) : $ids[ $key ];
					wp_update_nav_menu_item( $menu_id, 0, array( 'menu-item-object-id' => $page, 'menu-item-object' => 'page', 'menu-item-type' => 'post_type', 'menu-item-status' => 'publish' ) );
				}
			}
		} else {
			$menu_id = $menu->term_id;
			// Loaded before WooCommerce was on, so the shop is still missing from the menu.
			if ( $woo && 'pages' === get_option( 'tjps_starter_' . get_template() ) && wc_get_page_id( 'shop' ) > 0 ) {
				wp_update_nav_menu_item( $menu_id, 0, array( 'menu-item-object-id' => wc_get_page_id( 'shop' ), 'menu-item-object' => 'page', 'menu-item-type' => 'post_type', 'menu-item-status' => 'publish' ) );
			}
		}
		if ( ! is_wp_error( $menu_id ) ) {
			$places = (array) get_theme_mod( 'nav_menu_locations', array() );
			foreach ( $site['places'] as $place ) {
				// WordPress carries menus over from the last theme. Keep the owner's own, replace another starter's.
				$now = empty( $places[ $place ] ) ? null : wp_get_nav_menu_object( $places[ $place ] );
				if ( ! $now || 0 === strpos( $now->name, 'Starter menu, ' ) ) {
					$places[ $place ] = $menu_id;
				}
			}
			set_theme_mod( 'nav_menu_locations', $places );
		}

		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $ids['home'] );
		if ( ! empty( $ids['blog'] ) ) {
			update_option( 'page_for_posts', $ids['blog'] );
		}
		update_option( 'tjps_starter_' . get_template(), $woo ? 'shop' : 'pages', false );
		wp_safe_redirect( tjps_url( array( 'loaded' => 1 ) ) );
		exit;
	}
);

/* -------------------------------------------------------------- screen */

add_action(
	'admin_enqueue_scripts',
	function ( $hook ) {
		if ( 'toplevel_page_' . TJPS_PAGE === $hook ) {
			wp_enqueue_style( 'tjps', get_template_directory_uri() . '/tjps/setup.css', array(), wp_get_theme( get_template() )->get( 'Version' ) );
		}
	}
);

function tjps_button( $url, $label, $main = false ) {
	return '<a class="tjps-button' . ( $main ? ' is-main' : '' ) . '" href="' . esc_url( $url ) . '">' . esc_html( $label ) . '</a>';
}

/** Setup steps: title, done, what it is for, and its button. */
function tjps_steps() {
	$woo    = class_exists( 'WooCommerce' );
	$loaded = get_option( 'tjps_starter_' . get_template() );
	$pays   = false;
	$zones  = 0;
	if ( $woo ) {
		foreach ( WC()->payment_gateways()->payment_gateways() as $g ) {
			$pays = $pays || 'yes' === $g->enabled;
		}
		foreach ( WC_Shipping_Zones::get_zones() as $z ) {
			$zones += count( $z['shipping_methods'] );
		}
		$zones += count( ( new WC_Shipping_Zone( 0 ) )->get_shipping_methods( true ) );
	}
	$site  = tjps_starter();
	$ready = $woo || empty( $site['needs_woo'] );
	$front = (int) get_option( 'page_on_front' );
	$load  = '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="tjps_starter">' . wp_nonce_field( 'tjps_starter', '_wpnonce', true, false ) . '<button class="tjps-button is-main">' . ( $loaded ? 'Add the sample products' : 'Load the starter site' ) . '</button></form>';
	$full  = $loaded && ( 'shop' === $loaded || ! $woo );
	$count = count( $site['products'] );
	return array(
		array( 'Install WooCommerce', $woo, 'It runs your products, bag, checkout and orders. It is free.', $woo ? '' : tjps_button( self_admin_url( 'plugin-install.php?s=woocommerce&tab=search&type=term' ), 'Find WooCommerce', true ) ),
		array(
			'Load the starter site',
			$full,
			$full ? 'Your pages, photos and menu are in place. Sample words, people and prices are placeholders, so replace them before you open.' : ( $ready ? 'Adds sample pages, photos, a menu' . ( $woo ? ' and ' . $count . ' products' : '' ) . ', and makes the new Home page your front page.' . ( $front && ! $loaded ? ' Your current front page is kept under Pages.' : '' ) : 'Do step 1 first, because this site is built around a shop.' ),
			$full ? tjps_button( admin_url( 'edit.php?post_type=page' ), 'Edit your pages' ) : ( $ready ? $load : '' ),
		),
		array( 'Add your logo and colours', (bool) get_theme_mod( 'custom_logo' ), 'The Customizer shows each change before you save it.', tjps_button( admin_url( 'customize.php?autofocus[section]=title_tagline' ), 'Add your logo' ) . tjps_button( admin_url( 'customize.php' ), 'Open the Customizer' ) ),
		array( 'Take payments', $pays, 'Turn on at least one way to pay, such as cards or bank transfer.', $woo ? tjps_button( admin_url( 'admin.php?page=wc-settings&tab=checkout' ), 'Payment settings' ) : '' ),
		array( 'Set up delivery', $zones > 0, 'Say where you send to and what it costs.', $woo ? tjps_button( admin_url( 'admin.php?page=wc-settings&tab=shipping' ), 'Delivery settings' ) : '' ),
		array( 'Let Google in', '1' === (string) get_option( 'blog_public' ), 'New sites sometimes tell search engines to stay away.', '1' === (string) get_option( 'blog_public' ) ? '' : tjps_button( admin_url( 'options-reading.php' ), 'Reading settings' ) ),
	);
}

function tjps_screen() {
	$theme = tjps_theme();
	$steps = tjps_steps();
	$done  = count( array_filter( array_column( $steps, 1 ) ) );
	$woo   = class_exists( 'WooCommerce' );
	$links = array(
		array( 'edit.php?post_type=page', 'admin-page', 'Pages', 'Change words and photos' ),
		array( 'nav-menus.php', 'menu', 'Menus', 'Choose what is in your menu' ),
		array( 'edit.php', 'edit', 'Blog', 'Write a post' ),
		array( 'upload.php', 'format-image', 'Photos', 'Everything you have uploaded' ),
	);
	if ( $woo ) {
		array_unshift( $links, array( 'edit.php?post_type=product', 'products', 'Products', 'Prices, photos and stock' ), array( 'admin.php?page=wc-orders', 'cart', 'Orders', 'What people have bought' ) );
	}
	$starter = tjps_starter();
	$links   = array_merge( $links, isset( $starter['links'] ) ? $starter['links'] : array() );
	echo '<div class="wrap tjps"><h1 class="screen-reader-text">My website</h1><hr class="wp-header-end">';
	if ( isset( $_GET['loaded'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		echo '<p class="tjps-note" role="status">Your starter site is ready. ' . tjps_button( home_url( '/' ), 'See it' ) . '</p>'; // phpcs:ignore WordPress.Security.EscapeOutput
	}
	echo '<header class="tjps-top"><div><p>' . esc_html( $theme['publisher'] ) . '</p><h2>' . esc_html( get_bloginfo( 'name' ) ) . '</h2></div><nav>' . tjps_button( home_url( '/' ), 'View your site' ) . tjps_button( admin_url( 'customize.php' ), 'Customise', true ) . '</nav></header>'; // phpcs:ignore WordPress.Security.EscapeOutput
	echo '<div class="tjps-body"><section><h3>Setup <span>' . esc_html( $done . ' of ' . count( $steps ) . ' done' ) . '</span></h3><progress max="' . count( $steps ) . '" value="' . (int) $done . '">' . (int) $done . '</progress><ol>';
	foreach ( $steps as $s ) {
		echo '<li class="' . ( $s[1] ? 'is-done' : '' ) . '"><h4>' . esc_html( $s[0] ) . ( $s[1] ? '<span class="screen-reader-text"> (done)</span>' : '' ) . '</h4><p>' . esc_html( $s[2] ) . '</p>' . ( $s[3] ? '<div class="tjps-row">' . $s[3] . '</div>' : '' ) . '</li>'; // phpcs:ignore WordPress.Security.EscapeOutput
	}
	echo '</ol></section><aside><h3>Your site</h3><ul>';
	foreach ( $links as $l ) {
		echo '<li><a href="' . esc_url( admin_url( $l[0] ) ) . '"><span class="dashicons dashicons-' . esc_attr( $l[1] ) . '" aria-hidden="true"></span><b>' . esc_html( $l[2] ) . '</b><small>' . esc_html( $l[3] ) . '</small></a></li>';
	}
	echo '</ul><h3>About this theme</h3><p>' . esc_html( $theme['name'] . ' ' . $theme['version'] . ' was made by ' . $theme['by'] . '. This edition is published by ' . $theme['publisher'] . ' under the GNU General Public License.' ) . '</p><p><a href="' . esc_url( get_template_directory_uri() . '/tjps/CHANGES.txt' ) . '">What we changed</a></p></aside></div></div>';
}
