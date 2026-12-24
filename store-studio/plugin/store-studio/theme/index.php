<?php
defined( 'ABSPATH' ) || exit;
get_header();
if ( ! have_posts() ) {
	echo '<h1>' . esc_html__( 'That page is not here.', 'store-studio' ) . '</h1>';
}
while ( have_posts() ) {
	the_post();
	echo '<article>';
	if ( is_singular() ) {
		the_title( '<h1>', '</h1>' );
		the_content();
		wp_link_pages();
		if ( comments_open() ) {
			comments_template();
		}
	} else {
		the_title( '<h2><a href="' . esc_url( get_permalink() ) . '">', '</a></h2>' );
		the_excerpt();
	}
	echo '</article>';
}
the_posts_pagination();
get_footer();
