<?php defined( 'ABSPATH' ) || exit; ?>
<!doctype html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<header class="ss-top">
	<a class="ss-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php echo esc_html( store_studio_theme_design()['name'] ); ?></a>
	<a href="<?php echo esc_url( home_url( '/' ) ); ?>">Store</a>
	<?php if ( Store_Studio_Core::has_woo() ) : ?>
		<a href="<?php echo esc_url( wc_get_page_permalink( 'myaccount' ) ); ?>">Account</a>
		<a href="<?php echo esc_url( wc_get_cart_url() ); ?>">Cart</a>
	<?php endif; ?>
</header>
<main class="ss-main">
