<?php
/**
 * Bookings, email sign-ups and the emails they send.
 * Shared by the Store Studio plugin and by every theme it generates.
 */

defined( 'ABSPATH' ) || exit;

if ( class_exists( 'Store_Studio_Forms' ) ) {
	return;
}

class Store_Studio_Forms {
	const OPTION = 'store_studio_mail';
	const MENU   = 'edit.php?post_type=ss_booking';

	private static $on = false;

	/** Both the plugin and a theme may ask for this on one site; it starts once. */
	public static function start() {
		if ( self::$on ) {
			return;
		}
		self::$on = true;
		$me       = new self();
		add_action( 'init', array( $me, 'types' ) );
		add_action( 'rest_api_init', array( $me, 'routes' ) );
		add_action( 'admin_menu', array( $me, 'menu' ) );
		add_action( 'admin_post_ss_mail_settings', array( $me, 'save_settings' ) );
		add_action( 'admin_post_ss_mail_test', array( $me, 'send_test' ) );
		add_action( 'admin_post_ss_booking', array( $me, 'answer' ) );
		add_action( 'admin_post_ss_export', array( $me, 'export' ) );
		add_action( 'template_redirect', array( $me, 'unsubscribe' ), 1 );
		add_action( 'wp_mail_failed', array( $me, 'remember_failure' ) );
		add_filter( 'manage_ss_booking_posts_columns', array( $me, 'columns' ) );
		add_action( 'manage_ss_booking_posts_custom_column', array( $me, 'column' ), 10, 2 );
		add_filter( 'post_row_actions', array( $me, 'row_actions' ), 10, 2 );
		add_action( 'admin_notices', array( $me, 'notices' ) );
		add_filter( 'wp_privacy_personal_data_exporters', array( $me, 'privacy_exporter' ) );
		add_filter( 'wp_privacy_personal_data_erasers', array( $me, 'privacy_eraser' ) );
	}

	/* ------------------------------------------------------------ settings */

	public static function settings() {
		return wp_parse_args(
			get_option( self::OPTION, array() ),
			array(
				'to'           => get_option( 'admin_email' ),
				'from'         => '',
				'auto'         => false,
				'slot'         => 0,
				'received'     => __( "Thank you for your request. We have your details and will confirm by email soon.\n\nNeed to change something? Just reply to this email.", 'store-studio' ),
				'confirmed'    => __( "You are booked in. We look forward to seeing you.\n\nIf your plans change, reply to this email and we will sort it out.", 'store-studio' ),
				'declined'     => __( "We are sorry, we cannot fit you in at that time. Reply to this email with another day that suits and we will do our best.", 'store-studio' ),
				'welcome'      => false,
				'welcome_subj' => __( 'Welcome to the list', 'store-studio' ),
				'welcome_text' => __( "Thank you for signing up. You will be the first to hear about new things.", 'store-studio' ),
				'tell_owner'   => false,
			)
		);
	}

	public static function shop_name() {
		$name = wp_specialchars_decode( get_bloginfo( 'name' ), ENT_QUOTES );
		return '' !== $name ? $name : wp_parse_url( home_url(), PHP_URL_HOST );
	}

	/* --------------------------------------------------------------- email */

	/**
	 * Sends one tidy HTML email.
	 *
	 * @param string $text  Plain text; blank lines start a new paragraph.
	 * @param array  $rows  Label => value table.
	 * @param array  $links Label => address, shown as buttons.
	 */
	public static function mail( $to, $subject, $text, $rows = array(), $links = array(), $reply_to = '', $small = '' ) {
		$body = '';
		foreach ( preg_split( '/\n\s*\n/', trim( $text ) ) as $para ) {
			$body .= '<p style="margin:0 0 16px">' . nl2br( esc_html( $para ) ) . '</p>';
		}
		if ( $rows ) {
			$body .= '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:8px 0 20px;border-top:1px solid #ddd">';
			foreach ( $rows as $label => $value ) {
				if ( '' !== (string) $value ) {
					$body .= '<tr><td style="padding:10px 16px 10px 0;border-bottom:1px solid #ddd;color:#666;vertical-align:top;white-space:nowrap">' . esc_html( $label ) . '</td><td style="padding:10px 0;border-bottom:1px solid #ddd">' . nl2br( esc_html( $value ) ) . '</td></tr>';
				}
			}
			$body .= '</table>';
		}
		foreach ( $links as $label => $url ) {
			$body .= '<a href="' . esc_url( $url ) . '" style="display:inline-block;margin:0 8px 12px 0;padding:12px 20px;background:#111;color:#fff;text-decoration:none;border-radius:6px">' . esc_html( $label ) . '</a>';
		}
		$html = '<!doctype html><html><body style="margin:0;background:#f4f4f2;padding:28px 12px"><div style="max-width:560px;margin:auto;background:#fff;padding:32px;font:16px/1.5 Arial,Helvetica,sans-serif;color:#111"><h1 style="font-size:24px;line-height:1.2;margin:0 0 20px">' . esc_html( $subject ) . '</h1>' . $body . '<p style="margin:24px 0 0;color:#666;font-size:13px">' . esc_html( self::shop_name() ) . '<br><a style="color:#666" href="' . esc_url( home_url( '/' ) ) . '">' . esc_html( preg_replace( '#^https?://#', '', untrailingslashit( home_url() ) ) ) . '</a>' . ( $small ? '<br>' . $small : '' ) . '</p></div></body></html>';

		$headers = array( 'Content-Type: text/html; charset=UTF-8' );
		if ( $reply_to && is_email( $reply_to ) ) {
			$headers[] = 'Reply-To: ' . $reply_to;
		}
		$from = self::settings()['from'];
		$name = function ( $now ) use ( $from ) {
			return '' !== $from ? $from : ( 'WordPress' === $now ? Store_Studio_Forms::shop_name() : $now );
		};
		add_filter( 'wp_mail_from_name', $name );
		$ok = wp_mail( $to, $subject, $html, $headers );
		remove_filter( 'wp_mail_from_name', $name );
		return $ok;
	}

	public function remember_failure( $error ) {
		set_transient( 'ss_mail_error', wp_strip_all_tags( $error->get_error_message() ), DAY_IN_SECONDS );
	}

	/* ------------------------------------------------------------- storage */

	public function types() {
		$common = array(
			'public'              => false,
			'exclude_from_search' => true,
			'show_ui'             => true,
			'supports'            => array( 'title' ),
			'capability_type'     => 'page',
			'capabilities'        => array( 'create_posts' => 'do_not_allow' ),
			'map_meta_cap'        => true,
		);
		register_post_type(
			'ss_booking',
			$common + array(
				'labels'       => array( 'name' => __( 'Bookings', 'store-studio' ), 'singular_name' => __( 'Booking', 'store-studio' ), 'menu_name' => __( 'Bookings', 'store-studio' ), 'all_items' => __( 'All bookings', 'store-studio' ), 'not_found' => __( 'No bookings yet. Requests from your booking block appear here.', 'store-studio' ), 'search_items' => __( 'Search bookings', 'store-studio' ) ),
				'menu_icon'    => 'dashicons-calendar-alt',
				'show_in_menu' => true,
			)
		);
		register_post_type(
			'ss_signup',
			$common + array(
				'labels'       => array( 'name' => __( 'Email sign-ups', 'store-studio' ), 'singular_name' => __( 'Email sign-up', 'store-studio' ), 'all_items' => __( 'Email sign-ups', 'store-studio' ), 'not_found' => __( 'No sign-ups yet.', 'store-studio' ), 'search_items' => __( 'Search sign-ups', 'store-studio' ) ),
				'show_in_menu' => self::MENU,
			)
		);
	}

	private static function meta( $id ) {
		$out = array();
		foreach ( array( 'name', 'email', 'phone', 'service', 'date', 'time', 'guests', 'message', 'status' ) as $k ) {
			$out[ $k ] = (string) get_post_meta( $id, '_ss_' . $k, true );
		}
		return $out;
	}

	private static function nice_date( $date ) {
		$t = strtotime( $date . ' 12:00:00 UTC' );
		return $t ? wp_date( 'l j F Y', $t, new DateTimeZone( 'UTC' ) ) : $date;
	}

	private static function rows( $b ) {
		return array(
			__( 'Name', 'store-studio' )   => $b['name'],
			__( 'What for', 'store-studio' ) => $b['service'],
			__( 'Date', 'store-studio' )   => self::nice_date( $b['date'] ),
			__( 'Time', 'store-studio' )   => $b['time'],
			__( 'People', 'store-studio' ) => $b['guests'],
			__( 'Email', 'store-studio' )  => $b['email'],
			__( 'Phone', 'store-studio' )  => $b['phone'],
			__( 'Note', 'store-studio' )   => $b['message'],
		);
	}

	/* ------------------------------------------------------------ REST API */

	public function routes() {
		foreach ( array( 'subscribe', 'booking' ) as $route ) {
			register_rest_route( 'store-studio/v1', '/' . $route, array( 'methods' => 'POST', 'callback' => array( $this, 'post_' . $route ), 'permission_callback' => '__return_true' ) );
		}
	}

	public function post_booking( $req ) {
		$bad  = function ( $text, $status = 400 ) {
			return new WP_Error( 'booking', $text, array( 'status' => $status ) );
		};
		$text = function ( $key, $max ) use ( $req ) {
			$v = $req->get_param( $key );
			return mb_substr( sanitize_text_field( is_scalar( $v ) ? (string) $v : '' ), 0, $max );
		};
		// A field people never see. Bots fill it in, and get a quiet yes.
		if ( '' !== $text( 'website', 200 ) ) {
			return rest_ensure_response( array( 'ok' => true ) );
		}
		$b = array(
			'name'    => $text( 'name', 80 ),
			'email'   => sanitize_email( $text( 'email', 120 ) ),
			'phone'   => $text( 'phone', 40 ),
			'service' => $text( 'service', 80 ),
			'date'    => $text( 'date', 10 ),
			'time'    => $text( 'time', 30 ),
			'guests'  => $text( 'guests', 3 ),
			'message' => mb_substr( sanitize_textarea_field( is_scalar( $req->get_param( 'message' ) ) ? (string) $req->get_param( 'message' ) : '' ), 0, 1000 ),
		);
		if ( '' === $b['name'] ) {
			return $bad( __( 'Please add your name.', 'store-studio' ) );
		}
		if ( ! is_email( $b['email'] ) ) {
			return $bad( __( 'Please check that email address.', 'store-studio' ) );
		}
		$day = DateTime::createFromFormat( '!Y-m-d', $b['date'], wp_timezone() );
		if ( ! $day || $day->format( 'Y-m-d' ) !== $b['date'] ) {
			return $bad( __( 'Please choose a date.', 'store-studio' ) );
		}
		if ( $b['date'] < wp_date( 'Y-m-d' ) ) {
			return $bad( __( 'That date has passed. Please choose another.', 'store-studio' ) );
		}
		$b['guests'] = '' === $b['guests'] ? '' : (string) max( 1, min( 500, (int) $b['guests'] ) );
		if ( ! Store_Studio_Core::within_limit( 'booking', 10 ) ) {
			return $bad( __( 'Too many requests from here. Please try again later, or contact us directly.', 'store-studio' ), 429 );
		}
		$s = self::settings();
		if ( $s['slot'] > 0 && '' !== $b['time'] ) {
			$taken = get_posts(
				array(
					'post_type'   => 'ss_booking',
					'post_status' => 'private',
					'numberposts' => (int) $s['slot'],
					'fields'      => 'ids',
					'meta_query'  => array( // phpcs:ignore WordPress.DB.SlowDBQuery
						array( 'key' => '_ss_date', 'value' => $b['date'] ),
						array( 'key' => '_ss_time', 'value' => $b['time'] ),
						array( 'key' => '_ss_status', 'value' => 'declined', 'compare' => '!=' ),
					),
				)
			);
			if ( count( $taken ) >= $s['slot'] ) {
				return $bad( __( 'That time is full. Please choose another.', 'store-studio' ), 409 );
			}
		}
		$b['status'] = $s['auto'] ? 'confirmed' : 'new';
		$meta        = array();
		foreach ( $b as $k => $v ) {
			$meta[ '_ss_' . $k ] = $v;
		}
		$id = wp_insert_post( wp_slash( array( 'post_type' => 'ss_booking', 'post_status' => 'private', 'post_title' => $b['name'] . ', ' . self::nice_date( $b['date'] ), 'meta_input' => $meta ) ), true );
		if ( is_wp_error( $id ) ) {
			return $bad( __( 'That could not be saved. Please try again.', 'store-studio' ), 500 );
		}
		/* translators: %s: customer name */
		self::mail( $s['to'], sprintf( $s['auto'] ? __( 'New booking from %s', 'store-studio' ) : __( 'New booking request from %s', 'store-studio' ), $b['name'] ), $s['auto'] ? __( 'This one was confirmed automatically.', 'store-studio' ) : __( 'Open your bookings to confirm or decline. Replying to this email writes to the customer.', 'store-studio' ), self::rows( $b ), array( __( 'Open bookings', 'store-studio' ) => admin_url( self::MENU ) ), $b['email'] );
		$this->tell_customer( $b );
		return rest_ensure_response( array( 'ok' => true ) );
	}

	private function tell_customer( $b ) {
		$s    = self::settings();
		$kind = 'new' === $b['status'] ? 'received' : $b['status'];
		$subj = array(
			/* translators: %s: shop name */
			'received'  => __( 'We have your request: %s', 'store-studio' ),
			'confirmed' => __( 'Your booking is confirmed: %s', 'store-studio' ),
			'declined'  => __( 'About your booking: %s', 'store-studio' ),
		);
		return self::mail( $b['email'], sprintf( $subj[ $kind ], self::shop_name() ), $s[ $kind ], self::rows( $b ), array(), $s['to'] );
	}

	public function post_subscribe( $req ) {
		$email = sanitize_email( is_scalar( $req->get_param( 'email' ) ) ? (string) $req->get_param( 'email' ) : '' );
		if ( ! is_email( $email ) ) {
			return new WP_Error( 'email', __( 'Please check that email address.', 'store-studio' ), array( 'status' => 400 ) );
		}
		if ( ! Store_Studio_Core::within_limit( 'signup', 10 ) ) {
			return new WP_Error( 'slow_down', __( 'Too many sign-ups from here. Try again later.', 'store-studio' ), array( 'status' => 429 ) );
		}
		if ( ! self::find_signup( $email ) ) {
			wp_insert_post( wp_slash( array( 'post_type' => 'ss_signup', 'post_title' => $email, 'post_status' => 'private' ) ) );
			$s = self::settings();
			if ( $s['welcome'] ) {
				$url = add_query_arg( array( 'ss_unsubscribe' => rawurlencode( $email ), 'k' => self::key( $email ) ), home_url( '/' ) );
				self::mail( $email, $s['welcome_subj'], $s['welcome_text'], array(), array( __( 'Visit the store', 'store-studio' ) => home_url( '/' ) ), $s['to'], '<a style="color:#666" href="' . esc_url( $url ) . '">' . esc_html__( 'Unsubscribe', 'store-studio' ) . '</a>' );
			}
			if ( $s['tell_owner'] ) {
				self::mail( $s['to'], __( 'New email sign-up', 'store-studio' ), $email );
			}
		}
		return rest_ensure_response( array( 'ok' => true ) );
	}

	private static function find_signup( $email ) {
		$ids = get_posts( array( 'post_type' => 'ss_signup', 'title' => $email, 'post_status' => 'private', 'fields' => 'ids', 'numberposts' => 1 ) );
		return $ids ? (int) $ids[0] : 0;
	}

	private static function key( $email ) {
		return substr( hash_hmac( 'sha256', strtolower( $email ), wp_salt() ), 0, 32 );
	}

	/** Mail scanners open every link, so leaving the list takes a button press. */
	public function unsubscribe() {
		// phpcs:disable WordPress.Security.NonceVerification
		if ( ! isset( $_GET['ss_unsubscribe'], $_GET['k'] ) ) {
			return;
		}
		$email = sanitize_email( wp_unslash( $_GET['ss_unsubscribe'] ) );
		if ( ! $email || ! hash_equals( self::key( $email ), sanitize_text_field( wp_unslash( $_GET['k'] ) ) ) ) {
			wp_die( esc_html__( 'That link is not complete. Please use the one in your email.', 'store-studio' ), '', array( 'response' => 400 ) );
		}
		if ( isset( $_POST['leave'] ) ) {
			$id = self::find_signup( $email );
			if ( $id ) {
				wp_delete_post( $id, true );
			}
			wp_die( esc_html__( 'Done. You are off the list.', 'store-studio' ), esc_html__( 'Unsubscribed', 'store-studio' ), array( 'response' => 200 ) );
		}
		// phpcs:enable
		/* translators: %s: email address */
		wp_die( '<p>' . esc_html( sprintf( __( 'Take %s off our list?', 'store-studio' ), $email ) ) . '</p><form method="post"><button class="button" name="leave" value="1">' . esc_html__( 'Unsubscribe', 'store-studio' ) . '</button></form>', esc_html__( 'Unsubscribe', 'store-studio' ), array( 'response' => 200 ) );
	}

	/* --------------------------------------------------------------- admin */

	public function menu() {
		add_submenu_page( self::MENU, __( 'Booking and email settings', 'store-studio' ), __( 'Settings', 'store-studio' ), 'manage_options', 'ss-mail', array( $this, 'screen' ) );
	}

	public function columns() {
		return array(
			'cb'     => '<input type="checkbox">',
			'title'  => __( 'Booking', 'store-studio' ),
			'when'   => __( 'When', 'store-studio' ),
			'what'   => __( 'What for', 'store-studio' ),
			'who'    => __( 'Contact', 'store-studio' ),
			'status' => __( 'Status', 'store-studio' ),
		);
	}

	private static function answer_url( $id, $to ) {
		return wp_nonce_url( admin_url( 'admin-post.php?action=ss_booking&id=' . $id . '&to=' . $to ), 'ss_booking_' . $id );
	}

	public function column( $name, $id ) {
		$b = self::meta( $id );
		if ( 'when' === $name ) {
			echo esc_html( self::nice_date( $b['date'] ) ) . '<br>' . esc_html( $b['time'] );
		} elseif ( 'what' === $name ) {
			/* translators: %s: number of people */
			echo esc_html( $b['service'] ) . ( $b['guests'] ? '<br>' . esc_html( sprintf( _n( '%s person', '%s people', (int) $b['guests'], 'store-studio' ), $b['guests'] ) ) : '' ) . ( $b['message'] ? '<br><em>' . esc_html( $b['message'] ) . '</em>' : '' );
		} elseif ( 'who' === $name ) {
			echo '<a href="mailto:' . esc_attr( $b['email'] ) . '">' . esc_html( $b['email'] ) . '</a><br>' . esc_html( $b['phone'] );
		} elseif ( 'status' === $name ) {
			$labels = array( 'new' => __( 'Waiting for you', 'store-studio' ), 'confirmed' => __( 'Confirmed', 'store-studio' ), 'declined' => __( 'Declined', 'store-studio' ) );
			echo '<strong>' . esc_html( isset( $labels[ $b['status'] ] ) ? $labels[ $b['status'] ] : $b['status'] ) . '</strong><p>';
			if ( 'confirmed' !== $b['status'] ) {
				echo '<a class="button button-primary" href="' . esc_url( self::answer_url( $id, 'confirmed' ) ) . '">' . esc_html__( 'Confirm', 'store-studio' ) . '</a> ';
			}
			if ( 'declined' !== $b['status'] ) {
				echo '<a class="button" href="' . esc_url( self::answer_url( $id, 'declined' ) ) . '">' . esc_html__( 'Decline', 'store-studio' ) . '</a>';
			}
			echo '</p>';
		}
	}

	public function row_actions( $actions, $post ) {
		if ( in_array( $post->post_type, array( 'ss_booking', 'ss_signup' ), true ) ) {
			unset( $actions['edit'], $actions['inline hide-if-no-js'] );
		}
		return $actions;
	}

	public function answer() {
		$id = isset( $_GET['id'] ) ? absint( $_GET['id'] ) : 0;
		check_admin_referer( 'ss_booking_' . $id );
		$to = isset( $_GET['to'] ) && 'confirmed' === $_GET['to'] ? 'confirmed' : 'declined';
		if ( 'ss_booking' !== get_post_type( $id ) || ! current_user_can( 'edit_post', $id ) ) {
			wp_die( esc_html__( 'You cannot change that booking.', 'store-studio' ) );
		}
		update_post_meta( $id, '_ss_status', $to );
		$sent = $this->tell_customer( self::meta( $id ) );
		wp_safe_redirect( add_query_arg( 'ss_note', $sent ? 'sent' : 'unsent', admin_url( self::MENU ) ) );
		exit;
	}

	public function notices() {
		$screen = get_current_screen();
		if ( ! $screen || ! in_array( $screen->post_type, array( 'ss_booking', 'ss_signup' ), true ) ) {
			return;
		}
		$notes = array(
			'sent'     => array( 'success', __( 'Saved, and we emailed the customer.', 'store-studio' ) ),
			'unsent'   => array( 'warning', __( 'Saved, but the email could not be sent. Check Bookings, Settings.', 'store-studio' ) ),
			'saved'    => array( 'success', __( 'Settings saved.', 'store-studio' ) ),
			'tested'   => array( 'success', __( 'WordPress handed the test email to your server. If it does not arrive in a few minutes, look in spam, then set up an SMTP plugin.', 'store-studio' ) ),
			'untested' => array( 'error', __( 'The test email could not be sent.', 'store-studio' ) . ' ' . get_transient( 'ss_mail_error' ) ),
		);
		$note  = isset( $_GET['ss_note'] ) ? sanitize_key( $_GET['ss_note'] ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		if ( isset( $notes[ $note ] ) ) {
			echo '<div class="notice notice-' . esc_attr( $notes[ $note ][0] ) . ' is-dismissible"><p>' . esc_html( $notes[ $note ][1] ) . '</p></div>';
		}
		if ( 'edit' === $screen->base && current_user_can( 'export' ) ) {
			echo '<div class="notice notice-info"><p>' . esc_html( 'ss_signup' === $screen->post_type ? __( 'Everyone who used a sign-up form on your store.', 'store-studio' ) : __( 'Requests from your booking block. Confirm or decline to email the customer.', 'store-studio' ) ) . ' <a href="' . esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=ss_export&type=' . $screen->post_type ), 'ss_export' ) ) . '">' . esc_html__( 'Download as a spreadsheet (CSV)', 'store-studio' ) . '</a></p></div>';
		}
	}

	public function export() {
		check_admin_referer( 'ss_export' );
		if ( ! current_user_can( 'export' ) ) {
			wp_die( esc_html__( 'You cannot download this.', 'store-studio' ) );
		}
		$type = isset( $_GET['type'] ) && 'ss_booking' === $_GET['type'] ? 'ss_booking' : 'ss_signup';
		nocache_headers();
		header( 'Content-Type: text/csv; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="' . ( 'ss_booking' === $type ? 'bookings' : 'email-sign-ups' ) . '-' . wp_date( 'Y-m-d' ) . '.csv"' );
		$out = fopen( 'php://output', 'w' );
		$put = function ( $row ) use ( $out ) {
			// A leading quote stops spreadsheets from running text as a formula.
			fputcsv( $out, array_map( function ( $v ) { return preg_match( '/^[=+\-@\t\r]/', (string) $v ) ? "'" . $v : $v; }, $row ), ',', '"', '\\' );
		};
		$put( 'ss_booking' === $type ? array( 'Received', 'Name', 'Email', 'Phone', 'What for', 'Date', 'Time', 'People', 'Note', 'Status' ) : array( 'Email Address', 'Signed up' ) );
		foreach ( get_posts( array( 'post_type' => $type, 'post_status' => 'private', 'numberposts' => -1 ) ) as $post ) {
			if ( 'ss_signup' === $type ) {
				$put( array( $post->post_title, $post->post_date ) );
				continue;
			}
			$b = self::meta( $post->ID );
			$put( array( $post->post_date, $b['name'], $b['email'], $b['phone'], $b['service'], $b['date'], $b['time'], $b['guests'], $b['message'], $b['status'] ) );
		}
		fclose( $out ); // phpcs:ignore WordPress.WP.AlternativeFunctions
		exit;
	}

	public function save_settings() {
		check_admin_referer( 'ss_mail_settings' );
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You cannot change these settings.', 'store-studio' ) );
		}
		$in  = wp_unslash( $_POST );
		$s   = self::settings();
		$to  = sanitize_email( isset( $in['to'] ) ? $in['to'] : '' );
		$new = array(
			'to'   => is_email( $to ) ? $to : $s['to'],
			'slot' => isset( $in['slot'] ) ? min( 999, absint( $in['slot'] ) ) : 0,
		);
		foreach ( array( 'from', 'welcome_subj' ) as $k ) {
			$new[ $k ] = sanitize_text_field( isset( $in[ $k ] ) ? $in[ $k ] : '' );
		}
		foreach ( array( 'received', 'confirmed', 'declined', 'welcome_text' ) as $k ) {
			$new[ $k ] = sanitize_textarea_field( isset( $in[ $k ] ) ? $in[ $k ] : '' );
		}
		foreach ( array( 'auto', 'welcome', 'tell_owner' ) as $k ) {
			$new[ $k ] = ! empty( $in[ $k ] );
		}
		if ( '' === $new['welcome_subj'] ) {
			unset( $new['welcome_subj'] );
		}
		update_option( self::OPTION, array_merge( $s, $new ) );
		wp_safe_redirect( admin_url( self::MENU . '&page=ss-mail&ss_note=saved' ) );
		exit;
	}

	public function send_test() {
		check_admin_referer( 'ss_mail_test' );
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You cannot do this.', 'store-studio' ) );
		}
		delete_transient( 'ss_mail_error' );
		$ok = self::mail( self::settings()['to'], __( 'Test email from your store', 'store-studio' ), __( 'If you can read this, your site can send email. Booking and order emails travel the same way.', 'store-studio' ) );
		wp_safe_redirect( admin_url( self::MENU . '&page=ss-mail&ss_note=' . ( $ok ? 'tested' : 'untested' ) ) );
		exit;
	}

	public function screen() {
		$s     = self::settings();
		$post  = esc_url( admin_url( 'admin-post.php' ) );
		$row   = function ( $label, $id, $field, $help = '' ) {
			echo '<tr><th scope="row"><label for="ss-' . esc_attr( $id ) . '">' . esc_html( $label ) . '</label></th><td>' . $field . ( $help ? '<p class="description">' . esc_html( $help ) . '</p>' : '' ) . '</td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput
		};
		$line  = function ( $id, $type = 'text' ) use ( $s ) {
			return '<input class="regular-text" id="ss-' . $id . '" name="' . $id . '" type="' . $type . '" value="' . esc_attr( $s[ $id ] ) . '">';
		};
		$area  = function ( $id ) use ( $s ) {
			return '<textarea class="large-text" rows="4" id="ss-' . $id . '" name="' . $id . '">' . esc_textarea( $s[ $id ] ) . '</textarea>';
		};
		$check = function ( $id, $text ) use ( $s ) {
			return '<label><input type="checkbox" id="ss-' . $id . '" name="' . $id . '" value="1"' . checked( $s[ $id ], true, false ) . '> ' . esc_html( $text ) . '</label>';
		};
		echo '<div class="wrap"><h1>' . esc_html__( 'Booking and email settings', 'store-studio' ) . '</h1><form method="post" action="' . $post . '"><input type="hidden" name="action" value="ss_mail_settings">'; // phpcs:ignore WordPress.Security.EscapeOutput
		wp_nonce_field( 'ss_mail_settings' );
		echo '<table class="form-table" role="presentation">';
		$row( __( 'Send notices to', 'store-studio' ), 'to', $line( 'to', 'email' ), __( 'Booking requests arrive here, and customers reply to this address.', 'store-studio' ) );
		$row( __( 'Sender name', 'store-studio' ), 'from', $line( 'from' ), __( 'Left empty, we use your site title.', 'store-studio' ) );
		echo '</table><h2>' . esc_html__( 'Bookings', 'store-studio' ) . '</h2><table class="form-table" role="presentation">';
		$row( __( 'Confirming', 'store-studio' ), 'auto', $check( 'auto', __( 'Confirm every booking straight away', 'store-studio' ) ), __( 'Off: you confirm each one from the Bookings list.', 'store-studio' ) );
		$row( __( 'Bookings per time', 'store-studio' ), 'slot', '<input class="small-text" id="ss-slot" name="slot" type="number" min="0" max="999" value="' . esc_attr( $s['slot'] ) . '">', __( 'How many can share one date and time. 0 means no limit.', 'store-studio' ) );
		$row( __( 'Request received email', 'store-studio' ), 'received', $area( 'received' ), __( 'The booking details are added underneath each email for you.', 'store-studio' ) );
		$row( __( 'Confirmed email', 'store-studio' ), 'confirmed', $area( 'confirmed' ) );
		$row( __( 'Declined email', 'store-studio' ), 'declined', $area( 'declined' ) );
		echo '</table><h2>' . esc_html__( 'Email sign-ups', 'store-studio' ) . '</h2><table class="form-table" role="presentation">';
		$row( __( 'Welcome email', 'store-studio' ), 'welcome', $check( 'welcome', __( 'Send one to each new sign-up', 'store-studio' ) ) );
		$row( __( 'Welcome subject', 'store-studio' ), 'welcome_subj', $line( 'welcome_subj' ) );
		$row( __( 'Welcome text', 'store-studio' ), 'welcome_text', $area( 'welcome_text' ), __( 'An unsubscribe link is added for you.', 'store-studio' ) );
		$row( __( 'Tell me', 'store-studio' ), 'tell_owner', $check( 'tell_owner', __( 'Email me when someone signs up', 'store-studio' ) ) );
		echo '</table>';
		submit_button( __( 'Save settings', 'store-studio' ) );
		echo '</form><h2>' . esc_html__( 'Check that email works', 'store-studio' ) . '</h2><p>' . esc_html( sprintf( /* translators: %s: email address */ __( 'Sends one email to %s.', 'store-studio' ), $s['to'] ) ) . '</p><form method="post" action="' . $post . '"><input type="hidden" name="action" value="ss_mail_test">'; // phpcs:ignore WordPress.Security.EscapeOutput
		wp_nonce_field( 'ss_mail_test' );
		echo '<button class="button">' . esc_html__( 'Send a test email', 'store-studio' ) . '</button></form></div>';
	}

	/* ------------------------------------------------------------- privacy */

	private static function records( $email ) {
		return array_merge(
			get_posts( array( 'post_type' => 'ss_signup', 'title' => $email, 'post_status' => 'private', 'numberposts' => -1 ) ),
			get_posts( array( 'post_type' => 'ss_booking', 'post_status' => 'private', 'numberposts' => -1, 'meta_key' => '_ss_email', 'meta_value' => $email ) ) // phpcs:ignore WordPress.DB.SlowDBQuery
		);
	}

	public function privacy_exporter( $list ) {
		$list['store-studio'] = array(
			'exporter_friendly_name' => __( 'Bookings and sign-ups', 'store-studio' ),
			'callback'               => function ( $email ) {
				$out = array();
				foreach ( self::records( $email ) as $post ) {
					$data = array( array( 'name' => __( 'Received', 'store-studio' ), 'value' => $post->post_date ) );
					foreach ( 'ss_booking' === $post->post_type ? self::rows( self::meta( $post->ID ) ) : array() as $k => $v ) {
						$data[] = array( 'name' => $k, 'value' => $v );
					}
					$out[] = array( 'group_id' => $post->post_type, 'group_label' => get_post_type_object( $post->post_type )->label, 'item_id' => $post->post_type . '-' . $post->ID, 'data' => $data );
				}
				return array( 'data' => $out, 'done' => true );
			},
		);
		return $list;
	}

	public function privacy_eraser( $list ) {
		$list['store-studio'] = array(
			'eraser_friendly_name' => __( 'Bookings and sign-ups', 'store-studio' ),
			'callback'             => function ( $email ) {
				$found = self::records( $email );
				foreach ( $found as $post ) {
					wp_delete_post( $post->ID, true );
				}
				return array( 'items_removed' => count( $found ), 'items_retained' => 0, 'messages' => array(), 'done' => true );
			},
		);
		return $list;
	}
}
