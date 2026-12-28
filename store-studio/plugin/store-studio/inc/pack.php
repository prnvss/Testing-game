<?php
/** Turns one design into the zip a buyer receives. */

defined( 'ABSPATH' ) || exit;

class Store_Studio_Pack {
	private $core;

	public function __construct( Store_Studio_Core $core ) {
		$this->core = $core;
	}

	public static function quick_steps() {
		return array(
			__( 'Unzip the download on your computer and open START-HERE.html. It walks through every step.', 'store-studio' ),
			__( 'In your WordPress admin, go to Appearance, Themes, Add New Theme, Upload Theme and choose the theme zip from inside the folder.', 'store-studio' ),
			__( 'Activate it. The setup screen opens and takes you through WooCommerce, products and payments.', 'store-studio' ),
		);
	}

	/** @return array{file:string,name:string}|WP_Error */
	public function build( $design ) {
		if ( ! class_exists( 'ZipArchive' ) ) {
			return new WP_Error( 'zip', __( 'This server needs the PHP zip extension to build downloads.', 'store-studio' ) );
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		if ( ! empty( $design['library'] ) ) {
			return $this->wrap_library( $design['library'] );
		}
		$name  = trim( preg_replace( '/[^\p{L}\p{N} &\'-]+/u', ' ', $design['name'] ) );
		$name  = '' !== $name ? $name : 'My store';
		$slug  = sanitize_title( remove_accents( $name ) );
		$slug  = ( preg_match( '/^[a-z0-9-]+$/', $slug ) ? substr( $slug, 0, 40 ) : 'my' ) . '-store';
		$files = array();

		// Photos embedded in the design, or uploaded to this site, travel as files.
		$n      = 0;
		$design = $this->map_images(
			$design,
			function ( $ref ) use ( &$files, &$n ) {
				$image = 0 === strpos( $ref, 'data:' ) ? Store_Studio_Core::decode_image( $ref ) : $this->local_upload( $ref );
				if ( ! $image ) {
					return 0 === strpos( $ref, 'data:' ) ? '' : $ref;
				}
				$file = 'photos/' . substr( md5( $image[0] ), 0, 12 ) . '.' . $image[1];
				if ( ! isset( $files[ $file ] ) ) {
					$files[ $file ] = $image[0];
				}
				return 'theme-file://' . $file;
			}
		);
		// These point at the seller's catalogue, not the buyer's.
		foreach ( $design['products'] as $i => $p ) {
			unset( $design['products'][ $i ]['wooId'], $design['products'][ $i ]['variations'], $design['products'][ $i ]['url'] );
		}
		$files['design.json'] = wp_json_encode( $design, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );

		$template = isset( $design['template'] ) && preg_match( '/^[a-z]+$/', $design['template'] ) ? $design['template'] : 'parade';
		$shot     = $this->core->dir . 'previews/' . $template . '.jpg';
		if ( is_readable( $shot ) ) {
			$files['screenshot.jpg'] = file_get_contents( $shot );
		}
		$from = STORE_STUDIO_DIR . 'theme/';
		foreach ( $this->tree( $from ) as $rel ) {
			$body = file_get_contents( $from . $rel );
			if ( 'style.css' === $rel ) {
				$body = strtr( $body, array( '{{NAME}}' => $name, '{{SLUG}}' => $slug, '{{VERSION}}' => STORE_STUDIO_VERSION ) );
			}
			$files[ $rel ] = $body;
		}
		foreach ( array( 'inc/core.php', 'inc/forms.php' ) as $rel ) {
			$files[ $rel ] = file_get_contents( STORE_STUDIO_DIR . $rel );
		}

		$inner = wp_tempnam( 'theme' );
		$zip   = new ZipArchive();
		if ( true !== $zip->open( $inner, ZipArchive::CREATE | ZipArchive::OVERWRITE ) ) {
			return new WP_Error( 'zip', __( 'The download could not be written. Please try again.', 'store-studio' ) );
		}
		foreach ( $files as $rel => $body ) {
			$zip->addFromString( $slug . '/' . $rel, $body );
		}
		foreach ( $this->tree( $this->core->dir ) as $rel ) {
			$zip->addFile( $this->core->dir . $rel, $slug . '/app/' . $rel );
		}
		$zip->close();

		$pack = $this->wrap( $inner, $name, $slug, STORE_STUDIO_DIR . 'guide.html' );
		wp_delete_file( $inner );
		return $pack;
	}

	/** Ready-made themes that ship with the plugin, as scripts/import_theme.py lists them. */
	public static function library() {
		$file = STORE_STUDIO_DIR . 'library/index.json';
		$list = is_readable( $file ) ? json_decode( file_get_contents( $file ), true ) : array();
		return is_array( $list ) ? $list : array();
	}

	/** @return array|null One theme from the library. */
	public static function library_theme( $slug ) {
		foreach ( self::library() as $t ) {
			if ( $slug === $t['slug'] && is_readable( STORE_STUDIO_DIR . 'library/' . $t['slug'] . '.zip' ) ) {
				return $t;
			}
		}
		return null;
	}

	private function wrap_library( $slug ) {
		$t = self::library_theme( $slug );
		if ( ! $t ) {
			return new WP_Error( 'gone', __( 'This theme is no longer available. Please contact us.', 'store-studio' ) );
		}
		return $this->wrap( STORE_STUDIO_DIR . 'library/' . $t['slug'] . '.zip', $t['name'], $t['slug'], STORE_STUDIO_DIR . 'library/guide.html' );
	}

	/** Puts a theme zip in a folder with its guide and the pictures that guide uses. */
	private function wrap( $theme, $name, $slug, $guide_file ) {
		$guide = file_get_contents( $guide_file );
		$guide = strtr( $guide, array( '{{NAME}}' => esc_html( $name ), '{{ZIP}}' => esc_html( $slug . '.zip' ) ) );
		$outer = wp_tempnam( 'pack' );
		$zip   = new ZipArchive();
		if ( true !== $zip->open( $outer, ZipArchive::CREATE | ZipArchive::OVERWRITE ) ) {
			return new WP_Error( 'zip', __( 'The download could not be written. Please try again.', 'store-studio' ) );
		}
		$zip->addFromString( $slug . '-pack/START-HERE.html', $guide );
		foreach ( $this->tree( STORE_STUDIO_DIR . 'guide/' ) as $rel ) {
			if ( false !== strpos( $guide, 'guide/' . $rel ) ) {
				$zip->addFile( STORE_STUDIO_DIR . 'guide/' . $rel, $slug . '-pack/guide/' . $rel );
			}
		}
		$zip->addFile( $theme, $slug . '-pack/' . $slug . '.zip' );
		$zip->close();
		return array( 'file' => $outer, 'name' => $slug . '-pack.zip' );
	}

	/** Runs $fn over every string that is an image reference. */
	private function map_images( $v, $fn ) {
		if ( is_array( $v ) ) {
			foreach ( $v as $k => $x ) {
				$v[ $k ] = $this->map_images( $x, $fn );
			}
			return $v;
		}
		return is_string( $v ) && ( 0 === strpos( $v, 'data:' ) || 0 === strpos( $v, 'http' ) ) ? $fn( $v ) : $v;
	}

	private function local_upload( $url ) {
		$up = wp_get_upload_dir();
		if ( 0 !== strpos( $url, $up['baseurl'] . '/' ) ) {
			return null;
		}
		$path = realpath( $up['basedir'] . rawurldecode( substr( $url, strlen( $up['baseurl'] ) ) ) );
		$ext  = $path ? strtolower( pathinfo( $path, PATHINFO_EXTENSION ) ) : '';
		if ( ! $path || 0 !== strpos( $path, realpath( $up['basedir'] ) . DIRECTORY_SEPARATOR ) || ! in_array( $ext, array( 'jpg', 'jpeg', 'png', 'webp', 'gif' ), true ) ) {
			return null;
		}
		return array( file_get_contents( $path ), $ext );
	}

	private function tree( $dir ) {
		$out = array();
		$it  = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $dir, FilesystemIterator::SKIP_DOTS ) );
		foreach ( $it as $f ) {
			$out[] = str_replace( '\\', '/', substr( $f->getPathname(), strlen( $dir ) ) );
		}
		sort( $out );
		return $out;
	}
}
