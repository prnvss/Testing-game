<?php
/**
 * Shared by the Store Studio plugin and by every theme it generates:
 * serves the built app, and connects designs to WooCommerce.
 */

defined( 'ABSPATH' ) || exit;

// First, because PHP declares the class below before it reads any line, so the check always stops here.
require_once __DIR__ . '/forms.php';

if ( class_exists( 'Store_Studio_Core' ) ) {
	return;
}

class Store_Studio_Core {
	const MAX_BYTES = 6291456;

	/** @var string */
	public $dir;
	/** @var string */
	public $url;

	public function __construct( $dir, $url ) {
		$this->dir = $dir;
		$this->url = $url;
		add_action( 'rest_api_init', array( $this, 'routes' ) );
		add_action( 'woocommerce_thankyou', array( $this, 'empty_bag' ) );
		Store_Studio_Forms::start();
	}

	public static function has_woo() {
		return function_exists( 'wc_get_product' );
	}

	/* ---------------------------------------------------------------- app */

	/** Values every screen needs. Callers add their own on top. */
	public function config( $extra = array() ) {
		$woo = self::has_woo();
		return array_merge(
			array(
				'mode'            => 'site',
				'rest'            => esc_url_raw( rest_url( 'store-studio/v1/' ) ),
				'nonce'           => wp_create_nonce( 'wp_rest' ),
				'storeApi'        => esc_url_raw( rest_url( 'wc/store/v1/' ) ),
				'storeNonce'      => wp_create_nonce( 'wc_store_api' ),
				'woo'             => $woo,
				'canEditProducts' => $woo && current_user_can( 'edit_products' ),
				'canPublish'      => false,
				'canUpload'       => current_user_can( 'upload_files' ),
				'loggedIn'        => is_user_logged_in(),
				'priceLabel'      => '',
				'sellingTheme'    => false,
				'freeTheme'       => false,
				'buyUrl'          => '',
				'checkoutUrl'     => $woo ? wc_get_checkout_url() : '',
				'adminUrl'        => '',
				'app'             => $this->url,
				'homeUrl'         => home_url( '/' ),
				'shopUrl'         => '',
				'currency'        => $woo ? get_woocommerce_currency() : 'AUD',
			),
			$extra
		);
	}

	/**
	 * Sends a built page (index = editor, store = storefront) and stops.
	 *
	 * @param string $page   'index' or 'store'.
	 * @param array  $config Handed to the app as window.StoreStudio.
	 * @param string $head   Extra, already escaped, head markup.
	 */
	public function send( $page, $config, $head = '' ) {
		$file = $this->dir . $page . '.html';
		if ( ! is_readable( $file ) ) {
			wp_die( esc_html__( 'Store Studio is missing its app files. Please reinstall it.', 'store-studio' ) );
		}
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		nocache_headers();
		header( 'Content-Type: text/html; charset=utf-8' );
		header( 'X-Frame-Options: SAMEORIGIN' );
		$html   = file_get_contents( $file );
		$json   = wp_json_encode( $config, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT );
		$insert = '<base href="' . esc_url( $this->url ) . '">' . $head . '<script>window.StoreStudio=' . $json . '</script>';
		// Concatenated, not a regex replacement, so "$1" in a design stays text.
		$at = strpos( $html, '<head>' ) + 6;
		echo substr( $html, 0, $at ) . $insert . substr( $html, $at ); // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	/** The script and style tags of a built page, with full addresses. */
	public function assets( $page ) {
		$html = is_readable( $this->dir . $page . '.html' ) ? file_get_contents( $this->dir . $page . '.html' ) : '';
		preg_match_all( '#<script[^>]*type="module"[^>]*src="\./([^"]+)"|<link[^>]*rel="(modulepreload|stylesheet)"[^>]*href="\./([^"]+)"#', $html, $m, PREG_SET_ORDER );
		$out = array( 'script' => '', 'styles' => array(), 'preload' => array() );
		foreach ( $m as $x ) {
			if ( empty( $x[2] ) ) {
				$out['script'] = $this->url . $x[1];
			} else {
				$out[ 'stylesheet' === $x[2] ? 'styles' : 'preload' ][] = $this->url . $x[3];
			}
		}
		return $out;
	}

	/** Names, headings and links for search engines and for visitors without scripts. */
	private static function plain_page( $design ) {
		$h    = '<h1>' . esc_html( $design['name'] ) . '</h1>';
		$text = function ( $p ) {
			$out = '';
			foreach ( array( 'title' => 'h2', 'text' => 'p', 'note' => 'p' ) as $k => $tag ) {
				if ( ! empty( $p[ $k ] ) && is_string( $p[ $k ] ) ) {
					$out .= "<$tag>" . esc_html( $p[ $k ] ) . "</$tag>";
				}
			}
			return $out;
		};
		foreach ( $design['sections'] as $s ) {
			if ( ! empty( $s['hidden'] ) || empty( $s['props'] ) || 'header' === $s['type'] ) {
				continue;
			}
			$h .= $text( $s['props'] );
			foreach ( array( 'items', 'steps' ) as $k ) {
				foreach ( isset( $s['props'][ $k ] ) && is_array( $s['props'][ $k ] ) ? $s['props'][ $k ] : array() as $item ) {
					$h .= is_array( $item ) ? str_replace( array( '<h2>', '</h2>' ), array( '<h3>', '</h3>' ), $text( $item ) ) : '';
				}
			}
		}
		$h .= '<ul>';
		foreach ( $design['products'] as $p ) {
			$label = esc_html( $p['name'] ) . ( empty( $p['tagline'] ) ? '' : ': ' . esc_html( $p['tagline'] ) );
			$h    .= '<li>' . ( empty( $p['url'] ) ? $label : '<a href="' . esc_url( $p['url'] ) . '">' . $label . '</a>' ) . '</li>';
		}
		return $h . '</ul>';
	}

	public static function has_seo_plugin() {
		return defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'AIOSEO_VERSION' ) || defined( 'SEOPRESS_VERSION' ) || defined( 'THE_SEO_FRAMEWORK_VERSION' );
	}

	public static function seo( $design ) {
		$seo   = isset( $design['seo'] ) && is_array( $design['seo'] ) ? $design['seo'] : array();
		$names = array_slice( array_filter( wp_list_pluck( $design['products'], 'name' ) ), 0, 6 );
		$text  = function ( $k ) use ( $seo ) {
			return isset( $seo[ $k ] ) && is_string( $seo[ $k ] ) ? trim( sanitize_text_field( $seo[ $k ] ) ) : '';
		};
		$desc  = $text( 'description' );
		return array(
			'title'       => '' !== $text( 'title' ) ? $text( 'title' ) : $design['name'],
			'description' => '' !== $desc ? $desc : $design['name'] . ( $names ? ': ' . implode( ', ', $names ) : '' ),
			'image'       => $text( 'image' ),
			'verify'      => preg_match( '/^[A-Za-z0-9_\-=]{10,100}$/', $text( 'verify' ) ) ? $text( 'verify' ) : '',
			'analytics'   => preg_match( '/^G-[A-Z0-9]{4,20}$/', $text( 'analytics' ) ) ? $text( 'analytics' ) : '',
		);
	}

	/** A picture reference as a full address, or ''. */
	public function image_url( $ref ) {
		if ( preg_match( '/^media:([a-z0-9-]+)$/', (string) $ref, $m ) ) {
			return is_readable( $this->dir . 'media/' . $m[1] . '.webp' ) ? $this->url . 'media/' . $m[1] . '.webp' : '';
		}
		return 0 === strpos( (string) $ref, 'http' ) ? $ref : '';
	}

	/** Search and sharing tags for a store's front page. */
	public function seo_tags( $design, $canonical ) {
		$seo   = self::seo( $design );
		$image = $this->image_url( $seo['image'] );
		foreach ( $image ? array() : $design['sections'] as $s ) {
			$image = $image ? $image : $this->image_url( isset( $s['props']['image'] ) ? $s['props']['image'] : '' );
		}
		$tags = array(
			'name="description"'         => $seo['description'],
			'property="og:type"'         => 'website',
			'property="og:site_name"'    => $design['name'],
			'property="og:title"'        => $seo['title'],
			'property="og:description"'  => $seo['description'],
			'property="og:url"'          => $canonical,
			'property="og:image"'        => $image,
			'name="twitter:card"'        => $image ? 'summary_large_image' : 'summary',
		);
		$out  = '<link rel="canonical" href="' . esc_url( $canonical ) . '">';
		foreach ( $tags as $k => $v ) {
			$out .= '' !== $v ? '<meta ' . $k . ' content="' . esc_attr( $v ) . '">' : '';
		}
		$data = array(
			'@context' => 'https://schema.org',
			'@graph'   => array(
				array( '@type' => 'WebSite', '@id' => $canonical . '#website', 'url' => $canonical, 'name' => $design['name'], 'publisher' => array( '@id' => $canonical . '#org' ) ),
				array_filter( array( '@type' => 'Organization', '@id' => $canonical . '#org', 'name' => $design['name'], 'url' => $canonical, 'logo' => get_site_icon_url() ) ),
			),
		);
		return $out . '<script type="application/ld+json">' . wp_json_encode( $data, JSON_HEX_TAG | JSON_UNESCAPED_SLASHES ) . '</script>';
	}

	/**
	 * Sends a live storefront.
	 *
	 * @param bool $hooks Let the site's other plugins add to the page. On for the site's own home page.
	 */
	public function send_store( $design, $id, $canonical, $hooks = false, $extra = array() ) {
		$design = $this->refresh( $design );
		$seo    = self::seo( $design );
		$own    = ! $hooks || ! self::has_seo_plugin();
		$assets = $this->assets( 'store' );
		$config = $this->config( array_merge( array( 'design' => $design, 'designId' => $id ), $extra ) );
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		nocache_headers();
		header( 'Content-Type: text/html; charset=utf-8' );
		if ( $hooks ) {
			show_admin_bar( false );
			if ( $own ) {
				add_filter(
					'pre_get_document_title',
					function () use ( $seo ) {
						return $seo['title'];
					}
				);
			}
		}
		// phpcs:disable WordPress.Security.EscapeOutput
		echo '<!doctype html><html ' . get_language_attributes() . '><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
		echo '<script>document.documentElement.className+=" js";window.StoreStudio=' . wp_json_encode( $config, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . '</script>';
		foreach ( $assets['preload'] as $url ) {
			echo '<link rel="modulepreload" crossorigin href="' . esc_url( $url ) . '">';
		}
		foreach ( $assets['styles'] as $url ) {
			echo '<link rel="stylesheet" href="' . esc_url( $url ) . '">';
		}
		echo $own ? $this->seo_tags( $design, $canonical ) : '';
		if ( $hooks ) {
			wp_head();
		} else {
			echo '<title>' . esc_html( $seo['title'] ) . '</title>';
		}
		echo '<style>html,body{margin:0;height:100%}#store{height:100vh;height:100dvh}.js #store>*{display:none}</style>';
		echo '<script type="module" crossorigin src="' . esc_url( $assets['script'] ) . '"></script></head><body><div id="store">' . self::plain_page( $design ) . '</div>';
		if ( $hooks ) {
			wp_footer();
		}
		echo '</body></html>';
		// phpcs:enable
		exit;
	}

	/* ------------------------------------------------------------- designs */

	/**
	 * Checks the shape of a design and drops anything that is not plain data.
	 * Text is escaped where it is printed, by the storefront.
	 *
	 * @return array|WP_Error
	 */
	public static function clean_design( $raw ) {
		if ( ! is_array( $raw ) || empty( $raw['look'] ) || ! is_array( $raw['look'] ) || ! isset( $raw['sections'], $raw['products'] ) || ! is_array( $raw['sections'] ) || ! is_array( $raw['products'] ) ) {
			return new WP_Error( 'bad_design', __( 'That design could not be read.', 'store-studio' ), array( 'status' => 400 ) );
		}
		if ( count( $raw['sections'] ) > 80 || count( $raw['products'] ) > 500 ) {
			return new WP_Error( 'too_many', __( 'That design has too many sections or products.', 'store-studio' ), array( 'status' => 400 ) );
		}
		$keep   = array( 'v', 'name', 'template', 'currency', 'look', 'sections', 'products', 'motion', 'seo' );
		$design = self::plain( array_intersect_key( $raw, array_flip( $keep ) ), 0 );
		$design['name']     = mb_substr( sanitize_text_field( isset( $design['name'] ) ? $design['name'] : '' ), 0, 80 );
		$design['sections'] = array_values( $design['sections'] );
		$design['products'] = array_values( $design['products'] );
		if ( strlen( (string) wp_json_encode( $design ) ) > self::MAX_BYTES ) {
			return new WP_Error( 'too_big', __( 'This design is too large to save. Use smaller or fewer uploaded photos.', 'store-studio' ), array( 'status' => 413 ) );
		}
		return $design;
	}

	private static function plain( $v, $depth ) {
		if ( is_array( $v ) ) {
			if ( $depth > 6 ) {
				return array();
			}
			$out = array();
			foreach ( $v as $k => $x ) {
				if ( is_int( $k ) || preg_match( '/^[A-Za-z0-9_-]{1,40}$/', $k ) ) {
					$out[ $k ] = self::plain( $x, $depth + 1 );
				}
			}
			return $out;
		}
		if ( is_string( $v ) ) {
			return str_replace( "\0", '', wp_check_invalid_utf8( $v ) );
		}
		return is_bool( $v ) || is_int( $v ) || is_float( $v ) ? $v : null;
	}

	/** Linked products always show the price, stock and options WooCommerce would charge. */
	public function refresh( $design ) {
		if ( ! self::has_woo() ) {
			return $design;
		}
		$linked = false;
		foreach ( $design['products'] as $i => $p ) {
			if ( empty( $p['wooId'] ) ) {
				continue;
			}
			$linked = true;
			$live   = wc_get_product( (int) $p['wooId'] );
			if ( ! $live || 'publish' !== $live->get_status() ) {
				$design['products'][ $i ]['soldOut'] = true;
				continue;
			}
			foreach ( array( 'price', 'compareAt', 'soldOut', 'options', 'variations', 'url' ) as $key ) {
				$design['products'][ $i ][ $key ] = $this->from_woo( $live )[ $key ];
			}
		}
		if ( $linked ) {
			$design['currency'] = get_woocommerce_currency();
		}
		return $design;
	}

	/* ------------------------------------------------------------ REST API */

	public function routes() {
		$shop = function () {
			return Store_Studio_Core::has_woo() && current_user_can( 'edit_products' );
		};
		register_rest_route(
			'store-studio/v1',
			'/products',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( $this, 'get_products' ),
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( $this, 'post_product' ),
					'permission_callback' => $shop,
				),
			)
		);
		register_rest_route(
			'store-studio/v1',
			'/media',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'post_media' ),
				'permission_callback' => function () {
					return current_user_can( 'upload_files' );
				},
			)
		);
	}

	/** Allows $max calls an hour per visitor address. */
	public static function within_limit( $what, $max ) {
		$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		$key = 'ss_rate_' . md5( $what . '|' . $ip . '|' . wp_salt() );
		$n   = (int) get_transient( $key );
		if ( $n >= $max ) {
			return false;
		}
		set_transient( $key, $n + 1, HOUR_IN_SECONDS );
		return true;
	}

	public function get_products() {
		if ( ! self::has_woo() ) {
			return new WP_Error( 'no_woo', __( 'WooCommerce is not active.', 'store-studio' ), array( 'status' => 400 ) );
		}
		$out = array();
		foreach ( wc_get_products( array( 'status' => 'publish', 'limit' => 200, 'orderby' => 'menu_order', 'order' => 'ASC' ) ) as $p ) {
			if ( $p->is_visible() && in_array( $p->get_type(), array( 'simple', 'variable' ), true ) ) {
				$out[] = $this->from_woo( $p );
			}
		}
		return rest_ensure_response( $out );
	}

	/** A WooCommerce product in the shape the studio uses. */
	public function from_woo( $p ) {
		$variations = array();
		if ( $p->is_type( 'variable' ) ) {
			foreach ( $p->get_children() as $id ) {
				$v = wc_get_product( $id );
				if ( ! $v || 'publish' !== $v->get_status() || '' === $v->get_price() ) {
					continue;
				}
				$variations[] = array(
					'id'      => $id,
					'label'   => wp_strip_all_tags( implode( ' / ', array_filter( array_map( 'strval', $this->variation_labels( $v ) ) ) ) ),
					'price'   => (float) wc_get_price_to_display( $v ),
					'soldOut' => ! $v->is_in_stock(),
				);
			}
		}
		$terms   = get_the_terms( $p->get_id(), 'product_cat' );
		$now     = (float) wc_get_price_to_display( $p );
		$regular = $p->is_type( 'simple' ) ? (float) wc_get_price_to_display( $p, array( 'price' => (float) $p->get_regular_price() ) ) : 0;
		$image   = $p->get_image_id() ? wp_get_attachment_image_url( $p->get_image_id(), 'large' ) : '';
		return array(
			'wooId'       => $p->get_id(),
			'url'         => $p->get_permalink(),
			'name'        => $p->get_name(),
			'tagline'     => self::text( $p->get_short_description() ),
			'description' => self::text( $p->get_description() ),
			'category'    => $terms && ! is_wp_error( $terms ) ? html_entity_decode( $terms[0]->name, ENT_QUOTES ) : '',
			'price'       => $now,
			'compareAt'   => $regular > $now ? $regular : 0,
			'image'       => $image ? $image : '',
			'options'     => wp_list_pluck( $variations, 'label' ),
			'variations'  => $variations,
			'rating'      => (float) $p->get_average_rating(),
			'reviews'     => (int) $p->get_review_count(),
			'soldOut'     => ! $p->is_in_stock() || ! $p->is_purchasable(),
		);
	}

	private function variation_labels( $v ) {
		$out = array();
		foreach ( $v->get_attributes() as $tax => $slug ) {
			$term  = taxonomy_exists( $tax ) ? get_term_by( 'slug', $slug, $tax ) : false;
			$out[] = $term ? $term->name : $slug;
		}
		return $out;
	}

	private static function text( $html ) {
		return trim( html_entity_decode( wp_strip_all_tags( $html ), ENT_QUOTES ) );
	}

	public function post_product( $req ) {
		try {
			$p = $this->to_woo( (array) $req->get_param( 'product' ) );
		} catch ( Exception $e ) {
			return new WP_Error( 'product', $e->getMessage(), array( 'status' => 400 ) );
		}
		return is_wp_error( $p ) ? $p : rest_ensure_response( $this->from_woo( $p ) );
	}

	/**
	 * Creates or updates a WooCommerce product from a studio product.
	 *
	 * @return WC_Product|WP_Error
	 */
	public function to_woo( $in ) {
		$name = sanitize_text_field( isset( $in['name'] ) ? $in['name'] : '' );
		if ( '' === $name ) {
			return new WP_Error( 'name', __( 'Give the product a name first.', 'store-studio' ), array( 'status' => 400 ) );
		}
		$id  = isset( $in['wooId'] ) ? absint( $in['wooId'] ) : 0;
		$old = $id ? wc_get_product( $id ) : null;
		if ( $old && ! current_user_can( 'edit_post', $id ) ) {
			return new WP_Error( 'forbidden', __( 'You cannot edit that product.', 'store-studio' ), array( 'status' => 403 ) );
		}
		$options = array_slice( array_values( array_unique( array_filter( array_map( 'sanitize_text_field', isset( $in['options'] ) ? (array) $in['options'] : array() ) ) ) ), 0, 20 );
		$ours    = ! $old || $old->get_meta( '_store_studio' );
		if ( $ours ) {
			$class = $options ? 'WC_Product_Variable' : 'WC_Product_Simple';
			$p     = new $class( $old ? $id : 0 );
		} else {
			// Built elsewhere: its type, options and stock rules are left alone.
			$p = $old;
		}
		$was = $old ? $this->from_woo( $old ) : array( 'tagline' => null, 'description' => null, 'category' => null, 'image' => null );

		$p->set_name( $name );
		$p->update_meta_data( '_store_studio', $ours ? '1' : '' );
		// Compared as plain text so that untouched rich descriptions keep their formatting.
		$description = trim( sanitize_textarea_field( isset( $in['description'] ) ? $in['description'] : '' ) );
		$tagline     = sanitize_text_field( isset( $in['tagline'] ) ? $in['tagline'] : '' );
		if ( sanitize_textarea_field( (string) $was['description'] ) !== $description ) {
			$p->set_description( $description );
		}
		if ( sanitize_text_field( (string) $was['tagline'] ) !== $tagline ) {
			$p->set_short_description( $tagline );
		}
		if ( ! $old ) {
			$p->set_status( 'publish' );
		}
		$price   = max( 0, (float) ( isset( $in['price'] ) ? $in['price'] : 0 ) );
		$compare = max( 0, (float) ( isset( $in['compareAt'] ) ? $in['compareAt'] : 0 ) );
		$sold    = ! empty( $in['soldOut'] );
		if ( $p->is_type( 'simple' ) ) {
			$this->set_prices( $p, $price, $compare );
			if ( $ours && ! $p->get_manage_stock() ) {
				$p->set_stock_status( $sold ? 'outofstock' : 'instock' );
			}
		}

		$category = sanitize_text_field( isset( $in['category'] ) ? $in['category'] : '' );
		if ( $category && $category !== $was['category'] ) {
			$term = term_exists( $category, 'product_cat' );
			$term = $term ? $term : wp_insert_term( $category, 'product_cat' );
			if ( ! is_wp_error( $term ) ) {
				$ids = $p->get_category_ids();
				if ( $was['category'] ) {
					$first = get_term_by( 'name', $was['category'], 'product_cat' );
					$ids   = $first ? array_diff( $ids, array( $first->term_id ) ) : $ids;
				}
				$p->set_category_ids( array_merge( array( (int) $term['term_id'] ), $old ? $ids : array() ) );
			}
		}

		$image = isset( $in['image'] ) ? (string) $in['image'] : '';
		if ( $image && $image !== $was['image'] ) {
			$media = $this->store_image( $image, $name );
			if ( is_wp_error( $media ) ) {
				return $media;
			}
			$p->set_image_id( $media );
		}

		if ( $ours && $options ) {
			$attribute = new WC_Product_Attribute();
			$attribute->set_name( 'Option' );
			$attribute->set_options( $options );
			$attribute->set_visible( true );
			$attribute->set_variation( true );
			$p->set_attributes( array( $attribute ) );
		} elseif ( $ours ) {
			$p->set_attributes( array() );
		}
		$p->save();
		if ( $ours ) {
			$this->sync_variations( $p, $options, $price, $compare, $sold );
		}
		return wc_get_product( $p->get_id() );
	}

	private function set_prices( $p, $price, $compare ) {
		$on_sale = $compare > $price;
		$p->set_regular_price( wc_format_decimal( $on_sale ? $compare : $price ) );
		$p->set_sale_price( $on_sale ? wc_format_decimal( $price ) : '' );
	}

	private function sync_variations( $p, $options, $price, $compare, $sold ) {
		$have = array();
		foreach ( get_children( array( 'post_parent' => $p->get_id(), 'post_type' => 'product_variation', 'post_status' => 'any', 'fields' => 'ids' ) ) as $id ) {
			$v     = wc_get_product( $id );
			$label = $v ? (string) $v->get_attribute( 'option' ) : '';
			if ( $v && in_array( $label, $options, true ) && ! isset( $have[ $label ] ) ) {
				$have[ $label ] = $v;
			} elseif ( $v ) {
				$v->delete( true );
			}
		}
		foreach ( $options as $label ) {
			$v = isset( $have[ $label ] ) ? $have[ $label ] : new WC_Product_Variation();
			$v->set_parent_id( $p->get_id() );
			$v->set_attributes( array( 'option' => $label ) );
			$this->set_prices( $v, $price, $compare );
			if ( ! $v->get_manage_stock() ) {
				$v->set_stock_status( $sold ? 'outofstock' : 'instock' );
			}
			$v->save();
		}
		if ( $options ) {
			WC_Product_Variable::sync( $p->get_id() );
		}
	}

	/* -------------------------------------------------------------- images */

	public function post_media( $req ) {
		$data = (string) $req->get_param( 'data' );
		if ( 0 !== strpos( $data, 'data:image/' ) ) {
			return new WP_Error( 'image', __( 'That file is not an image we can use.', 'store-studio' ), array( 'status' => 400 ) );
		}
		$id = $this->store_image( $data, sanitize_file_name( (string) $req->get_param( 'name' ) ) );
		return is_wp_error( $id ) ? $id : rest_ensure_response( array( 'url' => wp_get_attachment_image_url( $id, 'full' ) ) );
	}

	/** Reads an embedded photo. Only real raster images pass. */
	public static function decode_image( $data ) {
		if ( ! preg_match( '#^data:image/(png|jpe?g|webp|gif);base64,#i', $data, $m ) ) {
			return null;
		}
		$bytes = base64_decode( substr( $data, strlen( $m[0] ) ), true );
		$info  = $bytes ? @getimagesizefromstring( $bytes ) : false; // phpcs:ignore WordPress.PHP.NoSilencedErrors
		$ext   = array( IMAGETYPE_PNG => 'png', IMAGETYPE_JPEG => 'jpg', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif' );
		return $info && isset( $ext[ $info[2] ] ) ? array( $bytes, $ext[ $info[2] ] ) : null;
	}

	/**
	 * Puts an image into the media library once and returns its ID.
	 * Accepts media:<sample>, a sample's URL, an embedded photo or a web address.
	 *
	 * @return int|WP_Error
	 */
	public function store_image( $ref, $title ) {
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		$bad = new WP_Error( 'image', __( 'That photo could not be added to your media library.', 'store-studio' ), array( 'status' => 400 ) );

		$existing = 0 === strpos( $ref, 'http' ) ? attachment_url_to_postid( preg_replace( '/-\d+x\d+(?=\.\w+$)/', '', $ref ) ) : 0;
		if ( $existing ) {
			return $existing;
		}
		$hash  = md5( $ref );
		$known = get_posts( array( 'post_type' => 'attachment', 'post_status' => 'inherit', 'meta_key' => '_store_studio_src', 'meta_value' => $hash, 'fields' => 'ids', 'numberposts' => 1 ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
		if ( $known ) {
			return (int) $known[0];
		}

		$local = '';
		if ( preg_match( '/^media:([a-z0-9-]+)$/', $ref, $m ) ) {
			$local = $this->dir . 'media/' . $m[1] . '.webp';
		} elseif ( 0 === strpos( $ref, $this->url . 'media/' ) && preg_match( '#/media/([a-z0-9-]+)\.webp$#', $ref, $m ) ) {
			$local = $this->dir . 'media/' . $m[1] . '.webp';
		} elseif ( function_exists( 'store_studio_theme_file' ) ) {
			$local = store_studio_theme_file( $ref );
		}
		$tmp = '';
		if ( $local && is_readable( $local ) ) {
			$tmp = wp_tempnam( basename( $local ) );
			copy( $local, $tmp );
			$file = basename( $local );
		} elseif ( 0 === strpos( $ref, 'data:' ) ) {
			$image = self::decode_image( $ref );
			if ( ! $image ) {
				return $bad;
			}
			$file = sanitize_title( pathinfo( $title, PATHINFO_FILENAME ) ? pathinfo( $title, PATHINFO_FILENAME ) : 'photo' ) . '.' . $image[1];
			$tmp  = wp_tempnam( $file );
			file_put_contents( $tmp, $image[0] );
		} elseif ( wp_http_validate_url( $ref ) ) {
			$tmp = download_url( $ref, 20 );
			if ( is_wp_error( $tmp ) ) {
				return $bad;
			}
			$type = wp_get_image_mime( $tmp );
			$ext  = array( 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif' );
			if ( ! isset( $ext[ $type ] ) ) {
				wp_delete_file( $tmp );
				return $bad;
			}
			$file = sanitize_title( $title ) . '.' . $ext[ $type ];
		} else {
			return $bad;
		}
		$id = media_handle_sideload( array( 'name' => $file, 'tmp_name' => $tmp ), 0, sanitize_text_field( $title ) );
		if ( is_wp_error( $id ) ) {
			wp_delete_file( $tmp );
			return $bad;
		}
		update_post_meta( $id, '_store_studio_src', $hash );
		return $id;
	}

	/** The storefront keeps its bag in the browser, so clear it once an order is placed. */
	public function empty_bag() {
		static $done = false;
		if ( ! $done ) {
			$done = true;
			echo '<script>try{Object.keys(localStorage).forEach(function(k){if(k.indexOf("store-studio-bag-")===0)localStorage.removeItem(k)})}catch(e){}</script>';
		}
	}
}
