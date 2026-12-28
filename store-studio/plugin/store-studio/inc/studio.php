<?php
/** The sandbox on the seller's own site: shortcode, saving, publishing. */

defined( 'ABSPATH' ) || exit;

class Store_Studio_Sandbox {
	private $core;

	public function __construct( Store_Studio_Core $core ) {
		$this->core = $core;
		add_action( 'init', array( $this, 'init' ) );
		add_shortcode( 'store_studio', array( $this, 'shortcode' ) );
		add_action( 'template_redirect', array( $this, 'pages' ), 1 );
		add_action( 'rest_api_init', array( $this, 'routes' ) );
		add_action( 'store_studio_cleanup', array( $this, 'cleanup' ) );
	}

	public function init() {
		register_post_type( 'ss_design', array( 'public' => false, 'supports' => array( 'title', 'author' ), 'label' => 'Store designs' ) );
		if ( ! wp_next_scheduled( 'store_studio_cleanup' ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'store_studio_cleanup' );
		}
	}

	public function shortcode( $atts ) {
		$atts = shortcode_atts( array( 'height' => '88vh' ), $atts, 'store_studio' );
		$h    = preg_match( '/^\d{2,4}(px|vh|dvh)$/', $atts['height'] ) ? $atts['height'] : '88vh';
		return '<iframe class="store-studio alignfull" title="' . esc_attr__( 'Store Studio', 'store-studio' ) . '" src="' . esc_url( add_query_arg( 'store_studio', 'app', home_url( '/' ) ) ) . '" style="display:block;width:100%;height:' . esc_attr( $h ) . ';min-height:620px;border:0" allow="clipboard-write"></iframe>';
	}

	public function pages() {
		// phpcs:ignore WordPress.Security.NonceVerification
		if ( isset( $_GET['store_studio'] ) && 'app' === $_GET['store_studio'] ) {
			$sell = Store_Studio_Shop::is_selling();
			$this->core->send(
				'index',
				$this->core->config(
					array(
						'mode'         => 'sandbox',
						'canPublish'   => $this->can_publish(),
						'sellingTheme' => $sell,
						'freeTheme'    => Store_Studio_Shop::is_free(),
						'priceLabel'   => $sell ? Store_Studio_Shop::price_label() : '',
						'buyUrl'       => home_url( '/' ),
						'library'      => array( 'url' => STORE_STUDIO_URL . 'library/', 'themes' => Store_Studio_Pack::library() ),
						'adminUrl'     => current_user_can( 'manage_options' ) ? admin_url( 'admin.php?page=store-studio' ) : '',
					)
				)
			);
		}
		if ( is_page() && ! post_password_required() ) {
			$page = get_queried_object_id();
			$id   = (int) get_post_meta( $page, '_store_studio_design', true );
			if ( $id ) {
				$design = self::load( $id );
				if ( $design ) {
					$this->core->send_store( $design, $id, get_permalink( $page ) );
				}
			}
		}
	}

	/** Site owners can widen this, for example to let vendors publish their own stores. */
	private function can_publish() {
		return (bool) apply_filters( 'store_studio_can_publish', current_user_can( 'publish_pages' ) );
	}

	/* ------------------------------------------------------------- storage */

	public static function load( $id ) {
		$raw = 'ss_design' === get_post_type( $id ) ? json_decode( (string) get_post_meta( $id, '_design', true ), true ) : null;
		return is_array( $raw ) ? $raw : null;
	}

	/** Saves a design and returns its post ID. */
	public static function store( $design, $id = 0, $meta = array() ) {
		$post = array( 'post_type' => 'ss_design', 'post_status' => 'private', 'post_title' => $design['name'] );
		if ( $id ) {
			$post['ID'] = $id;
			$id         = wp_update_post( wp_slash( $post ), true );
		} else {
			$id = wp_insert_post( wp_slash( $post ), true );
		}
		if ( is_wp_error( $id ) ) {
			return $id;
		}
		update_post_meta( $id, '_design', wp_slash( wp_json_encode( $design ) ) );
		foreach ( $meta as $k => $v ) {
			update_post_meta( $id, $k, $v );
		}
		return $id;
	}

	/** A design opens only with its own secret key. */
	public static function owns( $id, $key ) {
		$real = (string) get_post_meta( $id, '_key', true );
		return '' !== $real && 'ss_design' === get_post_type( $id ) && hash_equals( $real, (string) $key );
	}

	public function routes() {
		register_rest_route( 'store-studio/v1', '/designs', array( 'methods' => 'POST', 'callback' => array( $this, 'save' ), 'permission_callback' => '__return_true' ) );
		register_rest_route( 'store-studio/v1', '/library/(?P<slug>[a-z0-9-]+)', array( 'methods' => 'POST', 'callback' => array( $this, 'pick' ), 'permission_callback' => '__return_true' ) );
		register_rest_route(
			'store-studio/v1',
			'/designs/(?P<id>\d+)/publish',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'publish' ),
				'permission_callback' => function () {
					return $this->can_publish();
				},
			)
		);
	}

	public function save( $req ) {
		$design = Store_Studio_Core::clean_design( $req->get_param( 'design' ) );
		if ( is_wp_error( $design ) ) {
			return $design;
		}
		$id  = absint( $req->get_param( 'id' ) );
		$key = (string) $req->get_param( 'key' );
		if ( ! Store_Studio_Core::within_limit( 'save', 240 ) ) {
			return new WP_Error( 'slow_down', __( 'Too many saves from here. Try again in an hour.', 'store-studio' ), array( 'status' => 429 ) );
		}
		if ( ! $id || ! self::owns( $id, $key ) ) {
			$id  = 0;
			$key = wp_generate_password( 40, false );
			if ( ! is_user_logged_in() && ! Store_Studio_Core::within_limit( 'create', 30 ) ) {
				return new WP_Error( 'slow_down', __( 'Too many new designs from here. Try again in an hour.', 'store-studio' ), array( 'status' => 429 ) );
			}
		}
		$id = self::store( $design, $id, array( '_key' => $key ) );
		return is_wp_error( $id ) ? $id : rest_ensure_response( array( 'id' => $id, 'key' => $key ) );
	}

	/** Picks a ready-made theme, so it can be downloaded or bought the same way as a design. */
	public function pick( $req ) {
		$theme = Store_Studio_Pack::library_theme( (string) $req['slug'] );
		if ( ! $theme ) {
			return new WP_Error( 'missing', __( 'That theme is not available.', 'store-studio' ), array( 'status' => 404 ) );
		}
		if ( ! is_user_logged_in() && ! Store_Studio_Core::within_limit( 'create', 30 ) ) {
			return new WP_Error( 'slow_down', __( 'Too many new designs from here. Try again in an hour.', 'store-studio' ), array( 'status' => 429 ) );
		}
		$key = wp_generate_password( 40, false );
		$id  = self::store( array( 'name' => $theme['name'], 'library' => $theme['slug'] ), 0, array( '_key' => $key ) );
		return is_wp_error( $id ) ? $id : rest_ensure_response( array( 'id' => $id, 'key' => $key ) );
	}

	public function publish( $req ) {
		$id = absint( $req['id'] );
		if ( ! self::owns( $id, $req->get_param( 'key' ) ) ) {
			return new WP_Error( 'missing', __( 'That design could not be found. Save it again.', 'store-studio' ), array( 'status' => 404 ) );
		}
		$design = self::load( $id );
		if ( ! $design || ! empty( $design['library'] ) ) {
			return new WP_Error( 'not_a_design', __( 'Ready-made themes cannot be published as a page. Download the theme instead.', 'store-studio' ), array( 'status' => 400 ) );
		}
		// The page shows its own copy, so later edits stay private until published again.
		$live = (int) get_post_meta( $id, '_live', true );
		$live = self::store( $design, $live && get_post( $live ) ? $live : 0, array( '_kind' => 'live' ) );
		if ( is_wp_error( $live ) ) {
			return $live;
		}
		$page = (int) get_post_meta( $id, '_page', true );
		if ( ! $page || 'page' !== get_post_type( $page ) || 'publish' !== get_post_status( $page ) ) {
			$page = wp_insert_post( wp_slash( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $design['name'], 'post_content' => '' ) ), true );
			if ( is_wp_error( $page ) ) {
				return $page;
			}
		}
		update_post_meta( $page, '_store_studio_design', $live );
		update_post_meta( $id, '_page', $page );
		update_post_meta( $id, '_live', $live );
		return rest_ensure_response( array( 'url' => get_permalink( $page ) ) );
	}

	/** Forgets drafts and unpaid snapshots nobody touched for 30 days. */
	public function cleanup() {
		$old = get_posts(
			array(
				'post_type'   => 'ss_design',
				'post_status' => 'private',
				'numberposts' => 200,
				'fields'      => 'ids',
				'date_query'  => array( array( 'column' => 'post_modified_gmt', 'before' => '30 days ago' ) ),
			)
		);
		foreach ( $old as $id ) {
			if ( 'live' === get_post_meta( $id, '_kind', true ) || get_post_meta( $id, '_order', true ) || get_post_meta( $id, '_page', true ) ) {
				continue;
			}
			wp_delete_post( $id, true );
		}
	}
}
