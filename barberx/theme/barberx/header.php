<!doctype html>
<html <?php language_attributes(); ?> class="no-js">
<head>
<meta charset="<?php bloginfo('charset'); ?>"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script>document.documentElement.className='js';try{document.documentElement.classList.add(sessionStorage.bxIn?'again':'first')}catch(e){}setTimeout(function(){if(!window.BXok)document.documentElement.className='no-js'},6000)</script>
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>><?php wp_body_open(); ?>
<a class="skip" href="#main">Skip to the page</a>
<div class="curtain" aria-hidden="true"><i></i><i></i><i></i><i></i><div class="mark"><svg viewBox="0 0 200 200"><path class="b1" d="M36 30 84 86M116 124l48 46"/><path class="b2" d="M164 30 36 170"/></svg><b>BARBER</b></div></div>
<?php $now = get_post_field('post_name', get_queried_object_id()); ?>
<header class="nav">
  <a class="home" href="<?php echo esc_url(home_url('/')); ?>" aria-label="Barber X, home"><?php echo bx_mascot(''); ?></a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="menu"><span class="sr">Menu</span><i></i><i></i></button>
  <nav id="menu" aria-label="Main"><?php foreach (['services' => 'Services', 'locations' => 'Locations', 'feedback' => 'Feedback'] as $k => $l) echo '<a href="' . esc_url(bx_page($k)) . '"' . ($now === $k ? ' aria-current="page"' : '') . ' data-nav="' . $k . '">' . $l . '</a>'; ?><i class="glide" aria-hidden="true"></i></nav>
  <?php echo bx_book_link('Book', [], 'btn book'); ?>
</header>
<canvas id="trail" aria-hidden="true"></canvas>
<main id="main">
