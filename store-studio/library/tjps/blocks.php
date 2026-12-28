<?php
/** Short ways to write the block content of a starter page. */

defined( 'ABSPATH' ) || exit;

function tjps_p( $text, $center = false ) {
	return '<!-- wp:paragraph' . ( $center ? ' {"align":"center"}' : '' ) . ' --><p' . ( $center ? ' class="has-text-align-center"' : '' ) . '>' . $text . '</p><!-- /wp:paragraph -->';
}

function tjps_h( $text, $level = 2, $center = false ) {
	return '<!-- wp:heading {"level":' . $level . ( $center ? ',"textAlign":"center"' : '' ) . '} --><h' . $level . ' class="wp-block-heading' . ( $center ? ' has-text-align-center' : '' ) . '">' . $text . '</h' . $level . '><!-- /wp:heading -->';
}

function tjps_link( $text, $path, $center = false ) {
	return '<!-- wp:buttons' . ( $center ? ' {"layout":{"type":"flex","justifyContent":"center"}}' : '' ) . ' --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="' . esc_url( home_url( $path ) ) . '">' . $text . '</a></div><!-- /wp:button --></div><!-- /wp:buttons -->';
}

function tjps_gap( $px = 64 ) {
	return '<!-- wp:spacer {"height":"' . $px . 'px"} --><div style="height:' . $px . 'px" aria-hidden="true" class="wp-block-spacer"></div><!-- /wp:spacer -->';
}

/** A full-width photo with words over it. */
function tjps_cover( $photo, $inner, $height = 620, $dim = 40 ) {
	return '<!-- wp:cover {"url":"' . $photo . '","dimRatio":' . $dim . ',"overlayColor":"black","isUserOverlayColor":true,"minHeight":' . $height . ',"align":"full"} --><div class="wp-block-cover alignfull" style="min-height:' . $height . 'px"><span aria-hidden="true" class="wp-block-cover__background has-black-background-color has-background-dim-' . $dim . ' has-background-dim"></span><img class="wp-block-cover__image-background" alt="" src="' . $photo . '" data-object-fit="cover"/><div class="wp-block-cover__inner-container">' . $inner . '</div></div><!-- /wp:cover -->';
}

/** A photo beside words. */
function tjps_beside( $photo, $alt, $inner, $right = false ) {
	return '<!-- wp:media-text {' . ( $right ? '"mediaPosition":"right",' : '' ) . '"mediaType":"image","imageFill":false} --><div class="wp-block-media-text is-stacked-on-mobile' . ( $right ? ' has-media-on-the-right' : '' ) . '">' . ( $right ? '<div class="wp-block-media-text__content">' . $inner . '</div>' : '' ) . '<figure class="wp-block-media-text__media"><img src="' . $photo . '" alt="' . esc_attr( $alt ) . '"/></figure>' . ( $right ? '' : '<div class="wp-block-media-text__content">' . $inner . '</div>' ) . '</div><!-- /wp:media-text -->';
}

function tjps_columns( $columns ) {
	$out = '<!-- wp:columns --><div class="wp-block-columns">';
	foreach ( $columns as $c ) {
		$out .= '<!-- wp:column --><div class="wp-block-column">' . $c . '</div><!-- /wp:column -->';
	}
	return $out . '</div><!-- /wp:columns -->';
}

/** All photos in a row share one shape. */
function tjps_image( $photo, $alt, $ratio = '4/5' ) {
	return '<!-- wp:image {"aspectRatio":"' . $ratio . '","scale":"cover","sizeSlug":"full"} --><figure class="wp-block-image size-full"><img src="' . $photo . '" alt="' . esc_attr( $alt ) . '" style="aspect-ratio:' . $ratio . ';object-fit:cover"/></figure><!-- /wp:image -->';
}

function tjps_shop( $shortcode ) {
	return class_exists( 'WooCommerce' ) ? '<!-- wp:shortcode -->' . $shortcode . '<!-- /wp:shortcode -->' : '';
}

/** Keeps content in line with the theme's own page width, on themes that use the Bootstrap grid. */
function tjps_box( $inner ) {
	return '<!-- wp:group {"className":"container"} --><div class="wp-block-group container">' . $inner . '</div><!-- /wp:group -->';
}
