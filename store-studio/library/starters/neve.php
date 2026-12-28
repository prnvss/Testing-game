<?php
/** Neve's own starter pages, with our photos, plus a small shop. */

defined( 'ABSPATH' ) || exit;

$neve  = ( new \Neve\Compatibility\Starter_Content() )->get();
$pages = array();
foreach ( $neve['posts'] as $key => $post ) {
	$pages[ $key ] = array(
		'title'   => 'portofolio' === $key ? 'Portfolio' : $post['post_title'],
		'content' => isset( $post['post_content'] ) ? $post['post_content'] : '',
		'meta'    => 'blog' === $key ? array() : array( 'neve_meta_disable_title' => 'on', 'neve_meta_enable_content_width' => 'on', 'neve_meta_content_width' => '100' ),
	);
}
$mods = $neve['theme_mods'];
unset( $mods['custom_logo'], $mods['nav_menu_locations'] );

return array(
	'pages'    => $pages,
	'menu'     => array( 'home', 'about', 'portofolio', 'blog', 'contact' ),
	'places'   => array( 'primary' ),
	'mods'     => $mods,
	'posts'    => array(
		array( 'How we plan a room', 'We start with the light. Before any furniture is chosen, we spend a morning in the room and note where the sun falls. Replace this post with your own.', 'photo:room-white' ),
		array( 'Choosing a chair you will keep', 'Sit in it for twenty minutes, not two. Look at the joints, then ask who can repair it. Replace this post with your own.', 'photo:iris-chair' ),
		array( 'A slower way to work', 'We take on a few projects at a time and finish each one before starting the next. Replace this post with your own.', 'photo:studio-plans' ),
	),
	'products' => array(
		array( 'Oak dining chair', 420, 'Furniture', 'Solid oak with a woven cord seat.', 'photo:iris-chair' ),
		array( 'Stoneware set', 180, 'Objects', 'Five pieces, each glazed by hand.', 'photo:iris-ceramic' ),
		array( 'Porcelain mug', 32, 'Objects', 'Holds 300 ml. Safe in the dishwasher.', 'photo:mug-plinth' ),
		array( 'Stone jar', 58, 'Objects', 'A lidded jar for the bathroom or kitchen.', 'photo:jar-stone' ),
	),
);
