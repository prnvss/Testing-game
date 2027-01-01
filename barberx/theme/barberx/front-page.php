<?php get_header(); $cats = bx_get('cats'); $all = bx_services(); ?>
<section class="hero" aria-label="Barber X"><div class="stage">
  <div class="door"><?php echo bx_img('floor', 'Two rows of leather barber chairs on a glossy orange floor at Barber X', 'class="inside"', false); echo bx_img('doorway', 'The Barber X shopfront', 'class="outside"', false); ?><i class="shade"></i></div>
  <h1><span class="l1"><span><?php echo esc_html(bx_text('hero1')); ?></span></span> <span class="l2"><span><?php echo esc_html(bx_text('hero2')); ?></span></span></h1>
  <div class="lead"><p><?php echo esc_html(bx_text('intro')); ?></p><div class="acts"><?php echo bx_ready() ? bx_book_link('Book a chair') : ''; ?><a class="btn line" href="<?php echo esc_url(bx_page('services')); ?>">Services</a></div></div>
  <div class="sticker"><?php echo bx_mascot(); ?></div>
  <div class="inshop"><?php foreach (bx_get('shops') as $s) echo '<a class="ticket" href="' . esc_url(bx_page('book', ['shop' => $s['id']])) . '" data-book="' . esc_attr(wp_json_encode(['shop' => $s['id']])) . '"><small>' . esc_html($s['name']) . '</small><b data-next="' . esc_attr($s['id']) . '" data-plain>Book a chair</b></a>'; ?></div>
</div></section>

<section class="sheet bone services" id="services" data-cut="58,0 57,9 51,17 51,40 78,47 97,53 94,68 50,77 4,87 7,100"><div class="in wrap">
  <div class="headrow"><h2 class="big"><span class="mask"><span>Our services</span></span><?php echo bx_cross('spin'); ?></h2>
    <div class="tabs" role="tablist" aria-label="Kinds of service"><?php foreach ($cats as $i => $c) printf('<button type="button" role="tab" id="t-%1$s" aria-controls="p-%1$s" aria-selected="%2$s" tabindex="%3$d">%4$s</button>', esc_attr($c['id']), $i ? 'false' : 'true', $i ? -1 : 0, esc_html($c['tab'])); ?><i class="glide" aria-hidden="true"></i></div></div>
  <div class="tabrow"><div class="deck"><?php foreach ($cats as $i => $c) echo '<button type="button" class="ph" data-i="' . $i . '" tabindex="-1" aria-hidden="true">' . bx_img($c['img'], '') . '</button>'; ?></div>
    <div class="panels"><?php foreach ($cats as $i => $c) : ?><div role="tabpanel" id="p-<?php echo esc_attr($c['id']); ?>" aria-labelledby="t-<?php echo esc_attr($c['id']); ?>" <?php echo $i ? 'hidden' : ''; ?>><?php echo bx_duo($c['a'], $c['b'], 'h3'); ?><ul><?php foreach ($all as $s) if ($s['cat'] === $c['id']) echo '<li>' . bx_cross() . '<span>' . esc_html($s['name']) . '</span><small>' . (int) $s['mins'] . ' min' . (bx_price($s) ? ', ' . esc_html(bx_price($s)) : '') . '</small></li>'; ?></ul><?php echo bx_ready() ? bx_book_link('Book ' . strtolower($c['tab']), ['cat' => $c['id']]) : ''; ?></div><?php endforeach; ?></div></div>
</div>
  <div class="in menu"><div class="wrap"><h2 class="mid">On the menu</h2><i class="grow"></i></div>
  <?php foreach (array_chunk($all, max(1, (int) ceil(count($all) / 2)), true) as $r => $row) : ?><div class="rail" data-dir="<?php echo $r ? 1 : -1; ?>" tabindex="0" role="group" aria-label="Services, <?php echo $r ? 'second' : 'first'; ?> row"><div class="track"><?php foreach ($row as $i => $s) : ?>
    <article class="svc"><div class="ph"><?php echo bx_img($s['img'], ''); ?></div><div class="tx"><small><?php echo esc_html(array_column($cats, 'tab', 'id')[$s['cat']] ?? ''); ?><b><?php echo (int) $s['mins']; ?> min<?php echo bx_price($s) ? ', ' . esc_html(bx_price($s)) : ''; ?></b></small><h3><?php echo esc_html($s['name']); ?></h3><p><?php echo esc_html($s['text']); ?></p><?php echo bx_ready() ? bx_book_link('Book', ['service' => $s['id']], 'btn small') : ''; ?></div></article><?php endforeach; ?></div></div><?php endforeach; ?></div>
</section>

<section class="band" data-cut="7,6 7,95" aria-label="<?php echo esc_attr(bx_text('band')); ?>"><div class="stage"><div class="cutx"><?php echo bx_img('tools', 'Clippers, scissors and a comb laid out on slate'); ?></div><?php echo bx_cross('thin'); ?><p class="script"><?php echo esc_html(bx_text('band')); ?></p><a class="btn" href="<?php echo esc_url(bx_page('services')); ?>">Our services</a></div></section>

<section class="about" data-cut="26,4 49,15 49,50 49,92"><div class="in wrap"><div class="pics"><figure class="p1"><?php echo bx_img('chair', 'A black leather barber chair with brass arms', 'data-drift="9"'); ?></figure><figure class="p2"><?php echo bx_img('counter', 'The front counter and product fridge at Barber X', 'data-drift="-7"'); ?><figcaption class="script"><?php echo esc_html(bx_text('caption')); ?></figcaption></figure></div>
  <div class="tx"><?php echo bx_duo('About', 'Barber X'); ?><p class="fill"><?php echo bx_words(bx_text('about1')); ?></p><p class="rise"><?php echo esc_html(bx_text('about2')); ?></p><a class="btn line rise" href="<?php echo esc_url(bx_page('locations')); ?>">Find us</a></div></div></section>

<?php if ($qs = bx_get('quotes')) : ?><section class="sheet orange quotes" data-cut="72,4 76,16 97,36 97,84 84,97"><div class="in"><div class="wrap headrow"><h2 class="big"><span class="mask"><span>What our</span></span> <span class="mask"><span>customers say</span></span></h2><div class="arrows"><button type="button" data-q="-1" aria-label="Earlier quotes"><svg viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6"/></svg></button><button type="button" data-q="1" aria-label="More quotes"><svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button></div></div>
  <div class="qrow" tabindex="0" role="group" aria-label="Customer quotes"><?php foreach ($qs as $q) echo '<blockquote><p>' . esc_html($q['text']) . '</p><footer>' . bx_cross() . esc_html($q['name']) . '</footer></blockquote>'; ?></div></div></section><?php endif; ?>

<section class="sheet bone places" data-cut="62,4 50,15 50,55 50,94"><div class="in wrap"><div class="headrow"><h2 class="big"><span class="mask"><span>Two shops</span></span></h2></div><?php get_template_part('inc/shops'); ?></div></section>
<?php get_template_part('inc/cta'); get_footer(); ?>
