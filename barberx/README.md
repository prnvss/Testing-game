# Barber X

WordPress theme and booking plugin. Plain PHP, CSS and JavaScript with no build step, so the Astryx rules in the root AGENTS.md (for the React app) do not apply here.

- `theme/barberx` website. Motion is in `js/site.js`, the booking form in `js/book.js`.
- `plugin/barberx-bookings` booking engine, emails, dashboard board, tablet board, widgets.
- `android` source of the Android home-screen widget. `bash android/build.sh <keystore>` rebuilds the APK into the plugin. The signing key is not in this repository. An APK signed with a new key needs the old app uninstalled first.
- `dist` files to hand over: `barberx-theme.zip` (upload this one, it contains the plugin), `barberx-bookings.zip` (plugin updates), `guide.html`, `demo.html` (client demo, one file), `demo-folder.zip` (same demo as a small page plus an assets folder).
- `sh scripts/package.sh dist` makes the zips. `node scripts/preview.cjs <site> dist/demo.html` makes the demo.
- Tests against a running test site: `node tests/run.cjs`, `node tests/ipad-widget.cjs`. They create and change bookings, so never run them on the live site.

Third-party: Lenis (MIT), qrcode-generator (MIT), Alegreya Sans and Qwigley (SIL OFL). Photo credits are on the privacy page.
