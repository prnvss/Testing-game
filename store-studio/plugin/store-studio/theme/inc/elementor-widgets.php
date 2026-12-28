<?php
/** Loaded only when Elementor asks for widgets. */

defined( 'ABSPATH' ) || exit;

use Elementor\Controls_Manager;
use Elementor\Repeater;
use Elementor\Widget_Base;

abstract class Store_Studio_El extends Widget_Base {
	const TYPE = '';

	private static function def_of( $type ) {
		foreach ( store_studio_theme_schema()['sections'] as $def ) {
			if ( $def['type'] === $type ) {
				return $def;
			}
		}
		return array( 'type' => $type, 'label' => $type, 'hint' => '', 'styles' => array(), 'fields' => array(), 'defaults' => array() );
	}
	private function def() {
		return self::def_of( static::TYPE );
	}

	public function get_name() {
		return 'store-' . static::TYPE;
	}
	public function get_title() {
		return $this->def()['label'];
	}
	public function get_icon() {
		$icons = array( 'announcement' => 'eicon-alert', 'header' => 'eicon-header', 'hero' => 'eicon-banner', 'products' => 'eicon-products', 'tiles' => 'eicon-gallery-grid', 'media' => 'eicon-slides', 'bento' => 'eicon-inner-section', 'journal' => 'eicon-posts-grid', 'logos' => 'eicon-logo', 'perks' => 'eicon-check-circle-o', 'statement' => 'eicon-t-letter', 'newsletter' => 'eicon-email-field', 'footer' => 'eicon-footer', 'hotspots' => 'eicon-image-hotspot', 'divider' => 'eicon-divider-shape', 'stats' => 'eicon-counter', 'quotes' => 'eicon-testimonial', 'faq' => 'eicon-accordion', 'booking' => 'eicon-calendar', 'pricing' => 'eicon-price-table' );
		return isset( $icons[ static::TYPE ] ) ? $icons[ static::TYPE ] : 'eicon-cart';
	}
	public function get_categories() {
		return array( 'store-studio' );
	}
	public function get_keywords() {
		return array( 'store', 'shop', static::TYPE );
	}
	public function get_script_depends() {
		return array( 'store-blocks' );
	}
	public function get_style_depends() {
		return array();
	}

	/** Places a link can go. Anything else is typed into the address box. */
	private static function places() {
		static $list;
		if ( ! $list ) {
			$list = array( 'home' => 'Home page', 'shop' => 'All products' );
			$d    = store_studio_theme_design();
			foreach ( array_unique( array_filter( wp_list_pluck( $d['products'], 'category' ) ) ) as $c ) {
				$list[ 'shop:' . $c ] = 'Category: ' . $c;
			}
			foreach ( $d['products'] as $p ) {
				$list[ 'product:' . $p['id'] ] = 'Product: ' . $p['name'];
			}
			$list['custom'] = 'Another address';
		}
		return $list;
	}

	private function add_field( $to, $f, $default ) {
		$core  = store_studio_theme_core();
		$id    = 'f_' . $f['key'];
		$value = store_studio_theme_el_value( $f, $default, $core );
		$args  = array( 'label' => $f['label'], 'default' => $value );
		if ( ! empty( $f['only'] ) ) {
			$args['condition'] = array( 'variant' => $f['only'] );
		}
		$types = array( 'long' => Controls_Manager::TEXTAREA, 'image' => Controls_Manager::MEDIA, 'toggle' => Controls_Manager::SWITCHER, 'number' => Controls_Manager::NUMBER, 'color' => Controls_Manager::COLOR );
		$args['type'] = isset( $types[ $f['kind'] ] ) ? $types[ $f['kind'] ] : Controls_Manager::TEXT;
		if ( in_array( $f['kind'], array( 'text', 'long' ), true ) ) {
			$args['label_block'] = true;
		}
		if ( 'choice' === $f['kind'] ) {
			$args['type']    = Controls_Manager::SELECT;
			$args['options'] = array_column( $f['choices'], 1, 0 );
			$args['default'] = isset( $args['options'][ $value ] ) ? $value : $f['choices'][0][0];
		} elseif ( 'category' === $f['kind'] ) {
			$cats            = array_values( array_unique( array_filter( wp_list_pluck( store_studio_theme_design()['products'], 'category' ) ) ) );
			$args['type']    = Controls_Manager::SELECT;
			$args['options'] = array( '' => 'Everything' ) + array_combine( $cats, $cats );
		} elseif ( 'link' === $f['kind'] ) {
			$args['type']        = Controls_Manager::SELECT2;
			$args['label_block'] = true;
			$args['options']     = self::places();
			if ( '' !== $value && ! isset( $args['options'][ $value ] ) ) {
				$args['options'][ $value ] = $value;
			}
		} elseif ( 'list' === $f['kind'] ) {
			$rows = new Repeater();
			foreach ( $f['item'] as $item ) {
				$this->add_field( $rows, $item, 'link' === $item['kind'] ? 'shop' : '' );
			}
			$args['type']          = Controls_Manager::REPEATER;
			$args['fields']        = $rows->get_controls();
			$args['prevent_empty'] = false;
			$keys                  = array_column( $f['item'], 'key' );
			foreach ( array( 'title', 'label', 'text' ) as $k ) {
				if ( in_array( $k, $keys, true ) ) {
					$args['title_field'] = '{{{ f_' . $k . ' }}}';
					break;
				}
			}
		}
		$to->add_control( $id, $args );
		if ( 'link' === $f['kind'] ) {
			$to->add_control(
				$id . '_url',
				array(
					'label'       => 'Address',
					'type'        => Controls_Manager::TEXT,
					'placeholder' => 'https://',
					'label_block' => true,
					'condition'   => array( $id => 'custom' ) + ( isset( $args['condition'] ) ? $args['condition'] : array() ),
				)
			);
		}
	}

	protected function register_controls() {
		$def    = $this->def();
		$styles = array();
		foreach ( $def['styles'] as $s ) {
			if ( ! empty( $s['old'] ) ) {
				continue;
			}
			$styles[ $s['id'] ] = $s['label'] . ' (' . $s['family'] . ')';
		}
		$this->start_controls_section( 'content', array( 'label' => $def['label'] ) );
		$this->add_control( 'variant', array( 'label' => 'Style', 'type' => Controls_Manager::SELECT, 'label_block' => true, 'options' => $styles, 'default' => key( $styles ) ) );
		foreach ( $def['fields'] as $f ) {
			$this->add_field( $this, $f, isset( $def['defaults'][ $f['key'] ] ) ? $def['defaults'][ $f['key'] ] : '' );
		}
		$this->end_controls_section();
		$this->start_controls_section( 'look', array( 'label' => 'Look and motion', 'tab' => Controls_Manager::TAB_STYLE ) );
		$this->add_control( 'arrive', array( 'label' => 'How it arrives', 'type' => Controls_Manager::SELECT, 'options' => array_column( store_studio_theme_schema()['entrances'], 1, 0 ), 'default' => '' ) );
		$this->add_control( 'block_bg', array( 'label' => 'Background', 'type' => Controls_Manager::COLOR, 'alpha' => false ) );
		$this->add_control( 'block_fg', array( 'label' => 'Text', 'type' => Controls_Manager::COLOR, 'alpha' => false ) );
		$this->end_controls_section();
	}

	private function read_field( $f, $set ) {
		$v = isset( $set[ 'f_' . $f['key'] ] ) ? $set[ 'f_' . $f['key'] ] : '';
		switch ( $f['kind'] ) {
			case 'image':
				return is_array( $v ) && ! empty( $v['url'] ) ? $v['url'] : '';
			case 'toggle':
				return 'yes' === $v;
			case 'number':
				return (int) $v;
			case 'link':
				$url = isset( $set[ 'f_' . $f['key'] . '_url' ] ) ? $set[ 'f_' . $f['key'] . '_url' ] : '';
				return 'custom' === $v ? esc_url_raw( $url ) : (string) $v;
			case 'list':
				$rows = array();
				foreach ( is_array( $v ) ? $v : array() as $row ) {
					$item = array();
					foreach ( $f['item'] as $sub ) {
						$x                   = $this->read_field( $sub, $row );
						$item[ $sub['key'] ] = is_scalar( $x ) ? (string) $x : '';
					}
					$rows[] = $item;
				}
				return $rows;
			default:
				return is_scalar( $v ) ? (string) $v : '';
		}
	}

	protected function render() {
		$def     = $this->def();
		$set     = $this->get_settings_for_display();
		$section = array( 'id' => 'el' . $this->get_id(), 'type' => static::TYPE, 'variant' => $set['variant'], 'props' => array() );
		foreach ( $def['fields'] as $f ) {
			// Fields hidden for this style come back empty; leave those to the defaults.
			if ( empty( $f['only'] ) || in_array( $set['variant'], $f['only'], true ) ) {
				$section['props'][ $f['key'] ] = $this->read_field( $f, $set );
			}
		}
		foreach ( array( 'anim' => 'arrive', 'bg' => 'block_bg', 'fg' => 'block_fg' ) as $k => $from ) {
			if ( ! empty( $set[ $from ] ) ) {
				$section[ $k ] = $set[ $from ];
			}
		}
		if ( ! empty( $section['bg'] ) && empty( $section['fg'] ) ) {
			$section['fg'] = store_studio_theme_design()['look']['text'];
		}
		echo '<div class="ss-block" data-type="' . esc_attr( static::TYPE ) . '" data-block="' . esc_attr( wp_json_encode( $section ) ) . '">';
		foreach ( array( 'title' => 'hero' === static::TYPE ? 'h1' : 'h2', 'text' => 'p' ) as $k => $tag ) {
			if ( ! empty( $section['props'][ $k ] ) && is_string( $section['props'][ $k ] ) ) {
				echo "<$tag>" . esc_html( $section['props'][ $k ] ) . "</$tag>"; // phpcs:ignore WordPress.Security.EscapeOutput
			}
		}
		echo '</div>';
	}
}

final class Store_Studio_El_Announcement extends Store_Studio_El {
	const TYPE = 'announcement';
}
final class Store_Studio_El_Header extends Store_Studio_El {
	const TYPE = 'header';
}
final class Store_Studio_El_Hero extends Store_Studio_El {
	const TYPE = 'hero';
}
final class Store_Studio_El_Products extends Store_Studio_El {
	const TYPE = 'products';
}
final class Store_Studio_El_Tiles extends Store_Studio_El {
	const TYPE = 'tiles';
}
final class Store_Studio_El_Bento extends Store_Studio_El {
	const TYPE = 'bento';
}
final class Store_Studio_El_Media extends Store_Studio_El {
	const TYPE = 'media';
}
final class Store_Studio_El_Logos extends Store_Studio_El {
	const TYPE = 'logos';
}
final class Store_Studio_El_Statement extends Store_Studio_El {
	const TYPE = 'statement';
}
final class Store_Studio_El_Journal extends Store_Studio_El {
	const TYPE = 'journal';
}
final class Store_Studio_El_Perks extends Store_Studio_El {
	const TYPE = 'perks';
}
final class Store_Studio_El_Hotspots extends Store_Studio_El {
	const TYPE = 'hotspots';
}
final class Store_Studio_El_Divider extends Store_Studio_El {
	const TYPE = 'divider';
}
final class Store_Studio_El_Stats extends Store_Studio_El {
	const TYPE = 'stats';
}
final class Store_Studio_El_Quotes extends Store_Studio_El {
	const TYPE = 'quotes';
}
final class Store_Studio_El_Pricing extends Store_Studio_El {
	const TYPE = 'pricing';
}
final class Store_Studio_El_Faq extends Store_Studio_El {
	const TYPE = 'faq';
}
final class Store_Studio_El_Booking extends Store_Studio_El {
	const TYPE = 'booking';
}
final class Store_Studio_El_Newsletter extends Store_Studio_El {
	const TYPE = 'newsletter';
}
final class Store_Studio_El_Footer extends Store_Studio_El {
	const TYPE = 'footer';
}
