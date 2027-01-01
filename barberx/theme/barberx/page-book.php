<?php get_header(); get_template_part('inc/title', null, ['t' => 'Book']); ?>
<section class="sheet bone bookpage"><div class="in wrap"><div class="bk-slot" data-inline></div><noscript><p>Online booking needs JavaScript. Please call us instead.</p></noscript><?php if (!bx_ready()) foreach (bx_get('shops') as $s) echo '<p>' . esc_html($s['name']) . ': <a href="' . esc_attr(bx_tel($s['phone'])) . '">' . esc_html($s['phone']) . '</a></p>'; ?></div></section>
<?php get_footer(); ?>
