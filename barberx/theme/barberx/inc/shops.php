<?php // The two shop cards, used on the home page and on Locations. ?>
<div class="shopcards"><?php foreach (bx_get('shops') as $i => $s) : ?>
  <article class="shop rise"><div class="top"><h3><?php echo esc_html($s['name']); ?></h3><p><?php echo esc_html($s['address']); ?><br><?php echo esc_html($s['where']); ?></p></div>
    <?php if (bx_get('checked')) { echo '<dl>'; foreach (bx_hours_text($s) as $h) echo '<div><dt>' . esc_html($h[0]) . '</dt><dd>' . esc_html($h[1]) . '</dd></div>'; echo '</dl>'; } ?>
    <p class="next" data-next="<?php echo esc_attr($s['id']); ?>" hidden><span>Next free chair</span><b></b></p>
    <div class="acts"><?php if (bx_ready()) echo bx_book_link('Book here', ['shop' => $s['id']]); ?><a class="btn line" href="<?php echo esc_attr(bx_tel($s['phone'])); ?>"><?php echo esc_html($s['phone']); ?></a></div>
    <div class="map"><?php echo bx_img($i % 2 ? 'chair' : 'shopfront', 'Inside Barber X'); ?><div><?php if ($s['embed'] ?? '') echo '<button type="button" class="chip" data-map="' . esc_url($s['embed']) . '" data-title="Map of Barber X ' . esc_attr($s['name']) . '">Show map</button>'; if ($s['map']) echo '<a class="chip" href="' . esc_url($s['map']) . '" target="_blank" rel="noopener">Open in Maps</a>'; ?></div></div>
  </article><?php endforeach; ?></div>
