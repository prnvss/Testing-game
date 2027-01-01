# Store Studio

A sandbox where business owners design their own online store by mixing blocks from five styles, edit products, and take the result to WordPress as a theme.

## Put it on your WordPress site

1. In WordPress, go to **Plugins → Add New Plugin → Upload Plugin** and choose `release/store-studio.zip`. Activate it.
2. Open **Store Studio** in the menu and select **Create the page**, or add `[store_studio]` to a page of your own. `[store_studio height="900px"]` changes its height.
3. Install and activate WooCommerce if you want real products and checkout.

## Free now, paid later

Theme downloads are **free by default**, so you can test. Anyone who can open the sandbox page can download, so keep the page private if that matters.

To start charging: **Store Studio → Charge for the theme download**, set the price, save. WooCommerce must be active with an online payment method. From then on:

- the free link stops working straight away;
- the download and guide open only for a paid order, from the order page, the customer's account and their email;
- unpaid, on-hold, cash-on-delivery and refunded orders stay locked;
- every design has its own copy frozen at purchase, so later edits do not change what was bought.

## What a buyer gets

A zip with `START-HERE.html` (a full illustrated guide, pictures in `guide/`) and an installable theme. The theme has the same editor under **Appearance → Store design**, and **Appearance → Store setup**, which loads the products into WooCommerce with one click. With Elementor active, one more click turns the home page into an Elementor page where every block is a widget. Bookings, email sign-ups and their emails live under **Bookings**.

## Ready-made WordPress themes

The plugin also carries complete GPL themes (Neve, Woostify, Foodbook). They are no longer shown in the gallery: the designs Aldwin, Carrow and Osteria replace them there, and can be edited like any other. Each theme is the original theme with our photos, a starter site, a **My website** setup screen and TJ Frames x PS Websites as publisher. They download or sell the same way as a design, with their own version of the guide.

To add another one:

1. Add it to `library/themes.json`: folder name inside the zip, new slug, author, which photos to swap, and any text to change.
2. Write its starter site in `library/starters/<key>.php`. Copy one that is there.
3. Run `python3 -I store-studio/scripts/import_theme.py <key> path/to/theme.zip`. It needs Pillow.
4. Install the result on a test site, load the starter site, save a 1200 x 900 picture of the home page as `library/shots/<key>.jpg`, and run step 3 again.
5. `npm run studio:package`.

The importer refuses a theme when its files say only the PHP is GPL, or name no licence. Most ThemeForest themes are like that: the CSS, images and design stay under the licence of the person who bought it, which does not allow handing the theme to others. The original author stays credited, as the GPL asks. Nginx ignores the `.htaccess` in `plugin/store-studio/library/`; if you charge for these themes on Nginx, deny `.zip` files in that folder in the server settings.

After editing `guide.html`, run `python3 -I store-studio/scripts/library_guide.py` to refresh the guide for these themes.

## WooCommerce

Shop managers can save sandbox products to WooCommerce and bring existing ones in. Linked products show live price, stock and options. Published stores hand the bag to the normal WooCommerce checkout. Visitors who are not shop managers can only bring products in.

## Developing

```bash
npm run studio:dev
```

`studio:build` builds the app into the plugin; `studio:package` also makes the zip. Thumbnails: `node store-studio/scripts/previews.mjs` while the dev server runs.

`npm run studio:demo` makes `demo/`, a plain-web copy that builds the theme zip in the browser. It has no payment step, so do not host it publicly once you charge.

- `src/storefront/` draws a store from a design. The editor, published pages and sold themes all use it.
- `src/studio/` is the editor. `src/templates.ts` has the ready-made stores.
- `plugin/store-studio/` is the plugin. `inc/core.php` and `inc/forms.php` (bookings, sign-ups, emails) are also copied into each theme; `theme/`, `guide.html` and `guide/` are what buyers receive. The build writes `app/schema.json`, which gives the Elementor widgets (`theme/inc/elementor.php`) every block and its settings. A new block type also needs a line in `theme/inc/elementor-widgets.php`.
- `scripts/previews.mjs` redraws the pictures in the template gallery and block library.

## Image credits

Sample photos: Pexels photographers, under the [Pexels licence](https://www.pexels.com/license/). Sample apparel: [Medusa](https://github.com/medusajs/medusa) demo store. Stores credit them in the footer while sample photos are in use. The photo set came without photographer names, so individuals are not credited.

Outline icons in `src/storefront/glyphs.ts`: [Lucide](https://lucide.dev), ISC licence.
