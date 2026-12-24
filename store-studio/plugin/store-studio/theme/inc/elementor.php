<?php
/** Every block of the design as an Elementor widget, and a home page made of them. */

defined( 'ABSPATH' ) || exit;

function store_studio_theme_schema() {
	static $schema;
	if ( null === $schema ) {
		$file   = get_template_directory() . '/app/schema.json';
		$schema = is_readable( $file ) ? json_decode( file_get_contents( $file ), true ) : null;
		$schema = is_array( $schema ) ? $schema : array( 'fonts' => array(), 'entrances' => array(), 'sections' => array() );
	}
	return $schema;
}

/** The Elementor home page made from the design, or 0. */
function store_studio_theme_elementor_page() {
	$id = (int) get_option( 'store_studio_elementor_page' );
	return $id && 'page' === get_post_type( $id ) && 'trash' !== get_post_status( $id ) ? $id : 0;
}
function store_studio_theme_elementor_is_home() {
	$id = store_studio_theme_elementor_page();
	return $id && did_action( 'elementor/loaded' ) && 'page' === get_option( 'show_on_front' ) && (int) get_option( 'page_on_front' ) === $id && 'publish' === get_post_status( $id );
}

/* ------------------------------------------------------- blocks on pages */

add_action(
	'wp_enqueue_scripts',
	function () {
		$core   = store_studio_theme_core();
		$design = $core->refresh( store_studio_theme_design() );
		$config = $core->config( array( 'design' => array_merge( $design, array( 'sections' => array() ) ), 'designId' => 0, 'shopUrl' => add_query_arg( 'store', '1', home_url( '/' ) ) ) );
		wp_register_script( 'store-blocks', $core->assets( 'blocks' )['script'], array(), null, true ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters
		wp_add_inline_script( 'store-blocks', 'window.StoreStudio=' . wp_json_encode( $config, JSON_HEX_TAG | JSON_HEX_AMP ) . ';', 'before' );
	},
	5
);
add_filter(
	'script_loader_tag',
	function ( $tag, $handle ) {
		return 'store-blocks' === $handle ? preg_replace( '/<script (?=[^>]*\bsrc=)/', '<script type="module" crossorigin ', str_replace( array( ' type="text/javascript"', " type='text/javascript'" ), '', $tag ) ) : $tag;
	},
	10,
	2
);

/* --------------------------------------------------------------- widgets */

add_action(
	'elementor/elements/categories_registered',
	function ( $manager ) {
		$manager->add_category( 'store-studio', array( 'title' => __( 'Your store design', 'store-studio' ), 'icon' => 'eicon-cart' ) );
	}
);
add_action(
	'elementor/widgets/register',
	function ( $manager ) {
		require_once __DIR__ . '/elementor-widgets.php';
		foreach ( store_studio_theme_schema()['sections'] as $def ) {
			$class = 'Store_Studio_El_' . ucfirst( $def['type'] );
			if ( class_exists( $class ) ) {
				$manager->register( new $class() );
			}
		}
	}
);

/* ----------------------------------------------- a home page of widgets */

/** One field of a design as the value its Elementor control keeps. */
function store_studio_theme_el_value( $field, $value, $core ) {
	switch ( $field['kind'] ) {
		case 'image':
			return array( 'id' => '', 'url' => $core->image_url( $value ) );
		case 'toggle':
			return $value ? 'yes' : '';
		case 'list':
			$rows = array();
			foreach ( is_array( $value ) ? $value : array() as $item ) {
				$row = array( '_id' => substr( md5( wp_json_encode( $item ) . count( $rows ) ), 0, 7 ) );
				foreach ( $field['item'] as $f ) {
					$v = isset( $item[ $f['key'] ] ) ? $item[ $f['key'] ] : '';
					$row[ 'f_' . $f['key'] ] = store_studio_theme_el_value( $f, $v, $core );
				}
				$rows[] = $row;
			}
			return $rows;
		default:
			return is_scalar( $value ) ? (string) $value : '';
	}
}

/** The design as an Elementor document: one full-width container per block. */
function store_studio_theme_el_document( $design ) {
	$core = store_studio_theme_core();
	$defs = array_column( store_studio_theme_schema()['sections'], null, 'type' );
	$out  = array();
	foreach ( $design['sections'] as $s ) {
		if ( ! empty( $s['hidden'] ) || empty( $defs[ $s['type'] ] ) ) {
			continue;
		}
		$def = $defs[ $s['type'] ];
		$set = array( 'variant' => $s['variant'], 'arrive' => isset( $s['anim'] ) ? $s['anim'] : '', 'block_bg' => isset( $s['bg'] ) ? $s['bg'] : '', 'block_fg' => isset( $s['fg'] ) ? $s['fg'] : '' );
		foreach ( $def['fields'] as $f ) {
			$props = isset( $s['props'] ) ? $s['props'] : array();
			$v     = array_key_exists( $f['key'], $props ) ? $props[ $f['key'] ] : ( isset( $def['defaults'][ $f['key'] ] ) ? $def['defaults'][ $f['key'] ] : '' );
			$set[ 'f_' . $f['key'] ] = store_studio_theme_el_value( $f, $v, $core );
		}
		$none  = array( 'unit' => 'px', 'top' => '0', 'right' => '0', 'bottom' => '0', 'left' => '0', 'isLinked' => true );
		$out[] = array(
			'id'       => substr( md5( $s['id'] . 'c' ), 0, 7 ),
			'elType'   => 'container',
			'isInner'  => false,
			'settings' => array( 'content_width' => 'full', 'padding' => $none, 'padding_mobile' => $none, 'padding_tablet' => $none, 'flex_gap' => array( 'unit' => 'px', 'size' => 0, 'column' => '0', 'row' => '0', 'isLinked' => true ), '_title' => $def['label'] ),
			'elements' => array( array( 'id' => substr( md5( $s['id'] . 'w' ), 0, 7 ), 'elType' => 'widget', 'widgetType' => 'store-' . $s['type'], 'settings' => $set, 'elements' => array() ) ),
		);
	}
	return $out;
}

add_action(
	'admin_post_store_elementor',
	function () {
		check_admin_referer( 'store_elementor' );
		if ( ! current_user_can( 'edit_theme_options' ) || ! current_user_can( 'publish_pages' ) ) {
			wp_die( esc_html__( 'You cannot change the home page.', 'store-studio' ) );
		}
		$do = isset( $_POST['do'] ) ? sanitize_key( $_POST['do'] ) : '';
		$id = store_studio_theme_elementor_page();
		if ( 'off' === $do ) {
			update_option( 'show_on_front', 'posts' );
			wp_safe_redirect( admin_url( 'themes.php?page=store-setup' ) );
			exit;
		}
		if ( ! defined( 'ELEMENTOR_VERSION' ) ) {
			wp_die( esc_html__( 'Install and activate Elementor first.', 'store-studio' ) );
		}
		if ( ! $id || 'fresh' === $do ) {
			// A fresh copy is a new page, so nobody's Elementor work is overwritten.
			$id = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => __( 'Home', 'store-studio' ) ), true );
			if ( is_wp_error( $id ) ) {
				wp_die( esc_html( $id->get_error_message() ) );
			}
			update_post_meta( $id, '_wp_page_template', 'elementor_canvas' );
			update_post_meta( $id, '_elementor_edit_mode', 'builder' );
			update_post_meta( $id, '_elementor_template_type', 'wp-page' );
			update_post_meta( $id, '_elementor_version', ELEMENTOR_VERSION );
			update_post_meta( $id, '_elementor_data', wp_slash( wp_json_encode( store_studio_theme_el_document( store_studio_theme_design() ) ) ) );
			update_option( 'store_studio_elementor_page', $id );
		}
		if ( 'publish' !== get_post_status( $id ) ) {
			wp_update_post( array( 'ID' => $id, 'post_status' => 'publish' ) );
		}
		update_option( 'show_on_front', 'page' );
		update_option( 'page_on_front', $id );
		wp_safe_redirect( admin_url( 'post.php?post=' . $id . '&action=elementor' ) );
		exit;
	}
);

/** The setup screen's Elementor step. */
function store_studio_theme_elementor_step() {
	$form = function ( $do, $label, $main = false ) {
		return '<form method="post" style="display:inline-block;margin-right:6px" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="store_elementor"><input type="hidden" name="do" value="' . esc_attr( $do ) . '">' . wp_nonce_field( 'store_elementor', '_wpnonce', true, false ) . '<button class="button' . ( $main ? ' button-primary' : '' ) . '">' . esc_html( $label ) . '</button></form>';
	};
	if ( ! did_action( 'elementor/loaded' ) ) {
		return array( false, 'Optional. Elementor is a free page builder. Install it and every block of your design becomes an Elementor widget, on a copy of this home page. Without it, keep using Store design.', '<a class="button" href="' . esc_url( self_admin_url( 'plugin-install.php?s=elementor&tab=search&type=term' ) ) . '">Find Elementor</a>' );
	}
	if ( store_studio_theme_elementor_is_home() ) {
		$id = store_studio_theme_elementor_page();
		return array( true, 'Elementor draws your home page. Change its blocks there. Colours, fonts and products still come from Store design.', '<a class="button button-primary" href="' . esc_url( admin_url( 'post.php?post=' . $id . '&action=elementor' ) ) . '">Edit home page with Elementor</a> ' . $form( 'off', 'Go back to the Store design home page' ) );
	}
	$has = store_studio_theme_elementor_page();
	return array( false, 'We copy your design into a new Elementor page and make it your home page. You can go back with one click.', $form( 'on', $has ? 'Use my Elementor home page again' : 'Edit home page with Elementor', true ) . ( $has ? $form( 'fresh', 'Start a new copy from Store design' ) : '' ) );
}
