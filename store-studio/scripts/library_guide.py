"""Writes the setup guide that travels with imported themes, from the main guide.

    python3 -I store-studio/scripts/library_guide.py

The WordPress and WooCommerce chapters are shared. Chapters about the Store
design editor, its Elementor widgets and its bookings are swapped for the
My website screen. Run it again after editing plugin/store-studio/guide.html.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / 'plugin/store-studio'
s = (ROOT / 'guide.html').read_text()


def swap(old, new, count=1):
    global s
    if s.count(old) != count:
        raise SystemExit(f'The main guide has changed. Update library_guide.py for: {old[:70]}')
    s = s.replace(old, new)


def between(start, end, new):
    """Replaces from start up to, not including, end."""
    global s
    a = s.find(start)
    b = s.find(end, a + 1)
    if a < 0 or b < 0:
        raise SystemExit(f'The main guide has changed. Update library_guide.py for: {start[:70]}')
    s = s[:a] + new + s[b:]


def picture(name, w, h, alt, caption):
    return f'<figure><img src="guide/{name}.webp" width="{w}" height="{h}" loading="lazy" alt="{alt}"><figcaption>{caption}</figcaption></figure>\n'


SETUP = picture('lib-setup', 1480, 1012, 'The My website screen. Six setup steps on the left, shortcuts to products, orders and pages on the right', 'The <b>My website</b> screen opens by itself. It ticks off each step as you finish it. Come back any time from the top of the admin menu.')

# Start and install
swap('From this folder to your first sale, and to being found on Google. No code needed.', 'From this folder to your first sale, and to being found on Google. No code needed. By TJ Frames x PS Websites.')
swap(' The current WooCommerce and Elementor may ask', ' The current WooCommerce may ask')
swap('WooCommerce 10.3 and Elementor 3.35', 'WooCommerce 10.3')
between('<figure><img src="guide/setup.webp"', '<p>Visit your site now.', SETUP)
between('<p>Visit your site now.', '<h3>Three WordPress settings', '<p>Your site looks plain at this point. Install WooCommerce in chapter 2, then load the starter site in chapter 3.</p>\n')

# Products
swap('<a href="#products">3. Add your products</a>', '<a href="#products">3. Load the starter site and add products</a>')
swap('<h2>3. Add your products</h2>', '<h2>3. Load the starter site and add products</h2>')
between('<h3>Load the products from your design</h3>', '<p class="note">Sample products', '<h3>Load the starter site</h3>\n<p>Open <b>My website</b> and select <b>Load the starter site</b>. It takes about a minute. It adds the pages, menu, photos, sample products and sample posts, and sets your home page. It does not change or delete pages you already have.</p>\n')
swap('Your store\'s menus and filters use these', 'Shoppers browse by these', 2)
between('<h3>Show a WooCommerce product in your design</h3>', '<h3>Import many products', '')
swap('<p class="note">Your design may mention free delivery over an amount. Make your zone match, or change the wording in Store design.</p>', '<p class="note">If a page mentions free delivery over an amount, make your zone match it.</p>')
swap('<li>Send yourself a booking, if you use the booking block.</li>', '')
swap('photo and made-up number, including reviews and statistics.', 'photo, name, review and paragraph of filler text.')

# Design
swap('<a href="#design">8. Change your design</a>\n<a href="#elementor">8b. Edit with Elementor (optional)</a>', '<a href="#design">8. Change your design</a>')
between('<section id="design">', '<section id="settings">', '''<section id="design">
<h2>8. Change your design</h2>
<h3>Logo, colours and fonts</h3>
<p>Go to <b>Appearance</b>, <b>Customize</b>. Each change shows on the right before you save it. Your logo and small browser icon are under <b>Site Identity</b>. Select <b>Publish</b> to put changes live.</p>
<h3>Words and photos</h3>
<ol><li>Go to <b>Pages</b> and select a page, or visit it while logged in and select <b>Edit Page</b> at the top.</li><li>Click any words and type.</li><li>Click a photo, then <b>Replace</b>, to use your own.</li><li>Select <b>+</b> to add a block. Select a block and use the arrows to move it.</li><li>Select <b>Save</b> or <b>Update</b>.</li></ol>
<p>Aim for photos under 400 KB. The starter photos come from Pexels photographers and are free to use, but replace them with your own so your site looks like you.</p>
<h3>The menu</h3>
<p>Go to <b>Appearance</b>, <b>Menus</b>. Tick a page on the left, select <b>Add to Menu</b>, drag it into place and save.</p>
<h3>Sidebar and footer</h3>
<p>Go to <b>Appearance</b>, <b>Widgets</b>. Each area on the list is a place on your site. Delete what you do not need.</p>
<h3>Updates to this theme</h3>
<p>This edition does not update itself, so your changes are never overwritten. When a new version comes out, you get it as a new zip. Upload it the same way and choose <b>Replace current with uploaded</b>. Your pages, products and Customizer settings stay.</p>
</section>

''')

# Forms, lists, SEO
between('<figure><img src="guide/mail-test.webp"', '<h3>It did not arrive?</h3>', '<p>Place a test order with your own email address and see what arrives.</p>\n')
swap('<a href="#bookings">12. Bookings</a>', '<a href="#bookings">12. Contact forms and bookings</a>')
between('<section id="bookings">', '<section id="lists">', '''<section id="bookings">
<h2>12. Contact forms and bookings</h2>
<p>The starter Contact page shows an address, hours and an email. To add a form, go to <b>Plugins</b>, <b>Add New Plugin</b> and install a free one such as <b>Contact Form 7</b> or <b>WPForms Lite</b>. Make a form, then add its block to your Contact page. Send yourself a test message.</p>
<p>To take bookings, install a booking plugin such as <b>Simply Schedule Appointments</b> or <b>Amelia Lite</b>, and add its block to a page. For a restaurant, a reservation service's own link on a button works too.</p>
</section>

''')
between('<figure><img src="guide/signups.webp"', '<p><b>Good first emails:</b>', '<ol><li>Pick a newsletter service. Mailchimp, Klaviyo, Brevo and MailPoet all work with WooCommerce.</li><li>Install its WordPress plugin and connect your account.</li><li>Add its sign-up block to your home page or footer, and turn on its box at checkout.</li><li>Send your newsletters from there. Do not send bulk mail from WordPress itself. Your host may block it and your order emails will suffer.</li></ol>\n')
between('<p>The welcome email in <b>Bookings</b>', '</section>', '')
between('<h3>What your theme does already</h3>', '<h3>Let search engines in</h3>', '''<h3>Titles and descriptions</h3>
<p>Install one free SEO plugin: <b>Yoast SEO</b>, <b>Rank Math</b> or <b>The SEO Framework</b>. Use only one. It adds a box to each page and product for:</p>
<ul><li>The blue link in results. Say what you sell and where, in about 60 characters.</li><li>The two lines under it, in about 155 characters.</li><li>The picture shown when someone shares the page.</li></ul>
<p>WooCommerce already gives Google the price and stock of each product.</p>
''')
swap('Paste it into <b>Search Console code</b> in the SEO tab, then <b>Save</b>', 'Paste it into your SEO plugin under its webmaster or verification settings, then save')
swap('<li>Link these pages from your footer in Store design, or in the Footer widget in Elementor.</li>', '<li>Add these pages to a menu under <b>Appearance</b>, <b>Menus</b>, or link them from your footer.</li>')
swap('Paste it into Search Console code in the SEO tab, then Save', 'Paste it into your SEO plugin under its webmaster or verification settings, then save')
between('<h3>Google Analytics</h3>', '<p class="note"><b>Consent.</b> Analytics', '<h3>Google Analytics</h3>\n<ol><li>Go to <code>analytics.google.com</code>, make an account and a property, and add a <b>Web</b> data stream.</li><li>In WordPress, install Google\'s own free plugin, <b>Site Kit by Google</b>, and follow its steps to connect the property.</li></ol>\n')
swap('mention orders, bookings, sign-ups,', 'mention orders, form messages, sign-ups,')
swap('Bookings, sign-ups and orders are included.', 'Orders are included. Form and newsletter plugins may keep their own copy.', 2)

# Help
between('<dt>My home page is not my design.</dt>', '<dt>Visitors see "Coming soon".</dt>', '<dt>My home page shows blog posts.</dt><dd>Load the starter site from <b>My website</b>. Or go to <b>Settings</b>, <b>Reading</b>, choose <b>A static page</b> and pick your home page.</dd>\n<dt>The Load the starter site button is missing.</dt><dd>This theme needs WooCommerce first. Finish chapter 2, then reload the screen.</dd>\n')
between('<dt>A product says it is not for sale yet.</dt>', '<dt>"No shipping options', '')
between('<dt>Elementor does not load.</dt>', '<dt>"There has been a critical', '')
between('<dt>I broke the design.</dt>', '</dl>', '<dt>I broke a page.</dt><dd>Open the page, then <b>Revisions</b> in the right-hand panel, and go back to an earlier version.</dd>\n')
swap(' Elementor: <code>elementor.com/help</code>.', '')

for old, new in re.findall(r'(<a href="#([a-z]+)">)', s):
    if f'<section id="{new}">' not in s:
        raise SystemExit(f'A link points at a missing chapter: {new}')
for word in ('Store design', 'Store setup', 'Elementor', '<b>Bookings</b>', 'SEO tab'):
    if word in s:
        at = s.index(word)
        raise SystemExit(f'Left over from the main guide: {s[at - 80:at + 80]}')
for name in re.findall(r'src="(guide/[^"]+)"', s):
    if not (ROOT / name).exists():
        print('Missing picture:', name)
(ROOT / 'library/guide.html').write_text(s)
print('library/guide.html written')
