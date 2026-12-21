# Pupwell website

Static HTML, CSS and JavaScript. Production domain: https://trypupwell.app

Netlify project: pupwell. GitHub source: https://github.com/nevarbe/pupwell-site (main).
Publish directory: dist. No build command is required.

## Website languages

Edit the shared HTML in `templates/` and the matching JSON catalogs in `locales/`. Full catalogs include the homepage, demos, support, privacy, terms and error text. Arabic in `locales/ar.json` covers only the homepage, all three demos and the language selector. Keep inline markup, links and placeholder keys consistent. Run `python build-pages.py` and commit the generated pages, sitemap and Netlify redirects in `dist/` alongside the source changes. Netlify publishes this directory directly.

Use `/en/`, `/de/`, `/es/`, `/ja/`, `/fr/`, `/tr/`, `/nl/`, `/pl/`, `/pt/` or `/it/` to share a particular language. Brazilian Portuguese uses the short path `/pt/` and the language tag `pt-BR`. The aliases `/jp/` and `/pt-br/` redirect to `/ja/` and `/pt/`. Support, Privacy and Terms follow each locale prefix. The header uses a native disclosure with a direct link for each language and works without cookies or JavaScript. JavaScript also preserves query parameters and fragments and closes the list on Escape or an outside click.

The Arabic homepage at `/ar/` has a right-to-left layout and links to English support and policies. Only homepage language menus, homepage alternates and root redirects include Arabic. Test country routing with `PREVIEW_COUNTRY=QA` and an English browser. The Arabic font is served locally with its license in `dist/assets/alexandria-OFL.txt`.

Only unprefixed entry points use Netlify language and country detection. A supported non-English browser language wins. Otherwise a matching country selects a language, including for English-language browsers. All other visitors get the original English page. The country lists live in `build-pages.py`. For example, an English browser in Belgium gets Dutch, a French browser in Belgium gets French, and an explicit `/en/` link stays in English. No separate location API or client location permission is needed.

## Preview and tests

The English library at `/en/resources/` is built with the rest of the website. The ordered list in `seo/render.py` limits the public URLs to reviewed stories from `seo/content/`. The English support page links to the library. Keep the Google ownership file in the public root across deployments.

Run `node serve.mjs` to preview locally on port 8798. The preview reads the same routing rules and accepts an optional `PREVIEW_COUNTRY` environment variable (two-letter country code). Run `node tests/website.mjs` with Playwright and Chrome available to test the locale routes, demo states, and responsive layouts. Set `SAVE_PREVIEWS=1` to write screenshots under the ignored `proof/` directory.

Public contact: hello@trypupwell.app. The homepage, information pages, canonical URLs and sitemap use the production identity. _redirects forwards the netlify.app and www aliases to the primary domain, preserving paths.

The homepage has direct links to Pupwell on the App Store (https://apps.apple.com/app/id6831336724) and Google Play (https://play.google.com/store/apps/details?id=com.pupwell.app). On Android, the header and demo links also open Google Play. The launch signup form is closed. Previous submissions are available in the Netlify Forms dashboard under `pupwell-waitlist`. The launch announcement is sent separately. Handle deletion requests sent to hello@trypupwell.app and remove the list when no longer needed.

All fonts and media are served locally. Motion respects reduced-motion settings. ASSETS.md records asset sources and licenses.
