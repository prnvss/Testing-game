<?php
/** Selling the finished design as a WordPress theme, through WooCommerce. */

defined( 'ABSPATH' ) || exit;

class Store_Studio_Shop {
	const OPTION = 'store_studio';
	private $core;

	public function __construct( Store_Studio_Core $core ) {
		$this->core = $core;
		add_action( 'admin_menu', array( $this, 'menu' ) );
		add_action( 'admin_post_store_studio_settings', array( $this, 'save_settings' ) );
		add_action( 'admin_post_store_studio_page', array( $this, 'create_page' ) );

		add_action( 'template_redirect', array( $this, 'buy' ), 2 );
		add_action( 'template_redirect', array( $this, 'download' ), 2 );
		add_action( 'template_redirect', array( $this, 'free_download' ), 2 );
		add_filter( 'woocommerce_add_to_cart_validation', array( $this, 'only_with_design' ), 10, 2 );
		add_filter( 'woocommerce_store_api_validate_add_to_cart', array( $this, 'only_with_design_api' ), 10, 2 );
		add_action( 'woocommerce_check_cart_items', array( $this, 'drop_strays' ) );
		add_filter( 'woocommerce_get_item_data', array( $this, 'cart_label' ), 10, 2 );
		add_action( 'woocommerce_checkout_create_order_line_item', array( $this, 'order_line' ), 10, 3 );
		add_action( 'woocommerce_checkout_order_processed', array( $this, 'claim' ) );
		add_action( 'woocommerce_store_api_checkout_order_processed', array( $this, 'claim' ) );
		add_filter( 'woocommerce_order_item_needs_processing', array( $this, 'no_processing' ), 10, 2 );
		add_filter( 'woocommerce_available_payment_gateways', array( $this, 'no_cash' ) );

		add_action( 'woocommerce_thankyou', array( $this, 'order_box' ), 5 );
		add_action( 'woocommerce_view_order', array( $this, 'order_box' ), 5 );
		add_action( 'woocommerce_email_before_order_table', array( $this, 'email_box' ), 10, 3 );
	}

	/* ------------------------------------------------------------ settings */

	public static function settings() {
		return wp_parse_args( get_option( self::OPTION, array() ), array( 'charge' => false, 'price' => 149, 'product' => 0, 'page' => 0 ) );
	}

	/** Until charging is switched on, finished themes download for free. */
	public static function is_free() {
		return ! self::settings()['charge'];
	}

	public static function is_selling() {
		$s = self::settings();
		return Store_Studio_Core::has_woo() && $s['charge'] && (float) $s['price'] > 0 && self::product();
	}

	/** @return WC_Product|null */
	private static function product() {
		$s = self::settings();
		$p = $s['product'] && Store_Studio_Core::has_woo() ? wc_get_product( $s['product'] ) : null;
		return $p && 'publish' === $p->get_status() ? $p : null;
	}

	public static function price_label() {
		$p = self::product();
		return $p ? html_entity_decode( wp_strip_all_tags( wc_price( wc_get_price_to_display( $p ) ) ), ENT_QUOTES ) : '';
	}

	public function menu() {
		add_menu_page( 'Store Studio', 'Store Studio', 'manage_options', 'store-studio', array( $this, 'screen' ), 'dashicons-store', 56 );
	}

	public function save_settings() {
		check_admin_referer( 'store_studio_settings' );
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You cannot change these settings.', 'store-studio' ) );
		}
		$s            = self::settings();
		$s['charge']  = ! empty( $_POST['charge'] );
		$s['price']   = isset( $_POST['price'] ) ? max( 0, (float) str_replace( ',', '.', sanitize_text_field( wp_unslash( $_POST['price'] ) ) ) ) : 0;
		if ( Store_Studio_Core::has_woo() ) {
			$p = $s['product'] ? wc_get_product( $s['product'] ) : null;
			$p = $p ? $p : new WC_Product_Simple();
			if ( ! $p->get_id() ) {
				$p->set_name( __( 'Your store as a WordPress theme', 'store-studio' ) );
				$p->set_short_description( __( 'Your Store Studio design as an installable theme, with a step-by-step setup guide.', 'store-studio' ) );
			}
			$p->set_regular_price( wc_format_decimal( $s['price'] ) );
			$p->set_sale_price( '' );
			$p->set_status( 'publish' );
			$p->set_catalog_visibility( 'hidden' );
			$p->set_virtual( true );
			$p->set_reviews_allowed( false );
			$s['product'] = $p->save();
		}
		update_option( self::OPTION, $s );
		wp_safe_redirect( admin_url( 'admin.php?page=store-studio&saved=1' ) );
		exit;
	}

	public function create_page() {
		check_admin_referer( 'store_studio_page' );
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You cannot create pages here.', 'store-studio' ) );
		}
		$s = self::settings();
		if ( ! $s['page'] || 'publish' !== get_post_status( $s['page'] ) ) {
			$s['page'] = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => __( 'Design your store', 'store-studio' ), 'post_content' => '<!-- wp:shortcode -->[store_studio]<!-- /wp:shortcode -->' ) );
			update_option( self::OPTION, $s );
		}
		wp_safe_redirect( get_permalink( $s['page'] ) );
		exit;
	}

	public function screen() {
		$s        = self::settings();
		$woo      = Store_Studio_Core::has_woo();
		$gateways = $woo ? array_diff_key( WC()->payment_gateways()->get_available_payment_gateways(), array( 'cod' => 1 ) ) : array();
		$post     = esc_url( admin_url( 'admin-post.php' ) );
		$page     = $s['page'] && 'publish' === get_post_status( $s['page'] ) ? get_permalink( $s['page'] ) : '';
		?>
		<div class="wrap">
			<h1>Store Studio</h1>
			<?php if ( isset( $_GET['saved'] ) ) : // phpcs:ignore WordPress.Security.NonceVerification ?>
				<div class="notice notice-success"><p><?php esc_html_e( 'Settings saved.', 'store-studio' ); ?></p></div>
			<?php endif; ?>
			<h2><?php esc_html_e( 'Your sandbox', 'store-studio' ); ?></h2>
			<p><?php echo wp_kses( __( 'Add <code>[store_studio]</code> to any page, or let us make one for you. A full-width page template suits it best.', 'store-studio' ), array( 'code' => array() ) ); ?></p>
			<?php if ( $page ) : ?>
				<p><a class="button" href="<?php echo esc_url( $page ); ?>"><?php esc_html_e( 'Open your sandbox page', 'store-studio' ); ?></a></p>
			<?php else : ?>
				<form method="post" action="<?php echo $post; // phpcs:ignore WordPress.Security.EscapeOutput ?>">
					<input type="hidden" name="action" value="store_studio_page"><?php wp_nonce_field( 'store_studio_page' ); ?>
					<button class="button"><?php esc_html_e( 'Create the page', 'store-studio' ); ?></button>
				</form>
			<?php endif; ?>

			<h2><?php esc_html_e( 'Theme downloads', 'store-studio' ); ?></h2>
			<?php if ( ! $s['charge'] ) : ?>
				<div class="notice notice-info inline"><p><strong><?php esc_html_e( 'Free mode is on.', 'store-studio' ); ?></strong> <?php esc_html_e( 'Anyone who can open your sandbox can download their design as a theme without paying. Good for testing. Tick the box below when you are ready to charge.', 'store-studio' ); ?></p></div>
			<?php elseif ( ! $woo ) : ?>
				<div class="notice notice-warning inline"><p><?php esc_html_e( 'WooCommerce takes the payment, so install and activate it. Downloads stay locked until then.', 'store-studio' ); ?></p></div>
			<?php elseif ( $s['charge'] && ! $gateways ) : ?>
				<div class="notice notice-warning inline"><p><?php esc_html_e( 'No online payment method is on, so nobody can pay yet. Turn one on under WooCommerce, Settings, Payments. Cash on delivery is never offered for theme downloads.', 'store-studio' ); ?></p></div>
			<?php endif; ?>
			<form method="post" action="<?php echo $post; // phpcs:ignore WordPress.Security.EscapeOutput ?>">
				<input type="hidden" name="action" value="store_studio_settings"><?php wp_nonce_field( 'store_studio_settings' ); ?>
				<table class="form-table" role="presentation">
					<tr><th scope="row"><?php esc_html_e( 'Payment', 'store-studio' ); ?></th><td><label><input type="checkbox" name="charge" value="1" <?php checked( $s['charge'] ); ?>> <?php esc_html_e( 'Charge for the theme download', 'store-studio' ); ?></label></td></tr>
					<tr><th scope="row"><label for="ss-price"><?php esc_html_e( 'Price', 'store-studio' ); ?></label></th><td><input id="ss-price" name="price" type="number" min="0" step="0.01" value="<?php echo esc_attr( $s['price'] ); ?>"> <?php echo $woo ? esc_html( get_woocommerce_currency() ) : ''; ?><p class="description"><?php esc_html_e( 'Used once charging is on. The download and the setup guide then unlock only after the order is paid. Bank transfers unlock when you mark the order as paid. Refunding an order locks it again.', 'store-studio' ); ?></p></td></tr>
				</table>
				<?php submit_button( __( 'Save settings', 'store-studio' ) ); ?>
			</form>
		</div>
		<?php
	}

	/* -------------------------------------------------------------- buying */

	private static function is_ours( $product_id ) {
		$s = self::settings();
		return $s['product'] && (int) $s['product'] === (int) $product_id;
	}

	/** /?store_studio_buy=ID&key=KEY puts a frozen copy of the design in the cart. */
	public function buy() {
		// The design's secret key stands in for a nonce here.
		// phpcs:disable WordPress.Security.NonceVerification
		if ( empty( $_GET['store_studio_buy'] ) ) {
			return;
		}
		$id  = absint( $_GET['store_studio_buy'] );
		$key = isset( $_GET['key'] ) ? sanitize_text_field( wp_unslash( $_GET['key'] ) ) : '';
		// phpcs:enable
		if ( ! self::is_selling() ) {
			wp_die( esc_html__( 'Theme sales are not open at the moment.', 'store-studio' ), '', array( 'response' => 403, 'back_link' => true ) );
		}
		$design = Store_Studio_Sandbox::owns( $id, $key ) ? Store_Studio_Sandbox::load( $id ) : null;
		if ( ! $design ) {
			wp_die( esc_html__( 'We could not find that design. Go back to the studio and try again.', 'store-studio' ), '', array( 'response' => 404, 'back_link' => true ) );
		}
		$hash = md5( wp_json_encode( $design ) );
		foreach ( WC()->cart->get_cart() as $line => $item ) {
			if ( isset( $item['store_studio']['source'] ) && $id === (int) $item['store_studio']['source'] ) {
				if ( $hash === $item['store_studio']['hash'] ) {
					wp_safe_redirect( wc_get_checkout_url() );
					exit;
				}
				WC()->cart->remove_cart_item( $line );
			}
		}
		$copy = Store_Studio_Sandbox::store( $design, 0, array( '_kind' => 'snapshot' ) );
		if ( is_wp_error( $copy ) ) {
			wp_die( esc_html( $copy->get_error_message() ) );
		}
		$s = self::settings();
		WC()->cart->add_to_cart( $s['product'], 1, 0, array(), array( 'store_studio' => array( 'snapshot' => $copy, 'source' => $id, 'hash' => $hash, 'name' => $design['name'] ) ) );
		wp_safe_redirect( wc_get_checkout_url() );
		exit;
	}

	/** add_to_cart() above skips this filter, so it only meets direct attempts. */
	public function only_with_design( $ok, $product_id ) {
		if ( self::is_ours( $product_id ) ) {
			wc_add_notice( __( 'Design your store first, then buy it from the studio.', 'store-studio' ), 'error' );
			return false;
		}
		return $ok;
	}

	public function only_with_design_api( $product, $request ) {
		if ( self::is_ours( $product->get_id() ) && class_exists( '\Automattic\WooCommerce\StoreApi\Exceptions\RouteException' ) ) {
			throw new \Automattic\WooCommerce\StoreApi\Exceptions\RouteException( 'store_studio_no_design', esc_html__( 'Design your store first, then buy it from the studio.', 'store-studio' ), 400 );
		}
	}

	public function drop_strays() {
		foreach ( WC()->cart->get_cart() as $line => $item ) {
			if ( self::is_ours( $item['product_id'] ) && empty( $item['store_studio']['snapshot'] ) ) {
				WC()->cart->remove_cart_item( $line );
			}
		}
	}

	public function cart_label( $data, $item ) {
		if ( ! empty( $item['store_studio']['name'] ) ) {
			$data[] = array( 'key' => __( 'Design', 'store-studio' ), 'value' => $item['store_studio']['name'] );
		}
		return $data;
	}

	public function order_line( $line, $cart_key, $values ) {
		if ( ! empty( $values['store_studio']['snapshot'] ) ) {
			$line->add_meta_data( '_store_studio_snapshot', (int) $values['store_studio']['snapshot'], true );
			$line->add_meta_data( __( 'Design', 'store-studio' ), $values['store_studio']['name'], true );
		}
	}

	/** Ties snapshots to their order so that cleanup never removes them. */
	public function claim( $order ) {
		$order = $order instanceof WC_Order ? $order : wc_get_order( $order );
		foreach ( self::lines( $order ) as $line ) {
			update_post_meta( (int) $line->get_meta( '_store_studio_snapshot' ), '_order', $order->get_id() );
		}
	}

	public function no_processing( $needs, $product ) {
		return self::is_ours( $product->get_id() ) ? false : $needs;
	}

	public function no_cash( $gateways ) {
		if ( ! is_admin() && function_exists( 'WC' ) && WC()->cart ) {
			foreach ( WC()->cart->get_cart() as $item ) {
				if ( self::is_ours( $item['product_id'] ) ) {
					unset( $gateways['cod'] );
				}
			}
		}
		return $gateways;
	}

	/* ------------------------------------------------------------ delivery */

	/** Order lines that carry a design. */
	private static function lines( $order ) {
		$out = array();
		foreach ( $order ? $order->get_items() : array() as $id => $line ) {
			if ( $line->get_meta( '_store_studio_snapshot' ) ) {
				$out[ $id ] = $line;
			}
		}
		return $out;
	}

	/** The one place that decides whether a download is open. */
	public static function is_unlocked( $order, $line ) {
		if ( ! $order->is_paid() || ! $order->get_date_paid() ) {
			return false;
		}
		// Cash on delivery counts as "processing" before any money arrives.
		if ( 'cod' === $order->get_payment_method() && ! $order->has_status( 'completed' ) ) {
			return false;
		}
		$paid = (float) $line->get_total();
		if ( $paid > 0 && (float) $order->get_total_refunded_for_item( $line->get_id() ) >= $paid ) {
			return false;
		}
		return ! ( (float) $order->get_total() > 0 && (float) $order->get_total_refunded() >= (float) $order->get_total() );
	}

	private static function link( $order, $line ) {
		return add_query_arg( array( 'store_studio_download' => $order->get_id(), 'item' => $line->get_id(), 'key' => $order->get_order_key() ), home_url( '/' ) );
	}

	public function download() {
		// The order key stands in for a nonce here, so links in emails keep working.
		// phpcs:disable WordPress.Security.NonceVerification
		if ( empty( $_GET['store_studio_download'] ) ) {
			return;
		}
		$order = function_exists( 'wc_get_order' ) ? wc_get_order( absint( $_GET['store_studio_download'] ) ) : null;
		$key   = isset( $_GET['key'] ) ? sanitize_text_field( wp_unslash( $_GET['key'] ) ) : '';
		$lines = $order instanceof WC_Order && hash_equals( $order->get_order_key(), $key ) ? self::lines( $order ) : array();
		$item  = isset( $_GET['item'] ) ? absint( $_GET['item'] ) : 0;
		// phpcs:enable
		if ( ! isset( $lines[ $item ] ) ) {
			wp_die( esc_html__( 'That download link is not valid.', 'store-studio' ), '', array( 'response' => 404 ) );
		}
		if ( ! self::is_unlocked( $order, $lines[ $item ] ) ) {
			wp_die( esc_html__( 'This download unlocks once the order is paid.', 'store-studio' ), '', array( 'response' => 403 ) );
		}
		$design = Store_Studio_Sandbox::load( (int) $lines[ $item ]->get_meta( '_store_studio_snapshot' ) );
		$this->deliver( $design );
	}

	/** /?store_studio_free=ID&key=KEY, open only while charging is off. */
	public function free_download() {
		// phpcs:disable WordPress.Security.NonceVerification
		if ( empty( $_GET['store_studio_free'] ) ) {
			return;
		}
		$id  = absint( $_GET['store_studio_free'] );
		$key = isset( $_GET['key'] ) ? sanitize_text_field( wp_unslash( $_GET['key'] ) ) : '';
		// phpcs:enable
		if ( ! self::is_free() ) {
			wp_die( esc_html__( 'This theme has to be bought first. Go back to the studio to buy it.', 'store-studio' ), '', array( 'response' => 403, 'back_link' => true ) );
		}
		if ( ! Store_Studio_Sandbox::owns( $id, $key ) ) {
			wp_die( esc_html__( 'We could not find that design. Go back to the studio and try again.', 'store-studio' ), '', array( 'response' => 404, 'back_link' => true ) );
		}
		if ( ! Store_Studio_Core::within_limit( 'free', 40 ) ) {
			wp_die( esc_html__( 'Too many downloads from here. Try again in an hour.', 'store-studio' ), '', array( 'response' => 429 ) );
		}
		$this->deliver( Store_Studio_Sandbox::load( $id ) );
	}

	/** Builds the pack, sends it and stops. */
	private function deliver( $design ) {
		$pack = $design ? ( new Store_Studio_Pack( $this->core ) )->build( $design ) : new WP_Error( 'gone', __( 'This design is missing. Please contact us.', 'store-studio' ) );
		if ( is_wp_error( $pack ) ) {
			wp_die( esc_html( $pack->get_error_message() ), '', array( 'response' => 500 ) );
		}
		while ( ob_get_level() ) {
			ob_end_clean();
		}
		nocache_headers();
		header( 'Content-Type: application/zip' );
		header( 'Content-Disposition: attachment; filename="' . $pack['name'] . '"' );
		header( 'Content-Length: ' . filesize( $pack['file'] ) );
		readfile( $pack['file'] ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		wp_delete_file( $pack['file'] );
		exit;
	}

	public function order_box( $order_id ) {
		$order = wc_get_order( $order_id );
		$lines = self::lines( $order );
		if ( ! $lines ) {
			return;
		}
		echo '<section class="store-studio-download" style="border:1px solid currentColor;border-radius:8px;padding:24px;margin:24px 0">';
		$open = false;
		foreach ( $lines as $line ) {
			/* translators: %s: design name */
			$name = sprintf( __( '%s, your WordPress theme', 'store-studio' ), get_post_field( 'post_title', (int) $line->get_meta( '_store_studio_snapshot' ) ) );
			echo '<h2 style="margin-top:0">' . esc_html( $name ) . '</h2>';
			if ( self::is_unlocked( $order, $line ) ) {
				$open = true;
				echo '<p><a class="button wp-element-button" href="' . esc_url( self::link( $order, $line ) ) . '">' . esc_html__( 'Download your theme', 'store-studio' ) . '</a></p>';
			} else {
				echo '<p>' . esc_html__( 'Your download unlocks here as soon as the payment clears. We will email you the link too.', 'store-studio' ) . '</p>';
			}
		}
		if ( $open ) {
			echo '<h3>' . esc_html__( 'What to do next', 'store-studio' ) . '</h3><ol>';
			foreach ( Store_Studio_Pack::quick_steps() as $step ) {
				echo '<li>' . esc_html( $step ) . '</li>';
			}
			echo '</ol>';
		}
		echo '</section>';
	}

	public function email_box( $order, $to_admin, $plain ) {
		if ( $to_admin || ! $order instanceof WC_Order ) {
			return;
		}
		foreach ( self::lines( $order ) as $line ) {
			if ( ! self::is_unlocked( $order, $line ) ) {
				continue;
			}
			$link = self::link( $order, $line );
			if ( $plain ) {
				echo esc_html__( 'Download your theme:', 'store-studio' ) . ' ' . esc_url_raw( $link ) . "\n\n";
				foreach ( Store_Studio_Pack::quick_steps() as $i => $step ) {
					echo esc_html( ( $i + 1 ) . '. ' . $step ) . "\n";
				}
				echo "\n";
			} else {
				echo '<h2>' . esc_html__( 'Your WordPress theme is ready', 'store-studio' ) . '</h2><p><a href="' . esc_url( $link ) . '">' . esc_html__( 'Download your theme', 'store-studio' ) . '</a></p><ol><li>' . implode( '</li><li>', array_map( 'esc_html', Store_Studio_Pack::quick_steps() ) ) . '</li></ol>';
			}
		}
	}
}
