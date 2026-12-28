<?php
/** A bag and shoe shop. Woostify comes without starter pages, so these are ours. */

defined( 'ABSPATH' ) || exit;

return array(
	'needs_woo' => true,
	'pages'     => array(
		'home'    => array(
			'title'   => 'Home',
			'content' => tjps_beside( 'photo:bag-terracotta', 'A tan leather shoulder bag on a plinth', tjps_h( 'Leather bags, made to be carried for years', 1 ) . tjps_p( 'Cut and stitched in small runs. Free repairs for as long as you own it.' ) . tjps_link( 'Shop the collection', '/shop/' ), true )
				. tjps_gap()
				. tjps_h( 'New in' ) . tjps_shop( '[products limit="4" columns="4" orderby="date" order="desc"]' )
				. tjps_gap()
				. tjps_columns( array( tjps_image( 'photo:tote-blue', 'A woman holding a pale blue bag' ) . tjps_h( 'Bags', 3 ), tjps_image( 'photo:boots-tan', 'Black heeled boots' ) . tjps_h( 'Shoes', 3 ), tjps_image( 'photo:rack-coats', 'A rail of jackets by a window' ) . tjps_h( 'Clothing', 3 ) ) )
				. tjps_gap()
				. tjps_h( 'Everything' ) . tjps_shop( '[products limit="8" columns="4" orderby="title"]' )
				. tjps_gap()
				. tjps_beside( 'photo:totes-pair', 'Two leather totes, one black and one brown', tjps_h( 'One bag, looked after' ) . tjps_p( 'Leather marks and softens with use. Send yours back when it needs a stitch and we will mend it.' ) . tjps_link( 'About us', '/about/' ) )
				. tjps_gap(),
		),
		'about'   => array( 'title' => 'About', 'content' => tjps_beside( 'photo:rack-coats', 'A rail of jackets by a window', tjps_h( 'A small shop with a workbench at the back' ) . tjps_p( 'We design, cut and mend in the same building. Replace this page with your own story: who you are, where you work and why people come back.' ) ) . tjps_gap() ),
		'contact' => array( 'title' => 'Contact', 'content' => tjps_columns( array( tjps_h( 'Visit', 3 ) . tjps_p( '12 Sample Street, Your City' ), tjps_h( 'Hours', 3 ) . tjps_p( 'Tuesday to Saturday, 10am to 5pm' ), tjps_h( 'Email', 3 ) . tjps_p( 'hello@example.com' ) ) ) ),
		'blog'    => array( 'title' => 'Journal' ),
	),
	'menu'      => array( 'home', 'about', 'blog', 'contact' ),
	'places'    => array( 'primary', 'mobile' ),
	'mods'      => array(),
	'posts'     => array(
		array( 'How to care for leather', 'Wipe it with a soft dry cloth, keep it out of the sun and feed it twice a year. Replace this post with your own.', 'photo:bag-tan' ),
		array( 'What fits in a day bag', 'A water bottle, a book, a charger and a jumper. We checked. Replace this post with your own.', 'photo:dress-white' ),
		array( 'Heels you can walk in', 'Look for a wide base and a padded insole. Replace this post with your own.', 'photo:heels-black' ),
	),
	'products'  => array(
		array( 'Day bag in tan', 320, 'Bags', 'Full-grain leather with a zip top.', 'photo:bag-tan' ),
		array( 'Terracotta shoulder bag', 280, 'Bags', 'A long strap and one deep pocket.', 'photo:bag-terracotta' ),
		array( 'Croc-effect clutch', 210, 'Bags', 'Pressed leather with a chain strap.', 'photo:bag-red' ),
		array( 'Charcoal tote', 340, 'Bags', 'Stands up by itself. Fits a laptop.', 'photo:bag-charcoal' ),
		array( 'Pair of totes', 560, 'Bags', 'One black and one brown.', 'photo:totes-pair' ),
		array( 'Platform ankle boots', 260, 'Shoes', 'A block heel and a side zip.', 'photo:boots-tan' ),
		array( 'Black court heels', 190, 'Shoes', 'Patent leather with a 9 cm heel.', 'photo:heels-black' ),
		array( 'Hexagon sunglasses', 140, 'Accessories', 'Smoke lenses in a thin metal frame.', 'photo:sunnies-hex' ),
	),
);
