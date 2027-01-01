</main>
<footer class="foot"><div class="card">
  <div class="ft"><?php echo bx_mascot(); ?>
    <div class="shops"><?php foreach (bx_get('shops') as $s) echo '<div><strong>' . esc_html($s['name']) . '</strong><span>' . esc_html($s['address']) . '</span><a href="' . esc_attr(bx_tel($s['phone'])) . '">' . esc_html($s['phone']) . '</a></div>'; ?></div>
    <nav aria-label="Footer"><?php foreach (['services' => 'Services', 'locations' => 'Locations', 'feedback' => 'Feedback', 'privacy-policy' => 'Privacy and credits'] as $k => $l) echo '<a href="' . esc_url(bx_page($k)) . '">' . $l . '</a>'; ?></nav></div>
  <div class="fb"><p>© <?php echo esc_html(wp_date('Y')); ?> BarberX Pty Ltd</p><p class="social"><?php if ($f = bx_text('facebook')) echo '<a href="' . esc_url($f) . '" rel="noopener" target="_blank" aria-label="Barber X on Facebook"><svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3c-2.800 0-4.500 1.800-4.500 4.500V11H7v4h2.500v7h4v-7H17l.6-4h-4.100V9c0-.7.2-1 .5-1z"/></svg></a>'; if ($f = bx_text('instagram')) echo '<a href="' . esc_url($f) . '" rel="noopener" target="_blank" aria-label="Barber X on Instagram"><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/><circle cx="17" cy="7" r="1.300"/></svg></a>'; ?></p></div>
</div></footer>
<div class="pole" aria-hidden="true"><i></i></div>
<dialog class="booker" aria-label="Book a chair"><button class="x" type="button" aria-label="Close"><?php echo bx_cross(); ?></button><div class="bk-slot"></div></dialog>
<?php wp_footer(); ?>
</body></html>
