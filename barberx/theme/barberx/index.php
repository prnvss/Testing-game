<?php get_header(); get_template_part('inc/title', null, ['t' => is_404() ? 'Not here' : (is_singular() ? get_the_title() : 'News')]); ?>
<section class="sheet bone prose"><div class="in wrap"><?php if (is_404()) echo '<p>We could not find that page. Try the <a href="' . esc_url(home_url('/')) . '">home page</a>.</p>'; while (have_posts()) { the_post(); if (!is_singular()) echo '<h2><a href="' . esc_url(get_permalink()) . '">' . esc_html(get_the_title()) . '</a></h2>'; the_content(); } ?></div></section>
<?php get_footer(); ?>
