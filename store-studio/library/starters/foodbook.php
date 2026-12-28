<?php
/** A neighbourhood restaurant. Foodbook's own demo needs a separate paid plugin, so these pages are ours. */

defined( 'ABSPATH' ) || exit;

$wide = array( '_wp_page_template' => 'template-builder.php', '_foodbook_page_header' => '1' );

return array(
	'needs_woo' => true,
	'links'     => array( array( 'themes.php?page=tgmpa-install-plugins', 'admin-plugins', 'Add-ons', 'Optional: theme options and Elementor blocks' ) ),
	'pages'     => array(
		'home'    => array(
			'title'   => 'Home',
			'content' => tjps_cover( 'photo:sup-room', tjps_h( 'Dinner, cooked slowly', 1, true ) . tjps_p( 'A small dining room with a short menu that changes each month.', true ) . tjps_link( 'Order now', '/shop/', true ) )
				. tjps_box( tjps_gap()
				. tjps_h( 'Mains', 2, true ) . tjps_shop( '[products limit="4" columns="4" category="mains"]' )
				. tjps_gap( 40 )
				. tjps_beside( 'photo:sup-pass', 'A chef finishing a plate at the pass', tjps_h( 'From the pass to your table' ) . tjps_p( 'We buy from four farms, bake our own bread and make pasta every morning. Collect your order, or eat in.' ) . tjps_link( 'About us', '/about/' ) )
				. tjps_gap()
				. tjps_h( 'Pasta and pizza', 2, true ) . tjps_shop( '[products limit="4" columns="4" category="pasta-and-pizza"]' )
				. tjps_gap( 40 )
				. tjps_columns( array( tjps_image( 'photo:sup-bread', 'Sourdough loaves on a rack', '1/1' ), tjps_image( 'photo:sup-wine', 'Red wine being poured', '1/1' ), tjps_image( 'photo:sup-cocoa', 'Tiramisu dusted with cocoa', '1/1' ) ) )
				. tjps_gap() ),
			'meta'    => array( '_wp_page_template' => 'template-builder.php' ),
		),
		'about'   => array( 'title' => 'About', 'meta' => $wide, 'content' => tjps_box( tjps_gap() . tjps_beside( 'photo:sup-table', 'A table laid with white plates and glasses', tjps_h( 'Thirty seats and one long table' ) . tjps_p( 'Replace this page with your own story: who cooks, where your food comes from and what people should order first.' ) ) . tjps_gap() ) ),
		'contact' => array( 'title' => 'Contact', 'meta' => $wide, 'content' => tjps_box( tjps_gap() . tjps_columns( array( tjps_h( 'Find us', 3 ) . tjps_p( '12 Sample Street, Your City' ), tjps_h( 'Hours', 3 ) . tjps_p( 'Wednesday to Sunday, 5pm to 10pm' ), tjps_h( 'Email', 3 ) . tjps_p( 'hello@example.com' ) ) ) . tjps_gap() ) ),
		'blog'    => array( 'title' => 'News' ),
	),
	'menu'      => array( 'home', 'about', 'blog', 'contact' ),
	'places'    => array( 'primary-menu', 'mobile-menu' ),
	'mods'      => array(),
	'posts'     => array(
		array( 'The new menu is on', 'Clams are back, and so is the short rib. Replace this post with your own.', 'photo:sup-clams' ),
		array( 'How we make our bread', 'Flour, water, salt and two days. Replace this post with your own.', 'photo:sup-bread' ),
		array( 'Rolling pasta by hand', 'We start at seven every morning. Replace this post with your own.', 'photo:sup-ravioli' ),
	),
	'products'  => array(
		array( 'Rib eye on the bone', 46, 'Mains', 'Grilled over charcoal, with salad leaves.', 'photo:sup-steak' ),
		array( 'Clams with chickpeas', 31, 'Mains', 'White wine, garlic and parsley.', 'photo:sup-clams' ),
		array( 'Pork chop, white sauce', 34, 'Mains', 'Brined for a day, then roasted.', 'photo:sup-chop' ),
		array( 'Plate of the day', 27, 'Mains', 'Ask what came in this morning.', 'photo:sup-plate' ),
		array( 'Trofie with tomato', 24, 'Pasta and pizza', 'Rolled by hand, with basil.', 'photo:sup-pasta' ),
		array( 'Ravioli with ricotta', 26, 'Pasta and pizza', 'Brown butter and sage.', 'photo:sup-ravioli' ),
		array( 'Olive and mushroom pizza', 22, 'Pasta and pizza', 'Two-day dough, baked hot.', 'photo:pizza-olive' ),
		array( 'Tiramisu', 14, 'Puddings', 'Made this morning.', 'photo:sup-cocoa' ),
	),
);
